import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DiscountsNavigation } from "../src/components/discounts/navigation";
import {
  browseRange, browseRanges, coordinatePair, dealLocationLink, discountsDealsPath, discountsNearMePath,
  discountsPath, discountsSurface, safeDirectoryHits,
} from "../src/lib/discounts/discovery";

const merchant = "10000000-0000-4000-8000-000000000001";
const location = "10000000-0000-4000-8000-000000000002";
const market = "10000000-0000-4000-8000-000000000003";

test("Discounts exposes Home, Deals, Near Me, Favorites and Account with unique destinations", () => {
  const surfaces = [
    ["home", "Home", discountsPath],
    ["deals", "Deals", discountsDealsPath],
    ["near-me", "Near Me", discountsNearMePath],
    ["favorites", "Favorites", discountsPath + "?surface=favorites"],
    ["account", "Account", discountsPath + "?surface=account"],
  ] as const;
  for (const [active, label, href] of surfaces) {
    const html = renderToStaticMarkup(createElement(DiscountsNavigation, { active }));
    assert.equal((html.match(/aria-current="page"/g) ?? []).length, 1);
    const textLinks = html.replace(/<svg[^>]*aria-hidden="true"[^>]*>.*?<\/svg>/g, "");
    assert.ok(textLinks.includes(`aria-current="page" href="${href}">${label}</a>`), html);
    assert.equal((html.match(/<a /g) ?? []).length, 5);
  }
  assert.equal(discountsSurface("forged"), "home");
  assert.equal(discountsSurface("favorites"), "favorites");
  assert.equal(discountsSurface("account"), "account");
});

test("Deal browse filters do not infer a coverage tier", () => {
  assert.deepEqual(browseRanges.map(([, label]) => label), ["Local", "Metro", "Statewide", "Nationwide"]);
  for (const [key] of browseRanges) assert.equal(browseRange(key), key);
  for (const invalid of ["state", "foreign", ["local"], undefined]) assert.equal(browseRange(invalid), undefined);
});

test("Near Me coordinate validation rejects partial, forged and out-of-range locations", () => {
  assert.deepEqual(coordinatePair(40, -80), { latitude: 40, longitude: -80 });
  assert.deepEqual(coordinatePair(-90, 180), { latitude: -90, longitude: 180 });
  for (const invalid of ["40", NaN, Infinity, 90.01]) assert.equal(coordinatePair(invalid, -80), null);
  assert.equal(coordinatePair(0, -181), null);
});

test("merchant projections retain only exact public discovery fields and a bounded result list", () => {
  const row = {
    merchant_id: merchant, merchant_name: "Synthetic", location_id: location, location_name: "Synthetic location",
    address: "1 Synthetic Street", city: "Synthetic City", postal_code: "00000", market_id: market,
    region: "VA", country: "US", favorite: true, distance_km: 1.2,
  };
  assert.deepEqual(safeDirectoryHits([{ ...row, person_id: merchant, latitude: 40, longitude: -80 }]), [row]);
  assert.equal(safeDirectoryHits([row, row]), null);
  assert.equal(safeDirectoryHits(Array(31).fill(row)), null);
  assert.equal(safeDirectoryHits([{ ...row, distance_km: -1 }]), null);
  assert.equal(dealLocationLink(row), discountsDealsPath + `?merchant_id=${merchant}&location_id=${location}&market_id=${market}`);
});
