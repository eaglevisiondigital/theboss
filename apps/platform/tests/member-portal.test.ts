import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { activePerson } from "../scripts/back-office/accounts";
import { initialSnapshot, portal, type Adapter } from "../scripts/back-office/app";
import { memberAccounts, openMemberPortal, sampleHistory } from "../scripts/member/preview";
import { memberRoute } from "../scripts/member/route";
import { memberDeals, publishMemberDealAlerts } from "../src/lib/member/deals";
import { wallet } from "../src/lib/member/wallet";
import { personId } from "../src/lib/trials/identity";
import { donate } from "../src/lib/trials/lifecycle";

test("the local member review refuses production and hosted processes", async () => {
  const env: Record<string, string | undefined> = process.env;
  for (const key of ["NODE_ENV", "NETLIFY", "VERCEL", "CODEX_PREVIEW_HOST"]) {
    const previous = env[key];
    try {
      env[key] = key === "NODE_ENV" ? "production" : "true";
      await assert.rejects(openMemberPortal(), /loopback only/);
    } finally {
      if (previous === undefined) delete env[key];
      else env[key] = previous;
    }
  }
});

test("signed-in signup, premium redemption and receipt reload share one member and one use", async t => {
  const db = await openMemberPortal();
  t.after(() => db.close());
  const origin = "http://127.0.0.1:3100";
  const state = initialSnapshot();
  const store: Adapter = {
    origin, revision: "test", asset: () => undefined, verify: (_, code) => code === "fixture",
    member: { route: memberRoute, accounts: memberAccounts, onSignup: sampleHistory, onActivity: publishMemberDealAlerts },
    async load() {
      return { state, database: async () => db, save: async () => true };
    },
  };
  function send(path: string, cookie = "", fields?: Record<string, string>) {
    return portal(new Request(origin + path, {
      method: fields ? "POST" : "GET", headers: { cookie, origin },
      body: fields ? new URLSearchParams(fields) : null,
    }), store);
  }
  async function login(account: string, returnTo = "") {
    const response = await send("/", "", { action: "login", account, returnTo, passcode: "fixture" });
    assert.equal(response.status, 303);
    const cookie = response.headers.get("set-cookie")!.split(";")[0];
    const { csrf } = state.sessions[cookie.split("=")[1]];
    return {
      get: (path: string) => send(path, cookie),
      post: (fields: Record<string, string>) => send("/", cookie, { csrf, ...fields }),
    };
  }
  async function signup(account: string, mobile: string) {
    const user = await login(account, "/trial/austin");
    assert.equal((await user.get("/wallet")).status, 403);
    const html = await (await user.get("/trial/austin")).text();
    const trialRevision = html.match(/name="trialRevision" value="(\d+)"/)?.[1];
    assert.ok(trialRevision);
    const enrolled = await user.post({
      action: "trial-signup", campaignId: "austin", trialRevision, firstName: "Test", lastName: "Member",
      email: account + "@example.invalid", mobile, zip: "78701", choiceId: "owls",
    });
    assert.equal(enrolled.status, 303);
    const person = await activePerson(db, account);
    assert.equal(person?.id, personId(account));
    assert.equal(person?.choice, "Owls Basketball");
    return user;
  }

  const now = () => new Date().toISOString();
  async function cityForm(account: string, id: string, mobile: string) {
    const user = await login(account, "/trial/" + id);
    const markup = await (await user.get("/trial/" + id)).text();
    const trialRevision = markup.match(/name="trialRevision" value="(\d+)"/)?.[1];
    assert.ok(trialRevision);
    return () => user.post({ action: "trial-signup", campaignId: id, trialRevision, firstName: "Test",
      lastName: "Member", mobile, email: account + "@example.invalid", zip: "75201", choiceId: "district" });
  }
  const otherCity = await cityForm("spouse", "niceville", "5125550103");
  const changed = await cityForm("serving", "destin", "5125550104");
  const owner = await signup("trial-one", "5125550101");
  assert.equal((await otherCity()).status, 303);
  await db.exec("update boss_private.trial_campaigns set days=60 where id='destin'");
  assert.equal((await changed()).status, 409);
  assert.equal((await activePerson(db, "serving"))?.choice, null);
  const id = personId("trial-one");
  const deal = (await memberDeals(db, id, now())).find(row => row.city === "Dallas");
  assert.ok(deal);
  const detail = "/wallet/deal/" + deal.dealId.split(":")[0];
  const coupon = "/wallet/coupon/" + deal.dealId;
  const handoff = await send(detail);
  assert.equal(handoff.status, 200);
  assert.ok((await handoff.text()).includes('name="returnTo" value="' + detail + '"'));
  const trial = await (await owner.get(coupon)).text();
  assert.match(trial, /Premium membership required/);
  assert.doesNotMatch(trial, /member-redeem|bucks-asset/);
  const action = { action: "member-redeem", dealId: deal.dealId, requestId: randomUUID() };
  assert.equal((await owner.post(action)).status, 403);

  await donate(db, { person: id, choiceId: "owls", cents: 2500, reference: "TEST-member" }, now());
  const pages = ["/", "/membership", "/wallet", detail, coupon];
  async function inspect() {
    let html = "";
    for (const path of pages) {
      const response = await owner.get(path);
      assert.equal(response.status, 200);
      html += await response.text();
    }
    assert.doesNotMatch(html, /bucks-asset|Give this code|Ask the cashier to scan/);
    assert.ok(html.includes('href="' + coupon + '"'));
    return html;
  }
  const before = await inspect();
  const requestId = before.match(/name="requestId" value="([a-f0-9-]+)"/)?.[1];
  assert.ok(requestId);
  const submit = { ...action, requestId };
  for (const key of ["csrf", "person", "asset", "limit", "amount"]) {
    assert.equal((await owner.post({ ...submit, [key]: "unexpected" })).status, 403);
  }
  assert.equal((await db.query("select id from public.merchant_redemptions")).rows.length, 0);
  const receipt = "/wallet/receipt/" + requestId;
  for (let i = 0; i < 2; i++) {
    const response = await owner.post(submit);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), receipt + "#receipt");
  }
  const { rows } = await db.query<{ asset: string }>("select asset from boss_private.member_deal_receipts");
  assert.equal(rows.length, 1);
  assert.equal((await db.query("select id from public.merchant_redemptions")).rows.length, 1);
  const history = await wallet(db, id, now());
  assert.deepEqual(history?.entries.map(row => row.kind), ["redemption", "spend", "earn"]);
  assert.equal(history?.varianceCents, 0);
  assert.ok(!before.includes(rows[0].asset) && !(await inspect()).includes(rows[0].asset));

  const confirm = async (user: typeof owner) => {
    const response = await user.get(receipt);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    const html = await response.text();
    assert.ok(html.includes(rows[0].asset) && html.includes("Give this code"));
  };
  await confirm(owner);
  await confirm(owner);
  assert.equal((await owner.post({ action: "logout" })).status, 303);
  assert.equal((await owner.get(receipt)).status, 401);
  const returning = await login("trial-one");
  await confirm(returning);
  const other = await signup("trial-two", "5125550102");
  await donate(db, { person: personId("trial-two"), choiceId: "owls", cents: 2500, reference: "TEST-other" }, now());
  assert.equal((await other.get(receipt)).status, 404);
  for (const account of ["merchant", "kid"]) {
    const excluded = await login(account);
    assert.equal((await excluded.get("/wallet")).status, 403);
    assert.equal((await excluded.get(receipt)).status, 403);
    assert.equal((await excluded.post(submit)).status, 403);
  }
  await db.query("update public.user_accounts set account_status = 'inactive' where person_id = $1", [id]);
  assert.equal(await activePerson(db, "trial-one"), null);
  assert.equal((await returning.get(receipt)).status, 403);
});
