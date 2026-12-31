import assert from "node:assert/strict";
import { personId } from "../../src/lib/trials/identity";
import { addDeal, alerts, nearbyDeals } from "../../src/lib/trials/alerts";
import { cancel, donate, member, signup } from "../../src/lib/trials/lifecycle";
import type { Db } from "../../src/lib/trials/database";
import { activePerson } from "./accounts";
import schedule from "./trial-schedule.fixture.json";

export const subjects = ["trial-one", "trial-two"];

export async function identities(db: Db) {
  const { rows } = await db.query(`
    select p.id as person, a.id as account, a.auth_user_id as login, p.created_at as created,
      a.account_status as access, p.trial_status as state, p.trial_city as city, p.trial_campaign_id as campaign,
      p.trial_days as days, p.trial_choice_name as choice, p.trial_start as start, p.trial_end as trial_end,
      p.trial_benefit_end as benefit_end, p.trial_cancelled_at as cancelled, p.trial_premium_at as premium,
      p.trial_premium_end as premium_end,
      p.trial_email_alerts as email_consent, p.trial_text_alerts as text_consent
    from public.people p join public.user_accounts a on a.person_id = p.id
    where p.id in ($1,$2) order by p.id`, subjects.map(personId));
  const { rows: [counts] } = await db.query(`
    select (select count(*)::int from public.people) as people,
           (select count(*)::int from public.user_accounts) as accounts`);
  return { counts, rows };
}

// Both identities and their sign-in links must predate this exercise. Only
// synthetic UUIDs are selected. Never log a real identity or a contact field.
export async function proveAccounts(db: Db) {
  const [one, two] = subjects.map(personId);
  const before = await identities(db);
  assert.equal(before.rows.length, 2);
  assert.ok(before.rows.every(row => row.state === "none"));
  for (const name of subjects) assert.equal((await activePerson(db, name))?.id, personId(name));
  const { start, next, signupAnniversary, premiumEnd } = schedule;
  await signup(db, one, {
    firstName: "Blair", lastName: "West", email: "trial-one@example.invalid", mobile: "5125550101",
    zip: "78701", address: null, emailAlerts: true, textAlerts: false, campaignId: "austin", choiceId: "owls",
  }, start);
  await signup(db, two, {
    firstName: "River", lastName: "Park", email: "trial-two@example.invalid", mobile: "2145550102",
    zip: "75201", address: null, emailAlerts: false, textAlerts: true, campaignId: "dallas", choiceId: "district",
  }, start);
  const during = await identities(db);
  assert.ok(during.rows.every(row => row.state === "trial"));
  assert.ok(during.rows.every(row => row.premium_end === null));
  for (const [person, days] of [[one, 30], [two, 90]] as const) {
    const row = during.rows.find(r => r.person === person);
    assert.ok(row);
    assert.equal(row.days, days);
    assert.equal(new Date(String(row.start)).toISOString(), start);
    assert.equal(new Date(String(row.trial_end)).toISOString(), schedule.ends[days]);
  }
  const offer = { id: "trial-round-rock", title: "Round Rock breakfast", code: "TEST-BREAKFAST",
    latitude: 30.6922, longitude: -97.7431 };
  await addDeal(db, offer, start);
  const inside = await alerts(db, one);
  const outside = await alerts(db, two);
  assert.equal(inside.length, 1);
  assert.equal(inside[0].channel, "email");
  assert.ok(inside[0].miles > 29 && inside[0].miles < 30);
  assert.equal(outside.length, 0);
  const trial = await member(db, one, start);
  assert.ok(trial && trial.status === "trial");
  assert.equal(trial.benefitEnd, signupAnniversary);
  assert.equal((await nearbyDeals(db, trial))[0]?.code, "");
  await cancel(db, two, next);
  await donate(db, { reference: "TEST-TRIAL-75", person: one, choiceId: "owls", cents: 2500 }, next);
  const after = await identities(db);
  const identity = (value: typeof before) => value.rows.map(({ person, account, login, created, access }) =>
    ({ person, account, login, created, access }));
  for (const phase of [during, after]) {
    assert.deepEqual(phase.counts, before.counts);
    assert.deepEqual(identity(phase), identity(before));
  }
  const premium = await member(db, one, next);
  const stopped = await member(db, two, next);
  assert.ok(premium && stopped);
  assert.deepEqual([premium.city, premium.days, premium.status, premium.choiceName],
    ["Austin", 30, "premium", "Owls Basketball"]);
  assert.deepEqual([stopped.city, stopped.days, stopped.status, stopped.choiceName],
    ["Dallas", 90, "cancelled", "Lake District"]);
  assert.deepEqual(await nearbyDeals(db, stopped), []);
  assert.equal(stopped.start, start);
  assert.equal(stopped.benefitEnd, signupAnniversary);
  assert.equal(after.rows.find(row => row.person === two)?.premium_end, null);
  const activated = after.rows.find(row => row.person === one);
  assert.ok(activated);
  assert.equal(new Date(String(activated.benefit_end)).toISOString(), signupAnniversary);
  assert.equal(new Date(String(activated.premium_end)).toISOString(), premiumEnd);

  // Read effective access at each instant without changing the persisted account.
  // Retain only whether a code was visible, never the code or contact fields.
  const accessChecks = [];
  for (const [at, expected] of [
    [next, "premium"],
    [signupAnniversary, "premium"],
    ["2027-12-29T08:59:59.999Z", "premium"],
    [premiumEnd, "expired"],
    ["2027-12-29T09:00:00.001Z", "expired"],
  ] as const) {
    const record = await member(db, one, at);
    assert.ok(record);
    assert.equal(record.person, one);
    assert.equal(record.start, start);
    assert.equal(record.trialBenefitEnd, signupAnniversary);
    assert.equal(record.premiumAt, next);
    assert.equal(record.benefitEnd, premiumEnd);
    assert.equal(record.status, expected);
    const deals = await nearbyDeals(db, record);
    if (expected === "premium") assert.equal(deals[0]?.code, offer.code);
    else assert.deepEqual(deals, []);
    accessChecks.push({ at, status: record.status, codeVisible: Boolean(deals[0]?.code) });
  }
  const { rows: donations } = await db.query(`
    select reference, person, choice_id, cents::int, mode from boss_private.trial_donations
    where reference = 'TEST-TRIAL-75' and recorded_at = $1::timestamptz`, [next]);
  assert.deepEqual(donations, [{ reference: "TEST-TRIAL-75", person: one, choice_id: "owls", cents: 2500, mode: "TEST" }]);
  const premiumWindow = {
    person: one, signupAt: premium.start, signupAnniversary, donationAt: premium.premiumAt,
    premiumEndExclusive: premium.benefitEnd, accessChecks,
  };
  return { before, during, after, donations, inside, outside, identityUnchanged: true, premiumWindow };
}
