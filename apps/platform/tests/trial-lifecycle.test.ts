import assert from "node:assert/strict";
import test from "node:test";
import schedule from "../scripts/back-office/trial-schedule.fixture.json";
import {
  addCampaign, campaigns, cancel, choices, donate, expireTrials, member, members, preferences, signup,
} from "../src/lib/trials/lifecycle";
import { personId } from "../src/lib/trials/identity";
import type { Campaign, Signup } from "../src/lib/trials/types";
import { testDatabase } from "./trial-fixture";

const one = personId("one");
const two = personId("two");
const start = "2024-02-29T11:12:13.456Z";
const tomorrow = "2024-03-01T11:12:13.456Z";
const eligibilityEnd = "2025-02-28T11:12:13.456Z";
const premiumEnd = "2025-03-01T11:12:13.456Z";
const austin: Signup = {
  campaignId: "austin", firstName: "Blair", lastName: "West", email: "Blair@example.invalid",
  mobile: "(512) 555-0101", zip: "78701", address: null, choiceId: "owls", emailAlerts: true, textAlerts: false,
};
const dallas: Signup = {
  campaignId: "dallas", firstName: "River", lastName: "Park", email: "river@example.invalid",
  mobile: "+1 214 555 0102", zip: "75201", address: null, choiceId: "district", emailAlerts: false, textAlerts: true,
};
const donation = { person: one, choiceId: "owls", cents: 2500, reference: "TEST-123" };

test("the same existing BOSS account moves from no trial to trial to premium and expiry", async t => {
  const db = await testDatabase(t, ["one"]);
  async function check(state: string) {
    const { rows } = await db.query(`SELECT p.id, p.status, p.display_name, p.trial_status,
      a.id AS account, a.auth_user_id, a.account_status
      FROM public.people p JOIN public.user_accounts a ON a.person_id = p.id`);
    assert.deepEqual(rows, [{ id: one, status: "active", display_name: "one", trial_status: state,
      account: personId("account:one"), auth_user_id: personId("auth:one"), account_status: "active" }]);
  }
  await check("none");
  assert.equal(await member(db, one, start), null);
  await assert.rejects(signup(db, personId("missing"), austin, start));
  const crafted = { ...austin, city: "Dallas", days: 90, premiumAt: start, benefitEnd: "2099-01-01" };
  await signup(db, one, crafted, start);
  await check("trial");
  await donate(db, donation, tomorrow);
  await check("premium");
  const { rows: [row] } = await db.query(`SELECT trial_city, trial_days, trial_choice_id,
    trial_start = $1::timestamptz AS start_ok, trial_premium_at = $2::timestamptz AS activation_ok,
    trial_benefit_end = $3::timestamptz AS eligibility_ok, trial_premium_end = $4::timestamptz AS premium_ok
    FROM public.people WHERE id = $5`, [start, tomorrow, eligibilityEnd, premiumEnd, one]);
  assert.deepEqual(row, { trial_city: "Austin", trial_days: 30, trial_choice_id: "owls",
    start_ok: true, activation_ok: true, eligibility_ok: true, premium_ok: true });
  await expireTrials(db, eligibilityEnd);
  await check("premium");
  assert.equal((await member(db, one, "2025-03-01T11:12:13.455Z"))?.status, "premium");
  assert.equal((await member(db, one, premiumEnd))?.status, "expired");
  await expireTrials(db, premiumEnd);
  await check("expired");
  const expired = await member(db, one, premiumEnd);
  assert.deepEqual([expired?.status, expired?.premiumAt, expired?.benefitEnd], ["expired", tomorrow, premiumEnd]);
});

test("Austin and Dallas retain their campaign terms and leap-day signup eligibility cutoff", async t => {
  const db = await testDatabase(t, ["one", "two"]);
  await db.exec("SET LOCAL TIME ZONE 'America/Chicago'");
  await signup(db, one, austin, start);
  await signup(db, two, dallas, start);
  assert.equal(await member(db, one, "2024-02-28T00:00:00Z"), null);
  assert.deepEqual((await members(db, start)).sort((a,b) => a.city.localeCompare(b.city)).map(m => [
    m.person, m.city, m.days, m.status, m.start, m.trialEnd, m.benefitEnd, m.choiceName,
  ]), [
    [one, "Austin", 30, "trial", start, "2024-03-30T11:12:13.456Z", eligibilityEnd, "Owls Basketball"],
    [two, "Dallas", 90, "trial", start, "2024-05-29T11:12:13.456Z", eligibilityEnd, "Lake District"],
  ]);
  const saved = await member(db, one, start);
  assert.equal(saved?.email, "blair@example.invalid");
  assert.equal(saved?.mobile, "+15125550101");
  assert.equal((await member(db, one, "2024-03-30T11:12:13.455Z"))?.status, "trial");
  assert.equal((await member(db, one, "2024-03-30T11:12:13.456Z"))?.status, "expired");
  assert.equal((await member(db, two, "2024-03-30T11:12:13.456Z"))?.status, "trial");
});

for (const campaign of [
  { id: "austin", city: "Austin", days: 30 },
  { id: "round-rock", city: "Round Rock", days: 60 },
  { id: "dallas", city: "Dallas", days: 90 },
] as const) {
  test(`${campaign.city} TEST signup keeps the full ${campaign.days}-day campaign term to the exact UTC cutoff`, async t => {
    const db = await testDatabase(t, ["one"]);
    await db.exec("SET LOCAL TIME ZONE 'Asia/Tokyo'");
    if (campaign.id === "round-rock") await addCampaign(db, campaign);
    assert.deepEqual((await campaigns(db)).find(c => c.id === campaign.id), campaign);

    // A different proof day must not silently shift all three expected dates together.
    assert.equal(schedule.start, "2026-12-28T16:30:00.000Z");
    const end = schedule.ends[campaign.days];
    const input = campaign.id === "dallas" ? dallas : austin;
    await signup(db, one, { ...input, campaignId: campaign.id }, schedule.start);
    const record = await member(db, one, schedule.start);
    assert.ok(record);
    assert.deepEqual([record.campaignId, record.city, record.days, record.start, record.trialEnd, record.status],
      [campaign.id, campaign.city, campaign.days, schedule.start, end, "trial"]);
    assert.equal(Date.parse(record.trialEnd) - Date.parse(record.start), campaign.days * 86_400_000);

    const last = new Date(Date.parse(end) - 1).toISOString();
    assert.equal((await member(db, one, last))?.status, "trial");
    assert.equal((await member(db, one, end))?.status, "expired");
  });
}

test("new city and term rows work at runtime, independent of the home ZIP and later campaign changes", async t => {
  const db = await testDatabase(t, ["one"]);
  const row: Campaign = { id: "round-rock-1", city: "Round Rock, TX", days: 60 };
  await addCampaign(db, row);
  assert.deepEqual((await campaigns(db)).find(c => c.id === row.id), row);
  const referral = { ...austin, campaignId: row.id, address: "100 Sample Street, Austin, TX 78701" };
  await signup(db, one, referral, "2026-12-28T10:00:00Z");
  await db.query("UPDATE boss_private.trial_campaigns SET city='Dallas', days=30 WHERE id=$1", [row.id]);
  const saved = await member(db, one, "2026-12-28T10:00:00Z");
  assert.ok(saved);
  assert.deepEqual([saved.city, saved.days, saved.zip, saved.address], [row.city, 60, "78701", referral.address]);
  assert.equal(saved.benefitEnd, "2027-12-28T10:00:00.000Z");
  assert.equal(saved.trialEnd, "2027-02-26T10:00:00.000Z");
  await assert.rejects(addCampaign(db, row));
  for (const input of [{ id: "bad code" }, { id: "UPPER" }, { city: " " }, { days: 45 }]) {
    await assert.rejects(addCampaign(db, { ...row, id: "other", ...input } as Campaign));
  }
  assert.equal((await campaigns(db)).length, 3);
});

test("one person, normalized email and mobile cannot start another trial in another city", async t => {
  const db = await testDatabase(t, ["one", "two"]);
  await signup(db, one, austin, start);
  await cancel(db, one, tomorrow);
  await assert.rejects(signup(db, one, dallas, tomorrow));
  await assert.rejects(signup(db, two, { ...dallas, email: "  BLAIR@example.invalid  " }, tomorrow));
  await assert.rejects(signup(db, two, { ...dallas, mobile: "+1 512.555.0101" }, tomorrow));
  assert.equal((await members(db, tomorrow)).length, 1);
  assert.equal((await member(db, one, tomorrow))?.status, "cancelled");
  assert.equal((await db.query<{trial_status: string}>("SELECT trial_status FROM public.people WHERE id=$1", [two])).rows[0].trial_status, "none");
});

test("signup validates contacts and choice, never collects birth date, government ID or card details", async t => {
  const db = await testDatabase(t, ["one"]);
  assert.deepEqual(choices.map(c => c.id), ["district", "owls", "hawks", "bears"]);
  for (const bad of [
    { firstName: "" }, { lastName: "  " }, { firstName: "No\u2014dash" }, { mobile: "123" },
    { email: "bad" }, { mobile: "mobile" }, { zip: "XXXXX" }, { zip: "00000" }, { address: "Unknown address" },
    { address: "100 Sample Street, Austin, TX 78701", zip: "75201" }, { campaignId: "unknown" },
    { choiceId: "" }, { choiceId: "unlisted" }, { emailAlerts: 1 },
  ]) {
    await assert.rejects(signup(db, one, { ...austin, ...bad } as Signup, start));
  }
  assert.equal((await members(db, start)).length, 0);
  const extra = { ...austin, address: " ", birthDate: "unused", governmentId: "unused", card: "unused" };
  await signup(db, one, extra, start);
  const result = await member(db, one, start);
  assert.equal(result?.address, null);
  assert.doesNotMatch(JSON.stringify(result), /unused/);
  assert.equal((await db.query<{date_of_birth: string | null}>("SELECT date_of_birth FROM public.people WHERE id=$1", [one])).rows[0].date_of_birth, null);
});

test("cancellation stops trial and alerts immediately with independent, recorded channel consent", async t => {
  const db = await testDatabase(t, ["one", "two"]);
  await signup(db, one, austin, start);
  await signup(db, two, dallas, start);
  await preferences(db, one, false, true, tomorrow);
  const at = "2024-03-02T11:12:13.456Z";
  await cancel(db, one, at);
  await cancel(db, one, at);
  const saved = await member(db, one, at);
  assert.ok(saved);
  assert.deepEqual([saved.status, saved.cancelledAt, saved.emailAlerts, saved.textAlerts, saved.choiceName],
    ["cancelled", at, false, false, "Owls Basketball"]);
  assert.equal((await member(db, two, at))?.status, "trial");
  await assert.rejects(preferences(db, one, true, true, at));
  await assert.rejects(cancel(db, personId("unknown"), at));
  const history = await db.query<{ reason: string; email_alerts: boolean; text_alerts: boolean; recorded_at: string }>(
    `SELECT reason, email_alerts, text_alerts,
    to_char(recorded_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS recorded_at
    FROM boss_private.trial_consent WHERE person=$1 ORDER BY id`, [one]);
  assert.deepEqual(history.rows.map(h => [h.reason, h.recorded_at, h.email_alerts, h.text_alerts]), [
    ["signup", start, true, false], ["preferences", tomorrow, false, true], ["cancel", at, false, false],
  ]);
});

test("one matching TEST donation activates premium without network access or replay", async t => {
  const db = await testDatabase(t, ["one", "two"]);
  const network = t.mock.method(globalThis, "fetch", () => { throw Error("No payment network"); });
  await signup(db, one, austin, start);
  await signup(db, two, dallas, start);
  for (const bad of [{ person: personId("unknown") }, { choiceId: "district" }, { cents: -50 }, { cents: 0 },
    { cents: 2500.5 }, { cents: Number.MAX_SAFE_INTEGER + 1 }, { reference: " " }]) {
    await assert.rejects(donate(db, { ...donation, ...bad }, tomorrow));
  }
  await donate(db, { ...donation, cents: 2499, reference: "small-a" }, tomorrow);
  await donate(db, { ...donation, cents: 1, reference: "small-b" }, tomorrow);
  assert.equal((await member(db, one, tomorrow))?.status, "trial");
  // Even a server-side account update must point at this person's qualifying gift.
  await db.exec("SAVEPOINT evidence");
  await assert.rejects(db.query(`UPDATE public.people SET trial_status='premium', trial_premium_at=$1,
    trial_premium_reference='small-a' WHERE id=$2`, [tomorrow, one]), { code: "23503" });
  await db.exec("ROLLBACK TO SAVEPOINT evidence");
  await donate(db, donation, tomorrow);
  await donate(db, donation, tomorrow);
  await assert.rejects(donate(db, { ...donation, cents: 3000 }, tomorrow));
  await assert.rejects(donate(db, { ...donation, person: two, choiceId: "district" }, tomorrow));
  const records = await db.query<{ person: string; choice_id: string; cents: number; mode: string }>(
    "SELECT person, choice_id, cents::int, mode FROM boss_private.trial_donations ORDER BY reference");
  assert.equal(records.rows.length, 3);
  assert.deepEqual(records.rows.find(row => row.cents === 2500), { person: one, choice_id: "owls", cents: 2500, mode: "TEST" });
  const premium = await member(db, one, tomorrow);
  assert.ok(premium);
  assert.deepEqual([premium.status, premium.premiumAt, premium.benefitEnd], ["premium", tomorrow, premiumEnd]);
  assert.equal((await member(db, two, tomorrow))?.status, "trial");
  assert.equal((await member(db, one, eligibilityEnd))?.status, "premium");
  assert.equal(network.mock.callCount(), 0);
});

test("a later qualifying gift gives cancelled and expired trial users a full premium year without changing their trial", async t => {
  const db = await testDatabase(t, ["one", "two"]);
  await signup(db, one, austin, start);
  await signup(db, two, dallas, start);
  await cancel(db, one, tomorrow);
  const later = "2024-12-10T11:12:13.456Z";
  await expireTrials(db, later);
  assert.equal((await member(db, two, later))?.status, "expired");
  await assert.rejects(donate(db, donation, "2024-02-28T00:00:00Z"));
  await donate(db, donation, later);
  await donate(db, { person: two, choiceId: "district", reference: "org-gift", cents: 3000 }, later);
  await expireTrials(db, eligibilityEnd);
  const active = await members(db, eligibilityEnd);
  assert.deepEqual(active.sort((a, b) => a.city.localeCompare(b.city)).map(m => [
    m.person, m.start, m.trialEnd, m.choiceName, m.status, m.premiumAt, m.benefitEnd,
  ]), [
    [one, start, "2024-03-30T11:12:13.456Z", "Owls Basketball", "premium", later, "2025-12-10T11:12:13.456Z"],
    [two, start, "2024-05-29T11:12:13.456Z", "Lake District", "premium", later, "2025-12-10T11:12:13.456Z"],
  ]);
  const saved = await member(db, one, eligibilityEnd);
  assert.deepEqual([saved?.cancelledAt, saved?.emailAlerts, saved?.textAlerts], [tomorrow, false, false]);
  await assert.rejects(donate(db, { ...donation, reference: "too-late" }, eligibilityEnd));
});

test("the first qualifying gift sets both premium dates even after a replay and a second qualifying gift", async t => {
  const db = await testDatabase(t, ["one"]);
  await signup(db, one, austin, start);
  await donate(db, { ...donation, cents: 2499, reference: "below-threshold" }, start);
  await assert.rejects(donate(db, { ...donation, choiceId: "hawks", reference: "wrong-team" }, start));
  assert.equal((await member(db, one, start))?.premiumAt, null);
  await donate(db, donation, tomorrow);
  await donate(db, donation, "2024-04-10T15:00:00Z");
  const second = "2024-08-01T16:25:00Z";
  await donate(db, { ...donation, reference: "another-gift", cents: 5000 }, second);
  const m = await member(db, one, second);
  assert.deepEqual([m?.premiumAt, m?.benefitEnd, m?.choiceId], [tomorrow, premiumEnd, "owls"]);
  const gifts = await db.query(`SELECT d.reference, d.reference = p.trial_premium_reference AS activated
    FROM boss_private.trial_donations d JOIN public.people p ON p.id = d.person
    WHERE d.person = $1 ORDER BY d.recorded_at`, [one]);
  assert.deepEqual(gifts.rows, [
    { reference: "below-threshold", activated: false },
    { reference: donation.reference, activated: true },
    { reference: "another-gift", activated: false },
  ]);
  assert.equal((await member(db, one, premiumEnd))?.status, "expired");
});

test("the final eligible millisecond can start a full year, but the signup anniversary cannot", async t => {
  const db = await testDatabase(t, ["one", "two"]);
  await signup(db, one, austin, start);
  await signup(db, two, dallas, start);
  const last = "2025-02-28T11:12:13.455Z";
  await expireTrials(db, last);
  await donate(db, donation, last);
  await assert.rejects(donate(db, { person: two, choiceId: "district", reference: "late", cents: 2500 }, eligibilityEnd));
  await expireTrials(db, eligibilityEnd);
  const active = await member(db, one, eligibilityEnd);
  assert.deepEqual([active?.status, active?.premiumAt, active?.benefitEnd],
    ["premium", last, "2026-02-28T11:12:13.455Z"]);
  const expired = await member(db, two, eligibilityEnd);
  assert.deepEqual([expired?.status, expired?.premiumAt, expired?.benefitEnd], ["expired", null, eligibilityEnd]);
});

test("a premium year spanning February 29 runs all 366 days", async t => {
  const db = await testDatabase(t, ["one"]);
  await signup(db, one, austin, "2023-12-15T09:00:00Z");
  await donate(db, donation, "2024-01-02T10:30:00Z");
  const day366 = await member(db, one, "2025-01-01T10:30:00Z");
  assert.deepEqual([day366?.status, day366?.benefitEnd], ["premium", "2025-01-02T10:30:00.000Z"]);
  assert.equal((await member(db, one, "2025-01-02T10:30:00Z"))?.status, "expired");
});

test("a leap-day donation clamps its UTC anniversary to February 28 regardless of database time zone", async t => {
  const db = await testDatabase(t, ["one"]);
  await db.exec("SET LOCAL TIME ZONE 'Asia/Tokyo'");
  await signup(db, one, austin, "2024-02-01T09:00:00Z");
  // In Tokyo this gift is already on March 1.
  const leapGift = "2024-02-29T23:59:59.900Z";
  const anniversary = "2025-02-28T23:59:59.900Z";
  await donate(db, donation, leapGift);
  const before = await member(db, one, "2025-02-28T23:59:59.899Z");
  assert.deepEqual([before?.status, before?.premiumAt, before?.benefitEnd], ["premium", leapGift, anniversary]);
  assert.equal((await member(db, one, anniversary))?.status, "expired");
});

test("a suspended BOSS person or inactive login cannot enroll, receive alerts, or activate premium", async t => {
  const db = await testDatabase(t, ["one", "two"]);
  await signup(db, one, austin, start);
  await db.query("UPDATE public.user_accounts SET account_status='inactive' WHERE person_id=$1", [one]);
  await db.query("UPDATE public.people SET status='suspended' WHERE id=$1", [two]);
  await assert.rejects(signup(db, two, dallas, start));
  assert.equal(await member(db, one, tomorrow), null);
  assert.deepEqual(await members(db, tomorrow), []);
  await assert.rejects(donate(db, donation, tomorrow));
  await assert.rejects(preferences(db, one, true, true, tomorrow));
});

test("existing BOSS column access is preserved and client roles cannot see or assign trial state", async t => {
  const db = await testDatabase(t, ["one"]);
  const grants = await db.query(`SELECT
      has_column_privilege('authenticated','public.people','id','SELECT') AS read_id,
      has_column_privilege('service_role','public.people','first_name','UPDATE') AS update_name,
      has_column_privilege('service_role','public.people','id','INSERT') AS insert_id,
      has_table_privilege('service_role','public.people','DELETE') AS can_delete,
      (SELECT relrowsecurity FROM pg_class WHERE oid='public.people'::regclass) AS rls`);
  assert.deepEqual(grants.rows[0], { read_id: true, update_name: true, insert_id: true, can_delete: true, rls: true });
  const fields = await db.query(`SELECT attname FROM pg_attribute CROSS JOIN
      unnest(ARRAY['anon','authenticated','service_role']) AS role(name)
    WHERE attrelid = 'public.people'::regclass AND attname LIKE 'trial_%'
      AND has_column_privilege(role.name,'public.people',attname,'SELECT,INSERT,UPDATE')`);
  assert.deepEqual(fields.rows, []);
  const privateTables = await db.query(`SELECT relname FROM pg_class CROSS JOIN
    unnest(ARRAY['anon','authenticated','service_role']) AS role(name)
    WHERE relnamespace = 'boss_private'::regnamespace
      AND relname IN ('trial_campaigns','trial_cities','trial_consent','trial_donations')
      AND (NOT relrowsecurity OR has_table_privilege(role.name, oid, 'SELECT,INSERT,UPDATE,DELETE'))`);
  assert.deepEqual(privateTables.rows, []);
});
