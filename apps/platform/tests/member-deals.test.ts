import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, afterEach, before, beforeEach, test } from "node:test";
import { openPortal } from "../scripts/back-office/accounts";
import { alertCoupons, memberSchema } from "../scripts/member/preview";
import { dealsSchema, seedMemberDeals } from "../src/lib/member/deals-fixture";
import { memberDeals, publishMemberDealAlerts, redeemDeal, redemption } from "../src/lib/member/deals";
import { postWallet, wallet } from "../src/lib/member/wallet";
import { addLocation, alerts } from "../src/lib/trials/alerts";
import { personId } from "../src/lib/trials/identity";
import { cancel, donate, member, signup } from "../src/lib/trials/lifecycle";

const now = "2026-12-29T11:00:00.000Z";
const first = personId("trial-one");
const second = personId("trial-two");
const clerk = personId("merchant");
const betweenStores = personId("trial-three");
let db: Awaited<ReturnType<typeof openPortal>>;

before(async () => {
  db = await openPortal({ ...memberSchema(), identity: dealsSchema() },
    { people: ["trial-one", "trial-two", "trial-three", "merchant"] });
  await db.exec("update auth.users set email_confirmed_at = now()");
  for (const [person, mobile] of [[first, "5125550101"], [second, "5125550102"]]) {
    await signup(db, person, {
      firstName: "Synthetic", lastName: "Member", email: mobile + "@example.invalid", mobile,
      zip: "78701", address: null, choiceId: "owls", campaignId: "austin", emailAlerts: true, textAlerts: false,
    }, now);
  }
  await addLocation(db, { zip: "76011", address: null, latitude: 32.74, longitude: -97.12 });
  await signup(db, betweenStores, {
    firstName: "Synthetic", lastName: "Member", email: "between@example.invalid", mobile: "5125550103",
    zip: "76011", address: null, choiceId: "owls", campaignId: "dallas", emailAlerts: true, textAlerts: true,
  }, now);
  await db.transaction(tx => seedMemberDeals(tx, clerk, now, [first, second]));
});
beforeEach(async () => { await db.exec("begin"); });
afterEach(async () => { await db.exec("rollback"); });
after(async () => { await db?.close(); });

async function denied(operation: () => Promise<unknown>, code: string) {
  await db.exec("savepoint expected_denial");
  await assert.rejects(operation, { code });
  await db.exec("rollback to expected_denial; release expected_denial");
}
async function activate(person = first) {
  await donate(db, { person, reference: "gift-" + person, choiceId: "owls", cents: 2500 }, now);
}

async function forCity(city: string, person = first) {
  const match = (await memberDeals(db, person, now)).find(offer => offer.city === city);
  assert.ok(match);
  return match;
}

test("published merchant locations drive the existing 30-mile alerts without leaking codes", async () => {
  const offers = await memberDeals(db, first, now);
  assert.deepEqual(offers.map(r => [r.location, r.limit, r.remaining, r.period, r.canRedeem]), [
    ["Houston", 3, 3, "lifetime", false], ["Downtown Dallas", 4, 4, "lifetime", false],
    ["West Fort Worth", 4, 4, "lifetime", false], ["Austin", 1, 1, "lifetime", false],
    ["El Paso", 2, 2, "lifetime", false],
  ]);
  await publishMemberDealAlerts(db, now);
  const inbox = await alerts(db, first);
  assert.deepEqual(inbox.map(a => [a.dealId, a.miles, a.channel]), [[(await forCity("Austin")).dealId, 0, "email"]]);
  assert.doesNotMatch(JSON.stringify({ offers, inbox }), /clerk|capability|redemption_method|code|instructions|asset|cashier|https?:/i);
});

test("the inbox resolves the original location only while eligible and never consumes a use", async () => {
  await publishMemberDealAlerts(db, now);
  const [{ dealId }] = await alerts(db, first);
  const ids = [dealId, "manual", "https://example.invalid"];
  const links = await alertCoupons(db, first, now, ids);
  assert.deepEqual([...links], [[dealId, dealId]]);
  assert.equal((await forCity("Austin")).remaining, 1);
  assert.equal((await alertCoupons(db, first, "2028-01-01T00:00:00.000Z", ids)).size, 0);
  await cancel(db, first, now);
  assert.equal((await alertCoupons(db, first, now, ids)).size, 0);
});

test("two locations of one deal near the same home send a single alert per opted-in channel", async () => {
  await publishMemberDealAlerts(db, now);
  const inbox = await alerts(db, betweenStores);
  assert.deepEqual(inbox.map(a => a.channel), ["email", "text"]);
  assert.ok(inbox.every(a => a.miles < 30 && a.message.includes("10% off shoes")));
  assert.equal((await memberDeals(db, betweenStores, now)).filter(d => d.title === "10% off shoes").length, 2);
});

test("premium, active identity and the exact native offer and location are all required", async () => {
  const austin = await forCity("Austin");
  const dallas = await forCity("Dallas");
  const redeem = (id = austin.dealId, at = now) => redeemDeal(db, first, id, randomUUID(), at);
  await denied(() => redeem(), "PT403");
  await cancel(db, first, now);
  assert.deepEqual(await memberDeals(db, first, now), []);
  await denied(() => redeem(), "PT403");
  await activate();
  await denied(() => redeem(austin.dealId, "2027-12-29T11:00:00Z"), "PT403");
  await assert.rejects(redeem("invalid"), /selected deal/);
  await denied(() => redeem(austin.dealId.split(":")[0] + ":" + dallas.dealId.split(":")[1]), "PT404");
  await db.query("update public.user_accounts set account_status='inactive' where person_id=$1", [first]);
  await denied(() => redeem(), "PT403");
  assert.deepEqual(await memberDeals(db, first, now), []);
});

test("a canonical redemption consumes one use with its own clerk, snapshot and wallet receipt", async () => {
  await activate();
  await activate(second);
  await postWallet(db, first, { kind: "earn", reference: "earn-test", cents: 505, label: "TEST credit" }, now);
  const austin = await forCity("Austin");
  const dallas = await forCity("Dallas");
  const request = randomUUID();
  const receipt = await redeemDeal(db, first, austin.dealId, request, now);
  await db.exec("set constraints all immediate");
  assert.equal(receipt.remaining, 0);
  assert.equal(receipt.replayed, false);
  assert.deepEqual(await redemption(db, first, request, now), receipt);
  assert.equal(await redemption(db, second, request, now), null);
  assert.deepEqual(await redeemDeal(db, first, austin.dealId, request, now), { ...receipt, replayed: true });
  await denied(() => redeemDeal(db, first, dallas.dealId, request, now), "PT409");
  await denied(() => redeemDeal(db, first, austin.dealId, randomUUID(), now), "PT409");
  const exhausted = await forCity("Austin");
  assert.deepEqual([exhausted.remaining, exhausted.canRedeem], [0, false]);
  assert.equal((await forCity("Austin", second)).remaining, 1);
  const { rows } = await db.query(`
    select r.id,r.clerk_id,r.terms_snapshot,r.window_key,w.reference,t.consumed_at is not null as used
    from public.merchant_redemptions r join boss_private.merchant_redemption_intents t on t.id=r.intent_id
    join boss_private.member_wallet_entries w on w.reference=r.id::text and w.person=r.person_id`);
  assert.deepEqual(rows, [{ id: receipt.id, clerk_id: clerk, terms_snapshot: austin.terms,
    window_key: "lifetime", reference: receipt.id, used: true }]);
  const account = await wallet(db, first, now);
  assert.deepEqual(account?.entries.map(e => [e.kind, e.cents]), [["redemption", 0], ["earn", 505]]);
  assert.equal(account?.balanceCents, 505);
  assert.equal(account?.varianceCents, 0);
});

test("coupons share one daily and total allowance across locations, with the selected variant on the receipt", async () => {
  await activate();
  const dallas = await forCity("Dallas");
  const west = await forCity("Fort Worth");
  assert.equal(dallas.dealId.split(":")[0], west.dealId.split(":")[0]);
  assert.notEqual(dallas.phone, west.phone);
  assert.notEqual(dallas.variant, west.variant);
  const firstUse = await redeemDeal(db, first, dallas.dealId, randomUUID(), now);
  assert.equal(firstUse.variant, dallas.variant);
  assert.equal(firstUse.mode, "code");
  assert.match(firstUse.instructions, /Downtown Dallas/);
  assert.deepEqual([firstUse.remaining, firstUse.dailyRemaining], [3, 1]);
  const next = await forCity("Fort Worth");
  assert.deepEqual([next.remaining, next.dailyRemaining, next.canRedeem], [3, 1, true]);
  const secondUse = await redeemDeal(db, first, west.dealId, randomUUID(), now);
  assert.equal(secondUse.variant, west.variant);
  assert.match(secondUse.instructions, /West Fort Worth/);
  assert.notEqual(firstUse.asset, secondUse.asset);
  await denied(() => redeemDeal(db, first, dallas.dealId, randomUUID(), now), "PT409");
  await db.exec("set constraints all immediate");
  const current = await forCity("Dallas");
  assert.deepEqual([current.remaining, current.dailyRemaining, current.canRedeem], [2, 0, false]);
  const { rows } = await db.query(`select boss_private.member_daily_uses($1,f.id,f.usage_timezone,
      clock_timestamp() + interval '1 day') as tomorrow,
      boss_private.merchant_usage($1,f.id,boss_private.merchant_window(f))::int as lifetime
    from public.merchant_offer_families f join public.merchant_offer_revisions r on f.id = r.family_id
    where r.id = $2`, [first, west.dealId.split(":")[0]]);
  assert.deepEqual(rows, [{ tomorrow: 0, lifetime: 2 }]);
});

test("all four redemption displays originate in BOSS, appear only on use and survive exact retries", async () => {
  await activate();
  const issued = new Set<string>();
  for (const [city, mode] of [["Austin", "show"], ["Dallas", "code"], ["Houston", "barcode"], ["El Paso", "qr"]]) {
    const offer = await forCity(city);
    assert.match(offer.phone, /^\+1\d{10}$/);
    assert.match(offer.logo, /^\/merchant-images\/\w+\.png$/);
    assert.ok(offer.address && offer.state && offer.zip && offer.merchantDescription);
    assert.ok(Date.parse(offer.endsAt) > Date.parse(offer.startsAt));
    assert.equal("instructions" in offer || "asset" in offer || "mode" in offer, false);
    const request = randomUUID();
    assert.equal(await redemption(db, first, request, now), null);
    const receipt = await redeemDeal(db, first, offer.dealId, request, now);
    assert.equal(receipt.mode, mode);
    assert.match(receipt.asset, /^[A-Z0-9]{12}$/);
    assert.match(receipt.instructions, /cashier/);
    issued.add(receipt.asset);
    assert.deepEqual(await redeemDeal(db, first, offer.dealId, request, now), { ...receipt, replayed: true });
    const publicCopy = JSON.stringify([await memberDeals(db, first, now), await wallet(db, first, now), await alerts(db, first)]);
    assert.ok(!publicCopy.includes(receipt.asset) && !publicCopy.includes(receipt.instructions));
  }
  assert.equal(issued.size, 4);
  assert.equal((await wallet(db, first, now))?.entries.length, 4);
  await denied(() => db.exec("update boss_private.member_test_counters set instructions='https://example.invalid'"), "23514");
});

test("changed method, inactive offer, suspended coverage and revoked clerk cannot be redeemed from stale forms", async () => {
  await activate();
  const austin = await forCity("Austin");
  const redeem = () => redeemDeal(db, first, austin.dealId, randomUUID(), now);
  await db.exec("update boss_private.merchant_redemption_methods set method='text',code='EXAMPLE'");
  assert.deepEqual(await memberDeals(db, first, now), []);
  await denied(redeem, "PT404");
  await db.exec("update boss_private.merchant_redemption_methods set method='honor',code=null");
  await db.exec("update public.merchant_offer_families set status='paused'");
  await denied(redeem, "PT404");
  await db.exec("update public.merchant_offer_families set status='active'");
  await db.query("update public.discount_memberships set state='suspended' where subject_id=$1", [first]);
  await denied(redeem, "PT403");
  await db.exec("update public.merchant_access_assignments set status='ended'");
  await denied(redeem, "PT404");
  assert.deepEqual(await memberDeals(db, first, now), []);
});

test("wallet failure rolls back the merchant intent, use, audit and allowance together", async () => {
  await activate();
  const austin = await forCity("Austin");
  await db.exec(`alter table boss_private.member_wallet_entries add constraint forced_failure check (kind <> 'redemption')`);
  await denied(() => redeemDeal(db, first, austin.dealId, randomUUID(), now), "23514");
  assert.equal((await forCity("Austin")).remaining, 1);
  const { rows } = await db.query(`select
    (select count(*)::int from boss_private.merchant_redemption_intents) as intents,
    (select count(*)::int from public.merchant_redemptions) as uses,
    (select count(*)::int from public.merchant_history) as audit,
    (select count(*)::int from boss_private.member_deal_receipts) as receipts`);
  assert.deepEqual(rows, [{ intents: 0, uses: 0, audit: 0, receipts: 0 }]);
});

test("private operations and counter information stay outside the API", async () => {
  const { rows } = await db.query(`select role from unnest(array['anon','authenticated','service_role','boss_payment_worker']) role
    where has_table_privilege(role,'boss_private.member_offers','SELECT')
      or has_table_privilege(role,'boss_private.member_deal_receipts','SELECT')
      or has_table_privilege(role,'boss_private.member_test_counters','INSERT')
      or has_function_privilege(role,'boss_private.redeem_member_deal(uuid,uuid,uuid,uuid,timestamptz)','EXECUTE')`);
  assert.deepEqual(rows, []);
  await activate();
  await denied(() => db.query(`select boss_private.post_member_wallet($1,'redemption',$2,'TEST',0,$3)`,
    [first, randomUUID(), now]), "23514");
});

test("premium offers and redemption last through the final millisecond of the first qualifying gift year", async () => {
  const gift = "2027-06-15T12:00:00.123Z";
  const deadline = "2027-12-29T11:00:00.000Z";
  const last = "2028-06-15T12:00:00.122Z";
  const end = "2028-06-15T12:00:00.123Z";
  const input = { person: first, reference: "qualifying", choiceId: "owls", cents: 2500 };
  await donate(db, { ...input, reference: "small", cents: 2499 }, now);
  await donate(db, input, gift);
  await donate(db, input, "2027-07-01T12:00:00.000Z");
  await donate(db, { ...input, reference: "later", cents: 5000 }, "2027-11-01T12:00:00.000Z");
  assert.deepEqual(await memberDeals(db, first, "2027-06-15T12:00:00.122Z"), []);
  for (const at of [gift, deadline, last]) {
    const active = await member(db, first, at);
    assert.deepEqual([active?.status, active?.premiumAt, active?.benefitEnd], ["premium", gift, end]);
    assert.equal((await memberDeals(db, first, at)).filter(o => o.canRedeem).length, 5);
  }
  const offer = (await memberDeals(db, first, last)).find(o => o.city === "Dallas")!;
  const receipt = await redeemDeal(db, first, offer.dealId, randomUUID(), last);
  assert.equal(receipt.remaining, 3);
  assert.equal((await member(db, first, end))?.status, "expired");
  assert.deepEqual(await memberDeals(db, first, end), []);
  await denied(() => redeemDeal(db, first, offer.dealId, randomUUID(), end), "PT403");
  assert.equal((await wallet(db, first, end))?.entries.length, 1);
});
