import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { type TestContext } from "node:test";
import { postWallet, wallet } from "../src/lib/member/wallet";
import type { Db } from "../src/lib/trials/database";
import { personId } from "../src/lib/trials/identity";
import { cancel, donate, expireTrials, member, signup } from "../src/lib/trials/lifecycle";
import { testDatabase } from "./trial-fixture";

const first = personId("first");
const second = personId("second");
const start = "2026-01-01T10:00:00.000Z";
const later = "2026-01-02T10:00:00.000Z";
const earn = { kind: "earn", label: "TEST credit", reference: "issuer:01", cents: 2501 } as const;
const spend = { kind: "spend", label: "TEST use", reference: "use:01", cents: 750 } as const;
const empty = { balanceCents: 0, earnedCents: 0, spentCents: 0, varianceCents: 0, entries: [] };
const signupData = {
  campaignId: "austin", firstName: "Test", lastName: "Member", email: "first@example.invalid",
  mobile: "512-555-0101", zip: "78701", address: null, choiceId: "owls", emailAlerts: false, textAlerts: false,
};

async function prepare(t: TestContext, signupAt = start) {
  const db = await testDatabase(t, ["first", "second"]);
  await db.exec(readFileSync("src/lib/member/wallet.sql", "utf8"));
  await signup(db, first, signupData, signupAt);
  return db;
}

async function rejected(db: Db, operation: () => Promise<unknown>, code = "23514") {
  await db.exec("savepoint wallet_check");
  await assert.rejects(operation, { code });
  await db.exec("rollback to savepoint wallet_check; release savepoint wallet_check");
}

test("wallet reconciles the member balance to paired TEST postings with no cash or donation credit", async t => {
  const db = await prepare(t);
  assert.deepEqual(await wallet(db, first, start), empty);
  const credit = await postWallet(db, first, earn, start);
  const use = await postWallet(db, first, spend, later);
  await donate(db, { person: first, choiceId: "owls", cents: 2500, reference: "gift" }, later);
  assert.deepEqual(await wallet(db, first, later), {
    balanceCents: 1751, earnedCents: 2501, spentCents: 750, varianceCents: 0,
    entries: [
      { id: use, kind: "spend", label: spend.label, cents: -750, balanceCents: 1751, recordedAt: later },
      { id: credit, kind: "earn", label: earn.label, cents: 2501, balanceCents: 2501, recordedAt: start },
    ],
  });
  const { rows } = await db.query(`select mode, sum(cents)::int as earned_less_spent,
    sum(clearing_cents)::int as clearing, sum(cents + clearing_cents)::int as variance
    from boss_private.member_wallet_entries group by mode`);
  assert.deepEqual(rows, [{ mode: "TEST", earned_less_spent: 1751, clearing: -1751, variance: 0 }]);
});

test("a retry cannot duplicate value, change an event, cross accounts or overdraw", async t => {
  const db = await prepare(t);
  await signup(db, second, { ...signupData, email: "second@example.invalid", mobile: "512-555-0102" }, start);
  await rejected(db, () => postWallet(db, first, spend, start));
  const credit = await postWallet(db, first, earn, start);
  const whole = { ...spend, cents: earn.cents };
  const debit = await postWallet(db, first, whole, start);
  assert.equal(await postWallet(db, first, earn, later), credit);
  assert.equal(await postWallet(db, first, whole, later), debit);
  await rejected(db, () => postWallet(db, first, { ...spend, reference: "use:02" }, later));
  for (const change of [{ cents: 1 }, { label: "Changed" }, { kind: "spend" as const }]) {
    await rejected(db, () => postWallet(db, first, { ...earn, ...change }, later), "23505");
  }
  await rejected(db, () => postWallet(db, second, earn, later), "23505");
  const account = await wallet(db, first, later);
  assert.deepEqual(account?.entries.map(e => e.id), [debit, credit]);
  assert.equal(account?.balanceCents, 0);
  assert.deepEqual(await wallet(db, second, later), empty);
});

test("the active login, person and trial or premium term control each posting", async t => {
  const db = await prepare(t);
  assert.equal(await wallet(db, second, start), null);
  await rejected(db, () => postWallet(db, second, earn, start));
  await rejected(db, () => postWallet(db, first, earn, "2025-12-31T23:59:59Z"));
  await rejected(db, () => postWallet(db, first, earn, "2026-01-31T10:00:00Z"));
  await postWallet(db, first, earn, start);
  await cancel(db, first, later);
  await rejected(db, () => postWallet(db, first, spend, later));
  assert.equal((await wallet(db, first, later))?.balanceCents, earn.cents);
  await donate(db, { person: first, choiceId: "owls", cents: 2500, reference: "gift" }, later);
  await rejected(db, () => postWallet(db, first, spend, start));
  await rejected(db, () => postWallet(db, first, spend, "2027-01-02T10:00:00Z"));
  await postWallet(db, first, spend, later);
  await db.query("update public.user_accounts set account_status='inactive' where person_id=$1", [first]);
  assert.equal(await wallet(db, first, later), null);
  await rejected(db, () => postWallet(db, first, spend, later));
  await db.query("update public.user_accounts set account_status='active' where person_id=$1", [first]);
  await db.query("update public.people set status='suspended' where id=$1", [first]);
  assert.equal(await wallet(db, first, later), null);
  await rejected(db, () => postWallet(db, first, earn, later));
});

test("premium posting follows the first qualifying gift even after the signup anniversary", async t => {
  const db = await prepare(t);
  const gift = { person: first, choiceId: "owls", cents: 2500, reference: "first-gift" };
  const activation = "2026-07-12T02:03:04.123Z";
  const end = "2027-07-12T02:03:04.123Z";
  await expireTrials(db, "2026-02-01T10:00:00Z");
  await donate(db, { ...gift, cents: 2499, reference: "small" }, "2026-03-01T10:00:00Z");
  await rejected(db, () => postWallet(db, first, earn, activation));
  await donate(db, gift, activation);
  await postWallet(db, first, earn, activation);
  await donate(db, { ...gift, reference: "another" }, "2026-08-01T10:00:00Z");
  await donate(db, gift, "2026-09-01T10:00:00Z");
  await expireTrials(db, "2027-01-01T10:00:00Z");
  const before = "2027-07-12T02:03:04.122Z";
  const record = await member(db, first, before);
  assert.deepEqual([record?.premiumAt, record?.benefitEnd, record?.status], [activation, end, "premium"]);
  await postWallet(db, first, spend, before);
  await rejected(db, () => postWallet(db, first, { ...spend, reference: "late" }, end));
  assert.equal((await member(db, first, end))?.status, "expired");
  const account = await wallet(db, first, end);
  assert.deepEqual([account?.balanceCents, account?.varianceCents, account?.entries.length], [1751, 0, 2]);
});

test("a February 29 premium gift permits posting up to its February 28 UTC anniversary", async t => {
  const db = await prepare(t, "2024-02-01T00:00:00Z");
  await db.exec("set local time zone 'America/Los_Angeles'");
  await donate(db, { person: first, choiceId: "owls", cents: 2500, reference: "leap-gift" },
    "2024-02-29T00:15:59.012Z");
  const before = "2025-02-28T00:15:59.011Z";
  const end = "2025-02-28T00:15:59.012Z";
  assert.equal((await member(db, first, before))?.benefitEnd, end);
  await postWallet(db, first, earn, before);
  await rejected(db, () => postWallet(db, first, spend, end));
  await rejected(db, () => postWallet(db, first, spend, "2025-03-01T00:00:00Z"));
  assert.equal((await wallet(db, first, end))?.balanceCents, earn.cents);
});

test("wallet entries use exact positive integer amounts and a trusted event type", async t => {
  const db = await prepare(t);
  for (const change of [{ cents: -1 }, { cents: 0 }, { cents: 1.2 }, { cents: Number.MAX_SAFE_INTEGER + 1 },
    { label: " " }, { label: "a\nb" }, { reference: "" }, { kind: "redemption" }, { kind: "cash" }]) {
    await assert.rejects(postWallet(db, first, { ...earn, ...change } as typeof earn, start), /TEST wallet/);
  }
  await assert.rejects(postWallet(db, first, earn, "2026-02-30T00:00:00Z"), /UTC/);
  for (const [kind, cents] of [["spend", -1], ["earn", 0], ["redemption", 0], ["cash", 100]]) {
    await rejected(db, () => db.query(
      "select boss_private.post_member_wallet($1, $2, 'invalid', 'TEST event', $3, $4)",
      [first, kind, cents, start]));
  }
  await postWallet(db, first, { ...earn, cents: Number.MAX_SAFE_INTEGER }, start);
  await postWallet(db, first, spend, later);
  await rejected(db, () => postWallet(db, first, { ...earn, cents: 1, reference: "overflow" }, later));
  assert.equal((await wallet(db, first, later))?.balanceCents, Number.MAX_SAFE_INTEGER - spend.cents);
});

test("lifetime totals reconcile even when the activity list is bounded", async t => {
  const db = await prepare(t);
  await postWallet(db, first, earn, start);
  await db.query(`select boss_private.post_member_wallet($1, 'spend', 'use-' || n, 'TEST use', 1, $2)
    from generate_series(1, 51) n`, [first, later]);
  const account = await wallet(db, first, later);
  assert.ok(account);
  assert.deepEqual([account.entries.length, account.balanceCents, account.earnedCents,
    account.spentCents, account.varianceCents], [50, 2450, 2501, 51, 0]);
  assert.equal(account.older, account.entries[49].id);
  await postWallet(db, first, { ...earn, reference: "issuer:02" }, later);
  const older = await wallet(db, first, later, account.older);
  assert.ok(older);
  assert.deepEqual(older.entries.map(row => row.cents), [-1, 2501]);
  assert.deepEqual([older.older, older.balanceCents, older.varianceCents], [undefined, 4951, 0]);
  assert.equal(await wallet(db, first, later, second), null);
});

test("immutable TEST history stays private and rollback discards the entire posting", async t => {
  const db = await prepare(t);
  await db.exec("savepoint draft");
  await postWallet(db, first, earn, start);
  await db.exec("rollback to savepoint draft");
  assert.deepEqual(await wallet(db, first, start), empty);
  await postWallet(db, first, earn, start);
  const table = "boss_private.member_wallet_entries";
  for (const query of [`update ${table} set cents=0`, `delete from ${table}`, `truncate ${table} cascade`]) {
    await rejected(db, () => db.exec(query));
  }
  assert.deepEqual((await db.query(`select role_name from unnest(array['anon','authenticated','service_role']) role_name
    where has_table_privilege(role_name, '${table}', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
       or has_function_privilege(role_name,
         'boss_private.post_member_wallet(uuid,text,text,text,bigint,timestamptz)', 'EXECUTE')
       or not (select relrowsecurity from pg_class where oid='${table}'::regclass)`)).rows, []);
  assert.equal((await wallet(db, first, later))?.entries.length, 1);
});
