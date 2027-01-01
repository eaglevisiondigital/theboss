import { test } from "node:test";
import assert from "node:assert/strict";
import { featuredTiles } from "../src/lib/money-board/featured";
import type { MoneyBoard } from "../src/lib/money-board/contracts";

function windowOfBoard(after = 0): MoneyBoard {
  const id = (n: number) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
  return { version: 2, board_id: id(900), generation_id: id(901), title: "Team",
    goal_minor: 1500000, currency: "USD", start_minor: 500, increment_minor: 500,
    tile_count: 300, reservation_seconds: 600, max_tiles: 50, payment_available: false,
    tiles: Array.from({ length: 50 }, (_, i) => {
      const ordinal = after + i + 1;
      return { id: id(ordinal), ordinal, amount_minor: ordinal * 500,
        state: ordinal === 15 ? "claimed" : "available", display_name: null };
    }), progress: { scope: "money_board", verified_gross_minor: 7500, confirmed_corrections_minor: 0,
      net_raised_minor: 7500, claimed_count: 1, reserved_count: 0, available_count: 299, pending_checkout_minor: 0 } };
}
test("featured USD amounts retain their real IDs, states and prices", async () => {
  const board = windowOfBoard(), reads: number[] = [];
  const tiles = await featuredTiles(board, async n => { reads.push(n); return windowOfBoard(n); });
  assert.deepEqual(reads, [50, 100, 150, 250]);
  assert.deepEqual(tiles?.map(t => t.amount_minor / 100),
    [5,10,15,20,25,30,40,50,75,100,150,200,250,300,500,750,1000,1500]);
  assert.deepEqual(tiles?.[8], board.tiles[14]);
  assert.equal(board.tiles[8].amount_minor, 4500);
});
test("short, later, non-USD or incompatible grids do no extra work", async () => {
  for (const change of [{ currency: "CAD" }, { tile_count: 10 }, { increment_minor: 600 }, windowOfBoard(50)]) {
    assert.equal(await featuredTiles({ ...windowOfBoard(), ...change }, async () => assert.fail()), null);
  }
});
test("missing pages, mixed generations or conflicting tile identity restore ordinary browsing", async () => {
  const board = windowOfBoard();
  for (const change of [{ generation_id: board.board_id }, { board_id: board.generation_id }, { tiles: [] },
    { progress: { ...board.progress, net_raised_minor: 0, verified_gross_minor: 0 } }]) {
    assert.equal(await featuredTiles(board, async n => ({ ...windowOfBoard(n), ...change })), null);
  }
  assert.equal(await featuredTiles(board, async n => {
    const page = windowOfBoard(n);
    page.tiles[49].id = board.tiles[0].id;
    return page;
  }), null);
});
