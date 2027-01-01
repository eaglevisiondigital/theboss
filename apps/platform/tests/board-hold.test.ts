import assert from "node:assert/strict";
import { test } from "node:test";
import { cart, readBoard, type CartAction } from "../src/lib/back-office/board-checkout";
import type { Cart, MoneyBoard } from "../src/lib/money-board/contracts";
import type { Db } from "../src/lib/trials/database";

const path = "a".repeat(48);
const capability = "f".repeat(64);
const tile = "c0000000-0000-4000-8000-000000000001";
const board: MoneyBoard = {
  version: 2, board_id: "b0000000-0000-4000-8000-000000000001", generation_id: "b0000000-0000-4000-8000-000000000002",
  title: "Synthetic trip", goal_minor: 500, currency: "USD", start_minor: 500, increment_minor: 100, tile_count: 1,
  reservation_seconds: 600, max_tiles: 50, payment_available: false,
  tiles: [{ id: tile, amount_minor: 500, ordinal: 1, state: "available", display_name: null }],
  progress: { scope: "money_board", available_count: 1, claimed_count: 0, reserved_count: 0, pending_checkout_minor: 0,
    verified_gross_minor: 0, confirmed_corrections_minor: 0, net_raised_minor: 0 },
};
const held: Cart = {
  version: 1, state: "reserved", currency: "USD", subtotal_minor: 500, max_tiles: 50,
  max_total_minor: 1_000_000_000, payment_available: false,
  items: [{ tile_id: tile, ordinal: 1, amount_minor: 500, available: false }],
  session_expires_at: "2035-01-01T00:30:00Z", reservation_expires_at: "2035-01-01T00:08:00Z",
};

function rpc(value: unknown) {
  const calls: string[] = [];
  const args: unknown[][] = [];
  const db: Db = {
    async exec(sql) { calls.push(sql); },
    async query<T>(sql: string, params: unknown[] = []) {
      calls.push(sql);
      args.push(params);
      if (value instanceof Error) throw value;
      return { rows: [{ value } as T] };
    },
  };
  return { db, calls, args };
}

test("board uses the anonymous projection and accepts only an 8 to 10 minute hold", async () => {
  for (const reservation_seconds of [480, 540, 600]) {
    const expected = { ...board, reservation_seconds };
    const { db, calls, args } = rpc({ ...expected, private_note: "internal" });
    assert.deepEqual(await readBoard(db, path), expected);
    assert.deepEqual(calls, ["set local role anon", "select public.boss_money_board_public($1::text) as value", "reset role"]);
    assert.deepEqual(args, [[path]]);
  }
  for (const invalid of [{ reservation_seconds: 479 }, { reservation_seconds: 601 }, { payment_available: true }]) {
    await assert.rejects(readBoard(rpc({ ...board, ...invalid }).db, path));
  }
});

test("selection, hold, anonymous preparation and recovery never pass pricing, a timer or a claim to the RPC", async () => {
  const requests = new Set<string>();
  for (const action of ["open", "add", "remove", "reserve", "prepare", "read", "cancel"] as const) {
    const edit = action === "add" || action === "remove";
    const expected = action === "reserve" ? held : action === "read" || action === "prepare"
      ? { ...held, state: "awaiting_payment" }
      : { ...held, state: action === "cancel" ? "canceled" : "selection", reservation_expires_at: null,
          items: action === "add" ? [{ ...held.items[0], available: true }] : [], subtotal_minor: action === "add" ? 500 : 0 };
    const { db, calls, args } = rpc({ ...expected, capability, private_intent: "private" });
    assert.deepEqual(await cart(db, path, capability, action, edit ? tile : undefined), expected);
    assert.deepEqual(calls, ["set local role anon", "select public.boss_money_board_cart($1::jsonb, $2::text) as value", "reset role"]);
    assert.equal(args[0][1], capability);
    const command = JSON.parse(String(args[0][0]));
    assert.match(command.request_id, /^[a-f0-9-]{36}$/);
    requests.add(command.request_id);
    const input = edit ? { path, tile_id: tile } : action === "prepare"
      ? { path, display_name: "TEST Money Board supporter", anonymous: true } : { path };
    assert.deepEqual(command, { action, input, request_id: command.request_id });
  }
  assert.equal(requests.size, 7);
});

test("invalid paths, capabilities, actions and tile IDs fail before accessing the database", async () => {
  const { db, calls } = rpc(held);
  await assert.rejects(readBoard(db, "wrong"));
  await assert.rejects(cart(db, path, "short", "reserve"));
  await assert.rejects(cart(db, path, capability, "capture" as CartAction));
  await assert.rejects(cart(db, path, capability, "expire" as CartAction));
  await assert.rejects(cart(db, path, capability, "prepare", tile));
  await assert.rejects(cart(db, path, capability, "add", "forged"));
  await assert.rejects(cart(db, path, capability, "remove"));
  assert.deepEqual(calls, []);
});

test("expired holds stay expired, contradictory holds and RPC failures fail closed", async () => {
  const expired = { ...held, state: "expired", items: [{ ...held.items[0], available: true }] };
  assert.deepEqual(await cart(rpc(expired).db, path, capability, "read"), expired);
  for (const bad of [expired, { ...held, subtotal_minor: 1 }, { ...held, reservation_expires_at: null },
    { ...held, items: expired.items }, { ...held, payment_available: true }, { ...held, state: "confirmed" }]) {
    await assert.rejects(cart(rpc(bad).db, path, capability, "reserve"));
  }
  const { db, calls } = rpc(new Error(capability));
  await assert.rejects(cart(db, path, capability, "read"), (error: Error) => !error.message.includes(capability));
  assert.equal(calls.at(-1), "reset role");
});
