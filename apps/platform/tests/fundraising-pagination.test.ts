import test from "node:test";
import assert from "node:assert/strict";
import { campaignPage, participantCursor } from "../src/lib/fundraising/pages";

test("keeps approval filter across keyset pages", () => {
  const after = crypto.randomUUID();
  assert.deepEqual(campaignPage({status:"draft", after}), {campaign_status:"draft", after});
  assert.equal(campaignPage({after:"invalid"}), null);
  assert.equal(campaignPage({status:["active"]}), null);
});
test("participant cursor requires a single campaign", () => {
  const participants = crypto.randomUUID(), campaign = crypto.randomUUID();
  assert.equal(campaignPage({participants}), null);
  assert.equal(campaignPage({participants,campaign,after:campaign}), null);
  assert.deepEqual(campaignPage({participants,campaign}), {fundraiser_after:participants});
});
test("traverses 5000 fundraiser IDs in bounded pages despite unordered aggregates", () => {
  const ids = Array.from({length:5000},()=>crypto.randomUUID()).sort();
  let cursor: string | null = "";
  const seen = [];
  while (cursor !== null) {
    const page = ids.filter(id=>id>cursor!).slice(0,200).reverse();
    seen.push(...page);
    cursor = participantCursor(page.map(id=>({id})));
  }
  assert.deepEqual(seen.sort(),ids);
});
