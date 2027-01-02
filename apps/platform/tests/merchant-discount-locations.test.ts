import assert from "node:assert/strict";
import test from "node:test";
import { distance } from "../src/lib/discounts/distance";
import type { Feed, PlacedDeal } from "../src/lib/merchant-discounts/contracts";
import { offerLocations } from "../src/lib/merchant-discounts/locations";

function page(start: number, count: number, has_more = false): Feed {
  const deals = Array.from({ length: count }, (_, n) => ({
    id: "offer", version: 1, location_id: String(start + n), merchant_name: "Store",
    location_name: "Branch " + (start + n), address: "1 Sample St", city: "Austin", state: "TX",
    postal_code: "78701", latitude: 30, longitude: -97 + (start + n) / 100, photo: "fixture",
  }) as PlacedDeal);
  return { has_more, deals, markets: [] };
}

test("the nearest eligible branch can be on page nine of a single offer", async () => {
  const offsets: number[] = [];
  const result = await offerLocations("offer", "99", async offset => {
    offsets.push(offset);
    return page(offset, Math.min(12, 100 - offset), offset + 12 < 100);
  });
  assert.deepEqual(offsets, [0,12,24,36,48,60,72,84,96]);
  assert.equal(result?.places.length, 100);
  const miles = (place: { latitude: number; longitude: number }) =>
    distance({ latitude: 30, longitude: -96.01 }, place);
  assert.equal(result.places.sort((a, b) => miles(a) - miles(b))[0].location_id, "99");
  assert.equal(result.selected?.location_id, "99");
  assert.equal(result.selected?.photo, "fixture");
  assert.ok(result.places.every(p => !("photo" in p)));
});

test("an unavailable branch is never silently replaced with a different one", async () => {
  const result = await offerLocations("offer", "99", async () => page(0, 3));
  assert.equal(result?.places.length, 3);
  assert.equal(result.selected, undefined);
});

test("a missing, inconsistent, or oversized feed must not be described as nearest", async () => {
  const changed = page(12, 1);
  changed.deals[0].version++;
  for (const last of [null, changed, page(12, 1, true), page(0, 2)]) {
    assert.equal(await offerLocations("offer", undefined, async n => n ? last : page(0, 12, true)), null);
  }
  assert.equal(await offerLocations("other", undefined, async () => page(0, 1)), null);
  assert.equal(await offerLocations("offer", undefined, async n => page(n, 12, true)), null);
});

test("an empty first page is a complete result with no selection", async () => {
  const result = await offerLocations("offer", "0", async offset => {
    assert.equal(offset, 0);
    return page(0, 0);
  });
  assert.deepEqual(result?.places, []);
  assert.equal(result.selected, undefined);
});

test("an empty continuation discards the whole list and the previously selected branch", async () => {
  const offsets: number[] = [];
  const result = await offerLocations("offer", "0", async offset => {
    offsets.push(offset);
    return offset ? page(12, 0) : page(0, 12, true);
  });
  assert.deepEqual(offsets, [0, 12]);
  assert.equal(result, null);
});
