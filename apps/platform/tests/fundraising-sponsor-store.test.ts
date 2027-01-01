import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { initialSnapshot, portal, type Adapter } from "../scripts/back-office/app";
import { openPortal } from "../scripts/back-office/accounts";
import { initializeFundraising, readFundraising, saveFundraising } from "../scripts/back-office/fundraising-store";
import { schema } from "../scripts/back-office/schema";
import { resolveOffice } from "../src/lib/back-office/access";
import { directory } from "../src/lib/back-office/fixtures";
import { withGroups } from "../src/lib/back-office/groups";
import type { State } from "../src/lib/back-office/model";
import { updateSponsors } from "../src/lib/back-office/sponsors";

const sql = schema();
let engine: Awaited<ReturnType<typeof openPortal>>;

beforeEach(async () => {
  engine = await openPortal(sql);
  await initializeFundraising(engine, sql.fundraising);
});
afterEach(async () => { await engine.close(); });

function fall(state: State) {
  const campaign = state.campaigns.find(row => row.id === "fall");
  assert.ok(campaign);
  return campaign;
}

function edit(before: State, action: string, fields: Record<string, string>) {
  const next = structuredClone(before);
  const url = new URL("https://portal.invalid/?page=sponsors&campaign=fall");
  const ctx = resolveOffice(withGroups(directory, next), "coordinator", next, url, "test")?.office?.ctx;
  assert.ok(ctx);
  assert.equal(ctx.campaign, fall(next));
  const form = new FormData();
  form.set("action", action);
  form.set("csrf", ctx.csrf);
  form.set("revision", String(before.revision));
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  updateSponsors(ctx, form);
  next.revision++;
  return next;
}

async function save(before: State, action: string, fields: Record<string, string>) {
  const next = edit(before, action, fields);
  assert.equal(await saveFundraising(engine, before, next), true);
  const stored = await readFundraising(engine);
  assert.deepEqual(stored, next);
  return stored;
}

// All other campaigns, the Books ledger, receipts, agreements and payouts must stay intact.
function withoutFallSponsors(state: State) {
  const copy = structuredClone(state);
  delete fall(copy).sponsors;
  return { ...copy, revision: 0 };
}

test("sponsor tiers survive a PostgreSQL restart and removal leaves other records intact", async () => {
  const before = await readFundraising(engine);
  const name = "Juniper Print Shop";
  const added = await save(before, "sponsor-add", { name, tier: "bronze" });
  const sponsor = fall(added).sponsors?.find(row => row.name === name);
  assert.ok(sponsor?.id);
  assert.equal(sponsor.tier, "bronze");
  const second = await save(added, "sponsor-add", { name: "Hilltop Bakery", tier: "silver" });
  const changed = await save(second, "sponsor-update", { sponsorId: sponsor.id, name, tier: "gold" });
  assert.deepEqual(withoutFallSponsors(changed), withoutFallSponsors(before));

  const archive = await engine.dumpDataDir("gzip");
  await engine.close();
  engine = await openPortal(sql, { archive });
  await initializeFundraising(engine, sql.fundraising);
  const restored = await readFundraising(engine);
  assert.deepEqual(restored, changed);
  const rows = fall(restored).sponsors!;
  assert.deepEqual(rows.find(row => row.id === sponsor.id), { id: sponsor.id, name, tier: "gold" });
  assert.equal(rows.find(row => row.name === "Hilltop Bakery")?.tier, "silver");

  const removed = await save(restored, "sponsor-remove", { sponsorId: sponsor.id });
  assert.deepEqual(fall(removed).sponsors, rows.filter(row => row.id !== sponsor.id));
  assert.deepEqual(withoutFallSponsors(removed), withoutFallSponsors(before));
});

test("only one concurrent sponsor tier change commits and a stale retry cannot overwrite it", async () => {
  const name = "Beacon Books";
  const before = await save(await readFundraising(engine), "sponsor-add", { name, tier: "bronze" });
  const sponsorId = fall(before).sponsors?.find(row => row.name === name)?.id;
  assert.ok(sponsorId);
  const proposals = ["gold", "platinum"].map(tier => edit(before, "sponsor-update", { sponsorId, name, tier }));
  const accepted = await Promise.all(proposals.map(next => saveFundraising(engine, before, next)));
  assert.equal(accepted.filter(Boolean).length, 1);
  assert.equal(await saveFundraising(engine, before, proposals[accepted.indexOf(false)]), false);
  const stored = await readFundraising(engine);
  assert.deepEqual(stored, proposals[accepted.indexOf(true)]);
  assert.equal(stored.revision, before.revision + 1);
  assert.deepEqual(withoutFallSponsors(stored), withoutFallSponsors(before));
});

test("signed sponsor requests require the right role, campaign, form token and latest revision", async () => {
  const origin = "https://portal.invalid";
  const snapshot = initialSnapshot();
  const adapter: Adapter = {
    origin, revision: "test", fundraising: true, verify: () => false, asset: () => undefined,
    async load() {
      return { state: snapshot, database: async () => engine, save: async () => true };
    },
  };
  const path = "/?page=sponsors&campaign=fall";
  async function post(person: string, target = path, changes: Record<string, string> = {}) {
    const session = person.padEnd(32, "_");
    snapshot.sessions[session] = { person, csrf: "synthetic", expires: Date.now() + 60_000 };
    return portal(new Request(origin + target, {
      method: "POST", headers: { origin, cookie: "bossOffice=" + session },
      body: new URLSearchParams({ action: "sponsor-add", csrf: "synthetic", revision: "0",
        name: "Aspen Store", tier: "silver", ...changes }),
    }), adapter);
  }
  const before = await readFundraising(engine);
  for (const person of ["parent", "merchant", "org-admin", "team-admin", "kid", "school-admin", "platform-admin"]) {
    assert.equal((await post(person)).status, 403);
  }
  assert.equal((await post("coach", "/?page=sponsors&campaign=spring")).status, 403);
  assert.equal((await post("coordinator", path, { csrf: "wrong" })).status, 403);
  assert.equal((await post("coordinator", path, { tier: "diamond" })).status, 422);
  assert.equal((await post("coordinator", path, { campaignId: "spring" })).status, 422);
  assert.deepEqual(await readFundraising(engine), before);
  assert.equal((await post("coach")).status, 303);
  assert.equal((await post("coordinator", path, { name: "Late submission" })).status, 409);
  const saved = await readFundraising(engine);
  assert.equal(saved.revision, 1);
  assert.deepEqual(fall(saved).sponsors?.map(({ name, tier }) => [name, tier]), [["Aspen Store", "silver"]]);
  assert.deepEqual(withoutFallSponsors(saved), withoutFallSponsors(before));
});
