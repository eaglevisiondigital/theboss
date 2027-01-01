import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { activePerson } from "../scripts/back-office/accounts";
import { initialSnapshot, portal, type Adapter } from "../scripts/back-office/app";
import { alertCoupons, memberAccounts, openMemberPortal, sampleHistory } from "../scripts/member/preview";
import { memberRoute } from "../scripts/member/route";
import { memberDeals, publishMemberDealAlerts } from "../src/lib/member/deals";
import { wallet } from "../src/lib/member/wallet";
import { personId } from "../src/lib/trials/identity";
import { donate, member, signup as enroll } from "../src/lib/trials/lifecycle";

function membershipDates(html: string) {
  const times = html.matchAll(/<dt>([^<]+)<\/dt><dd><time datetime="([^"]+)">([^<]+)<\/time><\/dd>/gi);
  return Array.from(times, ([, label, instant, date]) => {
    assert.equal(date, instant.slice(0, 10));
    return [label, instant];
  });
}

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
    member: { route: memberRoute, alertCoupons, accounts: memberAccounts, onSignup: sampleHistory, onActivity: publishMemberDealAlerts },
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
    assert.match(html, /Premium lasts one full year from your first qualifying donation\./);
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
    const path = (id === "niceville" ? "/es/trial/" : "/trial/") + id;
    const user = await login(account, path);
    const markup = await (await user.get(path)).text();
    if (id === "niceville") {
      assert.match(markup, /Iniciar mi prueba de 60 días/);
      assert.match(markup, /href="\/trial\/niceville"/);
      assert.match(markup, /Elige a quién apoyar/);
    }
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
  const enrolled = await member(db, id, now());
  assert.ok(enrolled);
  assert.deepEqual(membershipDates(await (await owner.get("/membership")).text()), [
    ["Trial start", enrolled.start], [enrolled.days + "-day trial end", enrolled.trialEnd], ["Qualifying gift deadline", enrolled.trialBenefitEnd],
  ]);
  const admin = await login("platform-admin");
  assert.match(await (await admin.get("/trial-admin")).text(), /one full year of premium\. Later donations do not extend it\./);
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

  const donatedAt = now();
  await donate(db, { person: id, choiceId: "owls", cents: 2500, reference: "TEST-member" }, donatedAt);
  const premium = await member(db, id, now());
  assert.ok(premium && premium.premiumAt === donatedAt);
  const membership = await (await owner.get("/membership")).text();
  assert.match(membership, /one full year of premium from the donation date\./);
  assert.deepEqual(membershipDates(membership), [
    ["Trial start", enrolled.start], [enrolled.days + "-day trial end", enrolled.trialEnd],
    ["Qualifying gift deadline", enrolled.trialBenefitEnd], ["Premium activated", donatedAt], ["Premium end", premium.benefitEnd],
  ]);
  assert.equal((await owner.get("/wallet?find=austin")).status, 200);
  for (const query of ["find=a&find=b", "find=a&person=x", "find=" + "a".repeat(81)])
    assert.equal((await owner.get("/wallet?" + query)).status, 403);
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

  await t.test("the last eligible millisecond on leap day gives a full premium year", async () => {
    const person = personId("trial-three");
    const start = "2023-03-01T00:00:00.000Z";
    const activation = "2024-02-29T23:59:59.999Z";
    const end = "2025-02-28T23:59:59.999Z";
    await enroll(db, person, {
      campaignId: "austin", firstName: "Test", lastName: "Leap", mobile: "5125550105",
      email: "leap@example.invalid", zip: "78701", address: null, choiceId: "owls", emailAlerts: false, textAlerts: false,
    }, start);
    const gift = { person, choiceId: "owls", cents: 2500, reference: "TEST-leap" };
    await assert.rejects(donate(db, gift, "2024-03-01T00:00:00.000Z"), /activation deadline/);
    await donate(db, gift, activation);
    assert.equal((await member(db, person, "2025-02-28T23:59:59.998Z"))?.status, "premium");
    assert.equal((await member(db, person, end))?.status, "expired");
    const user = await login("trial-three");
    const archived = await (await user.get("/membership")).text();
    assert.match(archived, /Your membership has expired\./);
    assert.deepEqual(membershipDates(archived), [
      ["Trial start", start], ["30-day trial end", "2023-03-31T00:00:00.000Z"],
      ["Qualifying gift deadline", "2024-03-01T00:00:00.000Z"], ["Premium activated", activation], ["Premium end", end],
    ]);
  });
});

test("a restarted local portal recovers the wallet and both opted-in channels without backfilling earlier offers", async t => {
  const { mkdtemp, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { alerts, addDeal } = await import("../src/lib/trials/alerts");
  const { cancel } = await import("../src/lib/trials/lifecycle");
  const dir = await mkdtemp(join(tmpdir(), "boss-member-recovery-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const person = personId("trial-one");
  const now = new Date().toISOString();
  const initial = await openMemberPortal(dir);
  try {
    await initial.transaction(async db => {
      await enroll(db, person, {
        campaignId: "austin", firstName: "Test", lastName: "Member", email: "member@example.invalid",
        mobile: "5125550100", zip: "78701", address: null, choiceId: "owls", emailAlerts: true, textAlerts: true,
      }, now);
      await sampleHistory(db, person, now);
      assert.deepEqual(await alerts(db, person), []);
      await addDeal(db, { id: "nearby", title: "Breakfast", code: "sample",
        latitude: 30.2672, longitude: -97.7431 }, now);
      await publishMemberDealAlerts(db, now);
    });
  } finally {
    await initial.close();
  }
  const reopened = await openMemberPortal(dir);
  try {
    await reopened.transaction(async db => {
      await publishMemberDealAlerts(db, now);
      const inbox = await alerts(db, person);
      assert.deepEqual(inbox.map(row => row.channel), ["email", "text"]);
      const ids = inbox.map(row => row.dealId);
      const links = await alertCoupons(db, person, now, [...ids, "unrelated"]);
      assert.equal(links.size, 0);
      const history = await wallet(db, person, now);
      assert.deepEqual([history?.balanceCents, history?.varianceCents, history?.entries.length], [7550, 0, 2]);
      await cancel(db, person, now);
      assert.equal((await alertCoupons(db, person, now, ids)).size, 0);
      assert.deepEqual(await alerts(db, person), inbox);
    });
  } finally {
    await reopened.close();
  }
});
