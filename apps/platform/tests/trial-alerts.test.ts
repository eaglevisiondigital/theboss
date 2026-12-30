import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import type { Db } from "../src/lib/trials/database";
import { personId } from "../src/lib/trials/identity";
import { testDatabase } from "./trial-fixture";
import { addDeal, addLocation, alerts, deals, locations, nearbyDeals, resolveHome, seedLocations } from "../src/lib/trials/alerts";
import { cancel, donate, member, preferences, signup } from "../src/lib/trials/lifecycle";
import type { Deal, Signup } from "../src/lib/trials/types";

const start = "2026-12-28T10:00:00.000Z";
const later = "2026-12-29T10:00:00.000Z";
const street = "100 Sample Street, Austin, TX 78701";
const offer: Deal = {
  id: "market", title: "Farmers market special", code: "PREMIUM-ONLY", latitude: 30.2672, longitude: -97.7431,
};

function database(t: TestContext) {
  return testDatabase(t, ["sample-1", "sample-2", "sample-3", "sample-4"]);
}

async function join(db: Db, n: number, overrides: Partial<Signup> = {}, now = start) {
  const person = personId("sample-" + n);
  await signup(db, person, {
    firstName: "Sample", lastName: "Member", email: person + "@example.invalid", mobile: "512555010" + n,
    campaignId: "austin", zip: "78701", address: null, choiceId: "owls", emailAlerts: true, textAlerts: false,
    ...overrides,
  }, now);
  return person;
}

test("TEST location data is repeatable and an unrecognized address never falls back to a ZIP", async t => {
  const db = await database(t);
  await seedLocations(db);
  assert.equal((await locations(db)).length, 3);
  assert.deepEqual(await resolveHome(db, "78701", null), { latitude: 30.2672, longitude: -97.7431 });
  assert.deepEqual(await resolveHome(db, "78701", " 100 SAMPLE   Street, Austin, TX 78701 "),
    { latitude: 30.25, longitude: -97.7431 });
  await assert.rejects(resolveHome(db, "75201", street));
  await assert.rejects(join(db, 1, { address: "Unknown TEST address" }));
  await assert.rejects(join(db, 1, { zip: "00000" }));
  assert.equal(await member(db, personId("sample-1"), start), null);
});

test("new ZIPs and street refinements are database rows, independent of the referral city", async t => {
  const db = await database(t);
  const point = { latitude: 42.357, longitude: -71.065 };
  const location = { zip: "02108", address: "20 Example Place", ...point };
  await assert.rejects(addLocation(db, location));
  await addLocation(db, { ...location, address: null, latitude: 42.35 });
  await addLocation(db, location);
  await addLocation(db, location);
  assert.equal((await locations(db)).length, 5);
  assert.deepEqual(await resolveHome(db, location.zip, location.address), point);
  await assert.rejects(addLocation(db, { ...location, latitude: 42.7 }));
  const user = await join(db, 1, { zip: location.zip, address: location.address });
  await addDeal(db, offer, later);
  assert.deepEqual(await alerts(db, user), []);
  await addDeal(db, { ...offer, id: "boston", ...point }, later);
  assert.equal((await alerts(db, user))[0].miles, 0);
});

test("Austin receives one TEST email and Dallas receives none for the same nearby deal", async t => {
  const db = await database(t);
  const nearby = await join(db, 1);
  const far = await join(db, 2, { campaignId: "dallas", zip: "75201", textAlerts: true });
  await addDeal(db, offer, later);
  assert.deepEqual(await alerts(db, nearby), [{
    person: nearby, dealId: offer.id, channel: "email", sentAt: later, miles: 0, message: "Nearby deal · " + offer.title,
  }]);
  assert.deepEqual(await alerts(db, far), []);
  assert.deepEqual(await alerts(db, personId("unknown")), []);
});

test("an optional street address refines the match in either direction near the 30-mile boundary", async t => {
  const db = await database(t);
  const zip = await join(db, 1);
  const precise = await join(db, 2, { address: street, emailAlerts: false, textAlerts: true });
  await addDeal(db, { ...offer, id: "north", latitude: 30.6922 }, later);
  await addDeal(db, { ...offer, id: "south", latitude: 29.8250 }, later);
  const first = await alerts(db, zip);
  const second = await alerts(db, precise);
  assert.deepEqual(first.map(item => item.dealId), ["north"]);
  assert.deepEqual(second.map(item => item.dealId), ["south"]);
  assert.equal(second[0].channel, "text");
  assert.ok(first[0].miles > 29 && first[0].miles < 30);
  assert.ok(second[0].miles > 29 && second[0].miles < 30);
});

test("30 miles is inclusive and an outside match cannot round down to qualify", async t => {
  const db = await database(t);
  await addLocation(db, { zip: "12345", address: null, latitude: 0, longitude: 0 });
  const person = await join(db, 1, { zip: "12345" });
  // Longitude subtended by an arc of 30 miles on the mean-radius equator.
  const edge = { ...offer, latitude: 0, longitude: 0.434194749431371 };
  await addDeal(db, edge, later);
  await addDeal(db, { ...edge, id: "outside", longitude: edge.longitude + 0.000001 }, later);
  assert.deepEqual((await alerts(db, person)).map(row => row.miles), [30]);
});

test("preferences govern each new delivery, while retries, later signups and opt-ins never backfill", async t => {
  const db = await database(t);
  const person = await join(db, 1, { textAlerts: true });
  const silent = await join(db, 2, { emailAlerts: false });
  await addDeal(db, offer, start);
  const late = await join(db, 3, {}, later);
  await preferences(db, person, false, true, later);
  await preferences(db, silent, true, false, later);
  await addDeal(db, offer, later);
  assert.deepEqual((await alerts(db, person)).map(a => a.channel), ["email", "text"]);
  assert.deepEqual(await alerts(db, silent), []);
  assert.deepEqual(await alerts(db, late), []);
  await assert.rejects(addDeal(db, { ...offer, title: "Changed" }, later));
  await addDeal(db, { ...offer, id: "second" }, later);
  assert.deepEqual((await alerts(db, person)).map(a => [a.dealId, a.channel]), [
    ["second", "text"], [offer.id, "email"], [offer.id, "text"],
  ]);
  assert.deepEqual((await alerts(db, silent)).map(a => a.channel), ["email"]);
  assert.deepEqual((await alerts(db, late)).map(a => a.dealId), ["second"]);
  assert.equal((await deals(db)).length, 2);
});

test("cancelled, expired and future trials do not receive alerts; premium eligibility stops at the benefit end", async t => {
  const db = await database(t);
  const cancelled = await join(db, 1);
  const expired = await join(db, 2);
  const premium = await join(db, 3);
  const future = await join(db, 4, {}, "2027-02-01T10:00:00.000Z");
  await cancel(db, cancelled, later);
  await donate(db, { person: premium, choiceId: "owls", cents: 2500, reference: "TEST-A" }, later);
  await addDeal(db, offer, "2027-01-27T10:00:00.000Z");
  for (const person of [cancelled, expired, future]) assert.deepEqual(await alerts(db, person), []);
  await addDeal(db, { ...offer, id: "next-year" }, "2027-12-28T10:00:00.000Z");
  await addDeal(db, { ...offer, id: "before-expiry" }, "2027-12-29T09:59:59.999Z");
  await addDeal(db, { ...offer, id: "at-expiry" }, "2027-12-29T10:00:00.000Z");
  assert.deepEqual((await alerts(db, premium)).map(a => a.dealId), ["before-expiry", "next-year", offer.id]);
});

test("invalid coordinates, field values and dates fail before persisting any location, deal or alert", async t => {
  const db = await database(t);
  const user = await join(db, 1);
  for (const point of [{ latitude: 91 }, { longitude: -181 }, { latitude: NaN }, { longitude: Infinity }]) {
    await assert.rejects(addLocation(db, { zip: "12345", address: null, latitude: 0, longitude: 0, ...point }));
    await assert.rejects(addDeal(db, { ...offer, ...point }, later));
  }
  for (const input of [{ id: "" }, { title: " " }, { title: "Bad\u2014data" }, { code: "x".repeat(49) }]) {
    await assert.rejects(addDeal(db, { ...offer, ...input }, later));
  }
  await assert.rejects(addDeal(db, offer, "not a time"));
  assert.equal((await locations(db)).length, 3);
  assert.deepEqual(await deals(db), []);
  assert.deepEqual(await alerts(db, user), []);
});

test("the TEST inbox references the same people, rolls back with a deal, and omits codes and contacts", async t => {
  const db = await database(t);
  const user = await join(db, 1, { address: street, textAlerts: true });
  await db.exec("SAVEPOINT before_deal");
  await addDeal(db, offer, later);
  await db.exec("ROLLBACK TO SAVEPOINT before_deal");
  assert.deepEqual(await deals(db), []);
  assert.deepEqual(await alerts(db, user), []);
  await addDeal(db, offer, later);
  assert.deepEqual(await deals(db), [offer]);
  const inbox = await alerts(db, user);
  assert.equal(inbox.length, 2);
  assert.doesNotMatch(JSON.stringify(inbox), /PREMIUM-ONLY|Sample Street|@example|512555/);
  const { rows } = await db.query(`SELECT p.id FROM public.people p
    JOIN boss_private.trial_test_inbox i ON i.person = p.id WHERE i.deal_id = $1`, [offer.id]);
  assert.deepEqual(rows, [{ id: user }, { id: user }]);
});

test("nearby browsing respects home and premium scope even when both alert channels are off", async t => {
  const db = await database(t);
  const user = await join(db, 1, { emailAlerts: false, textAlerts: false });
  const browse = async (now: string) => nearbyDeals(db, (await member(db, user, now))!);
  await addDeal(db, offer, start);
  await addDeal(db, { ...offer, id: "far", latitude: 32.7767, longitude: -96.7970 }, start);
  assert.deepEqual(await browse(start), [{ ...offer, code: "" }]);
  await donate(db, { person: user, reference: "TEST-B", choiceId: "owls", cents: 2500 }, later);
  assert.deepEqual(await browse(later), [offer]);
  assert.deepEqual(await browse("2027-12-28T10:00:00.000Z"), [offer]);
  assert.deepEqual(await browse("2027-12-29T09:59:59.999Z"), [offer]);
  assert.deepEqual(await browse("2027-12-29T10:00:00.000Z"), []);
  assert.deepEqual(await alerts(db, user), []);
});

test("TEST geocodes, private deal codes and deliveries are inaccessible to browser and service roles", async t => {
  const db = await database(t);
  const { rows } = await db.query(`SELECT relname FROM pg_class
    WHERE relnamespace = 'boss_private'::regnamespace
      AND relname IN ('trial_locations', 'trial_deals', 'trial_test_inbox') AND relrowsecurity
      AND NOT has_table_privilege('anon', oid, 'SELECT, INSERT, UPDATE, DELETE')
      AND NOT has_table_privilege('authenticated', oid, 'SELECT, INSERT, UPDATE, DELETE')
      AND NOT has_table_privilege('service_role', oid, 'SELECT, INSERT, UPDATE, DELETE')`);
  assert.equal(rows.length, 3);
});

test("delivery respects suspension of the underlying BOSS identity and never contacts a provider", async t => {
  const db = await database(t);
  const suspended = await join(db, 1);
  const inactive = await join(db, 2);
  const active = await join(db, 3);
  await db.query("UPDATE public.people SET status = 'suspended' WHERE id = $1", [suspended]);
  await db.query("UPDATE public.user_accounts SET account_status = 'inactive' WHERE person_id = $1", [inactive]);
  const network = t.mock.method(globalThis, "fetch", () => { throw Error("No network in the TEST inbox"); });
  await addDeal(db, offer, later);
  assert.deepEqual(await alerts(db, suspended), []);
  assert.deepEqual(await alerts(db, inactive), []);
  assert.equal((await alerts(db, active)).length, 1);
  assert.equal(network.mock.callCount(), 0);
});
