import assert from "node:assert/strict";
import { test } from "node:test";
import { pending, verifyFixture, type FixtureOutcome } from "../src/lib/back-office/board-checkout";
import type { Db } from "../src/lib/trials/database";

const boardId = "b0000000-0000-4000-8000-000000000001";
const intentId = "b0000000-0000-4000-8000-000000000002";
const groupId = "b0000000-0000-4000-8000-000000000003";
const evidence = "b0000000-0000-4000-8000-000000000004";
const preparation = { intentId, amountCents: 3000, expiresAt: "2035-01-01T00:08:00.000Z" };
const hold = { ...preparation, boardId, groupId, currency: "USD" };
const allowed = [{ allowed: true }];
const lock = [{ id: "cart" }];

// Script just the adapter boundary. The disposable PostgreSQL walk exercises
// the real migrations, locking, success trigger and permanent claim registry.
function replies(...responses: unknown[][]) {
  const calls: { sql: string; params: unknown[] }[] = [];
  const db: Db = {
    async exec() { throw Error("Unexpected command"); },
    async query<T>(sql: string, params: unknown[] = []) {
      calls.push({ sql, params });
      const rows = responses.shift();
      assert.ok(rows, "Unexpected DB operation");
      return { rows: rows as T[] };
    },
  };
  return { db, calls };
}

test("operator queue exposes only the scoped, payable preparation fields", async () => {
  const { db, calls } = replies(allowed, [{ ...hold, private_note: "internal" }]);
  assert.deepEqual(await pending(db, boardId), [preparation]);
  assert.deepEqual(calls[1].params, [boardId, null, "TEST Money Board supporter"]);
  assert.deepEqual(await pending(replies(allowed, []).db, boardId), []);
});

test("no TEST fixture calls on an unrecognized DB, malformed request or unsupported outcome", async () => {
  for (const request of [pending, (db: Db, id: string) => verifyFixture(db, id, intentId, "captured")]) {
    const { db, calls } = replies([{ allowed: false }]);
    await assert.rejects(request(db, boardId), /Disposable TEST/);
    assert.equal(calls.length, 1);
    assert.match(calls[0].sql, /inet_server_addr\(\) is null/);
    assert.match(calls[0].sql, /current_database\(\) = 'postgres'/);
    assert.match(calls[0].sql, /boss_private\.mission_review/);
  }
  const { db, calls } = replies();
  await assert.rejects(verifyFixture(db, "unknown", intentId, "captured"));
  await assert.rejects(verifyFixture(db, boardId, "invented", "captured"));
  await assert.rejects(verifyFixture(db, boardId, intentId, "paid" as FixtureOutcome));
  assert.deepEqual(calls, []);
});

test("unknown, released, expired, replayed and mismatched checkouts cannot reach success ingestion", async () => {
  const unknown = replies(allowed, []);
  await assert.rejects(verifyFixture(unknown.db, boardId, intentId, "captured"), /Unknown/);
  assert.equal(unknown.calls.length, 2);
  for (const result of [[], [hold, hold], [{ ...hold, boardId: groupId }], [{ ...hold, intentId: groupId }],
    [{ ...hold, amountCents: 0 }], [{ ...hold, amountCents: 0.5 }], [{ ...hold, currency: "CAD" }]]) {
    const { db, calls } = replies(allowed, lock, result);
    await assert.rejects(verifyFixture(db, boardId, intentId, "captured"), /ended|Invalid TEST preparation/);
    assert.equal(calls.length, 3);
    assert.ok(calls.every(call => !call.sql.includes("ingest_success")));
  }
});

test("authorization keeps the original hold, decline ends it, neither can claim", async () => {
  for (const outcome of ["authorized", "declined"] as const) {
    const { db, calls } = replies(allowed, lock, [hold], []);
    assert.equal(await verifyFixture(db, boardId, intentId, outcome), outcome);
    assert.equal(calls.length, outcome === "authorized" ? 3 : 4);
    if (outcome === "declined") {
      assert.match(calls[3].sql, /money_board_end_group/);
      assert.deepEqual(calls[3].params, [groupId]);
    }
    assert.ok(calls.every(call => !call.sql.includes("ingest_success")));
  }
});

test("capture locks first, uses authoritative TEST principal and checks all claims against that evidence", async () => {
  const { db, calls } = replies(allowed, lock, [hold], [{ evidence }], [{ id: evidence }]);
  assert.equal(await verifyFixture(db, boardId, intentId, "captured"), "captured");
  assert.match(calls[1].sql, /money_board_cart_fence/);
  assert.deepEqual(calls[1].params, [boardId, intentId]);
  assert.deepEqual(calls[2].params, [boardId, intentId, "TEST Money Board supporter"]);
  assert.match(calls[3].sql, /boss_private\.fundraising_ingest_success/);
  const receipt = [intentId, "boss_money_board_test", "fixture:" + intentId, 3000, "USD"];
  assert.deepEqual(calls[3].params, receipt);
  assert.deepEqual(calls[4].params, [...receipt, evidence, groupId]);
  assert.ok(calls.every(call => !/\b(insert|update|delete|dispatch)\b/i.test(call.sql)));
});

test("missing evidence or incomplete or mismatched claims reject so the enclosing transaction rolls back", async () => {
  await assert.rejects(verifyFixture(replies(allowed, lock, [hold], []).db, boardId, intentId, "captured"), /evidence/);
  for (const claims of [[], [{ id: groupId }], [{ id: evidence }, { id: evidence }]]) {
    const { db } = replies(allowed, lock, [hold], [{ evidence }], claims);
    await assert.rejects(verifyFixture(db, boardId, intentId, "captured"), /claims/);
  }
});
