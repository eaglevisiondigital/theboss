import test from "node:test";
import assert from "node:assert/strict";
import { cents, giftPreview } from "../src/lib/fundraising/test-gift";

test("USD gift limits and exact cents", () => {
  for (const value of ["0","-1","1e2","01","1.002","10000.01","NaN"," 3","3."]) assert.equal(cents(value),null);
  assert.deepEqual(["0.01","1.2","12.75","10000"].map(cents),[1,120,1275,1000000]);
});
test("default environment cannot enable test donations", () => {
  delete process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE;
  assert.equal(giftPreview(),false);
});
