import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { merchantFeed } from "../src/lib/member/merchant-feed";
import { selectedDeal } from "../src/lib/member/deals";
import type { Db } from "../src/lib/trials/database";

test("a versioned merchant selection must identify exactly one deal, branch and version", () => {
  const pair = randomUUID() + ":" + randomUUID();
  assert.ok(selectedDeal(pair));
  assert.ok(selectedDeal(pair + ":1"));
  for (const value of ["", "0", "-1", "2.1", "1:2", "2147483648", "1e2"]) {
    assert.equal(selectedDeal(pair + ":" + value), false);
  }
});

test("the deal detail reads every eligible page and projects only display fields", async () => {
  const deal = randomUUID();
  const branches = Array.from({ length: 13 }, () => randomUUID());
  const calls: number[] = [];
  let active = true;
  const db: Db = {
    async exec() { throw Error("Expected a read."); },
    async query<T>(sql: string, args?: unknown[]) {
      if (sql.includes("current_person_id()")) return { rows: (active ? [{ premium: true }] : []) as T[] };
      assert.match(sql, /public.boss_merchant_discounts/);
      const command = JSON.parse(String(args?.[0]));
      const offset = calls.length * 12;
      assert.deepEqual(command, { action: "feed", deal_id: deal, offset });
      calls.push(offset);
      const deals = branches.slice(offset, offset + 12).map(id => ({
        id: deal, location_id: id, version: 7, description: "Both shops", variants: { [branches[12]]: "Last shop" },
        remaining_today: null, remaining_total: null, remaining_global: offset === 12 ? 0 : 1,
        instructions: "Private", token: "Private", unrelated: "Private",
      }));
      return { rows: [{ page: { has_more: offset === 0, deals } }] as T[] };
    },
  };
  const offers = await merchantFeed(db, randomUUID(), new Date().toISOString(), deal);
  assert.deepEqual(calls, [0, 12]);
  assert.deepEqual(offers.map(row => row.dealId), branches.map(id => [deal, id, 7].join(":")));
  assert.equal(offers[0].variant, "Both shops");
  assert.equal(offers[0].canRedeem, true);
  assert.equal(offers[12].variant, "Last shop");
  assert.equal(offers[12].canRedeem, false);
  assert.doesNotMatch(JSON.stringify(offers), /Private/);
  active = false;
  assert.deepEqual(await merchantFeed(db, randomUUID(), new Date().toISOString(), deal), []);
  assert.equal(calls.length, 2);
});
