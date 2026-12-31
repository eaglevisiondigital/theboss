import { donate, member, signup } from "../src/lib/trials/lifecycle";
import { personId } from "../src/lib/trials/identity";
import { openPortal } from "../scripts/back-office/accounts";
import { identities, proveAccounts } from "../scripts/back-office/proof";
import assert from "node:assert/strict";
import test from "node:test";
import { schema } from "../scripts/back-office/schema";
import { deployScope, reviewId } from "../scripts/back-office/deploy-scope";
import { hosted, loadSnapshot, verifyAccount } from "../scripts/back-office/hosted";
import { accounts, initialSnapshot, type Snapshot } from "../scripts/back-office/app";
import verifiers from "../scripts/back-office/synthetic-verifiers.json";

const origin = "https://deploy-preview-" + reviewId + "--thebossplatform.netlify.app";
const revision = "a".repeat(40);
const env = {
  NETLIFY: "true", CONTEXT: "deploy-preview", HEAD: "codex/boss-books-fundraiser-back-office",
  SITE_ID: "cf09c44d-f28b-45aa-8a18-e4fa81e2008f", DEPLOY_ID: "b".repeat(24),
  REVIEW_ID: reviewId, COMMIT_REF: revision, DEPLOY_PRIME_URL: origin,
};

test("only the exact back office PR, site, HTTPS origin, deployment and checkout can build", () => {
  assert.equal(deployScope(env, revision).origin, origin);
  for (const change of [
    { NETLIFY: "" }, { CONTEXT: "production" }, { CONTEXT: "branch-deploy" },
    { SITE_ID: "another" }, { HEAD: "main", BRANCH: env.HEAD }, { HEAD: "codex/boss-portal-structure" },
    { DEPLOY_PRIME_URL: "https://thebossplatform.netlify.app" }, { DEPLOY_PRIME_URL: origin + ".invalid" },
    { DEPLOY_PRIME_URL: origin.replace("https:", "http:") }, { REVIEW_ID: "65" },
    { REVIEW_ID: "65", DEPLOY_PRIME_URL: "https://deploy-preview-65--thebossplatform.netlify.app" },
    { COMMIT_REF: "c".repeat(40) }, { DEPLOY_ID: "" }, { DEPLOY_ID: "z".repeat(24) },
  ]) {
    assert.throws(() => deployScope({ ...env, ...change }, revision));
  }
  assert.throws(() => deployScope({ ...env, COMMIT_REF: "short" }, "short"));
});

test("runtime rejects a mismatched deployment or origin before reading preview state", async () => {
  const handle = hosted(deployScope(env, revision), {}, schema());
  const site = { id: env.SITE_ID };
  const deploy = { id: env.DEPLOY_ID, context: "deploy-preview" };
  const login = await handle(new Request(origin), { site, deploy });
  assert.equal(login.status, 200);
  assert.equal(login.headers.get("x-portal-revision"), revision);
  assert.equal(login.headers.get("cache-control"), "private, no-store");
  assert.match(await login.text(), /Sign in/);
  const url = origin + "/?page=books";
  for (const invalid of [origin + ".invalid", "https://thebossplatform.netlify.app", origin.replace("https:", "http:")]) {
    assert.equal((await handle(new Request(invalid), { site, deploy })).status, 421);
  }
  for (const context of [
    { site: { id: "unrelated" }, deploy }, { site: {}, deploy },
    { site, deploy: { ...deploy, id: "0".repeat(24) } },
    { site, deploy: { ...deploy, context: "production" } },
  ]) {
    assert.equal((await handle(new Request(url), context)).status, 421);
  }
});

test("review accounts have distinct one-way verifiers and reject unrelated codes", () => {
  const values = Object.values(verifiers);
  assert.deepEqual(Object.keys(verifiers).sort(), [...accounts].sort());
  assert.equal(new Set(values).size, accounts.length);
  for (const [person, value] of Object.entries(verifiers)) {
    assert.match(value, /^[a-f0-9]{64}$/);
    assert.equal(verifyAccount(person, value), false);
    assert.equal(verifyAccount(person, "x".repeat(43)), false);
  }
  assert.equal(verifyAccount("unrelated", "x".repeat(43)), false);
});

test("a stale synthetic snapshot cannot overwrite newer state or fall back to an unconditional write", async () => {
  const saved: Snapshot = initialSnapshot();
  for (const entry of [null, { data: saved, etag: '"v1"' }, { data: saved, etag: undefined }]) {
    let writes = 0;
    const snapshot = await loadSnapshot({
      async getWithMetadata(key, options) {
        assert.equal(key, "snapshot");
        assert.equal(options.type, "json");
        return entry;
      },
      async setJSON(key, state, options) {
        assert.equal(key, "snapshot");
        assert.equal(state, snapshot.state);
        assert.deepEqual(options, entry ? { onlyIfMatch: entry.etag } : { onlyIfNew: true });
        writes++;
        return { modified: false };
      },
    });
    assert.equal(await snapshot.save(), false);
    assert.equal(writes, entry && !entry.etag ? 0 : 1);
  }
});

test("a review snapshot preserves the main account, premium and cancellation after reopening PostgreSQL", async () => {
  const sql = schema();
  const db = await openPortal(sql);
  const result = await db.transaction(proveAccounts);
  const buffer = await (await db.dumpDataDir("gzip")).arrayBuffer();
  await db.close();
  const data = Buffer.from(buffer).toString("base64");
  const restored = await openPortal(sql, { archive: new Blob([Buffer.from(data, "base64")]) });
  try {
    assert.deepEqual(await identities(restored), result.after);
    assert.equal(result.after.counts.people, result.before.counts.people);
    assert.equal(result.after.counts.accounts, result.before.counts.accounts);
  } finally { await restored.close(); }
});

test("reopening an older local preview applies the premium year to its existing qualifying gift", async () => {
  const sql = schema();
  const previous = { ...sql, proposed: sql.proposed.filter(statement => statement !== sql.premium) };
  const db = await openPortal(previous, { people: ["trial-one"] });
  const person = personId("trial-one");
  const gift = "2026-12-29T09:00:00.000Z";
  let archive: Blob;
  try {
    await signup(db, person, {
      campaignId: "austin", firstName: "Sam", lastName: "Lane", email: "sam@example.invalid", mobile: "5125550101",
      address: null, zip: "78701", choiceId: "owls", emailAlerts: false, textAlerts: false,
    }, "2026-11-15T09:00:00.000Z");
    await donate(db, { reference: "TEST-ORIGINAL", person, choiceId: "owls", cents: 2500 }, gift);
    archive = await db.dumpDataDir("gzip");
  } finally { await db.close(); }
  const restored = await openPortal(sql, { archive });
  try {
    const active = await member(restored, person, "2027-12-29T08:59:59.999Z");
    assert.deepEqual([active?.person, active?.status, active?.premiumAt, active?.benefitEnd],
      [person, "premium", gift, "2027-12-29T09:00:00.000Z"]);
    assert.equal((await member(restored, person, active!.benefitEnd))?.status, "expired");
    assert.deepEqual((await restored.query("SELECT reference FROM boss_private.trial_donations")).rows,
      [{ reference: "TEST-ORIGINAL" }]);
  } finally { await restored.close(); }
});
