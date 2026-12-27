import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime.js";
import { NearbyDiscounts, NearMeCitySearch } from "../src/components/discounts/discovery";
import { DiscountHomeAddressProfile } from "../src/components/discounts/home-address";
import { DiscountsNavigation } from "../src/components/discounts/navigation";
import {
  browseRange, browseRanges, coordinatePair, dealLocationLink, discountsDealsPath, discountsNearMePath,
  discountsPath, discountsSurface, localDiscountQuery, safeDirectoryHits,
} from "../src/lib/discounts/discovery";
import { merchantQuery } from "../src/lib/merchants/input";
import { censusAddressCoordinates, fetchCensusAddressCoordinates, parseDiscountsHomeAddress } from "../src/lib/discounts/home-address";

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

test("home address profile normalizes an address and rejects malformed fields", () => {
  const address = { street: "4 Example Lane", city: "Synthetic City", state: "FL", zip: "00000" };
  assert.deepEqual(parseDiscountsHomeAddress({ ...address, city: "  Synthetic City  ", state: "fl" }), address);
  assert.equal(parseDiscountsHomeAddress({ ...address, zip: "0" }), null);
  assert.equal(parseDiscountsHomeAddress({ ...address, street: [address.street] }), null);
  assert.equal(parseDiscountsHomeAddress({ ...address, city: "Synthetic\nCity" }), null);
  assert.equal(parseDiscountsHomeAddress({ ...address, state: "Florida" }), null);
});

test("home address geocoder accepts a single match with valid longitude and latitude", () => {
  const match = { coordinates: { x: -86, y: 30.5 } };
  const response = (addressMatches: unknown[]) => ({ result: { addressMatches } });
  assert.deepEqual(censusAddressCoordinates(response([match])), { latitude: 30.5, longitude: -86 });
  assert.equal(censusAddressCoordinates(response([])), null);
  assert.equal(censusAddressCoordinates(response([match, match])), null);
  assert.equal(censusAddressCoordinates(response([{ coordinates: { x: -181, y: 10 } }])), null);
  assert.equal(censusAddressCoordinates(response([{ coordinates: { x: "-86", y: 30.5 } }])), null);
});

test("home address geocoder sends only the address fields to the fixed Census endpoint", async () => {
  const address = { street: "4 Example Lane", city: "Synthetic City", state: "FL", zip: "00000", personId: merchant };
  const calls: { url: URL; options: RequestInit | undefined }[] = [];
  const coordinates = await fetchCensusAddressCoordinates(address, async (input, options) => {
    calls.push({ url: new URL(String(input)), options });
    return Response.json({ result: { addressMatches: [{ coordinates: { x: -86, y: 30.5 } }] } });
  });
  assert.deepEqual(coordinates, { latitude: 30.5, longitude: -86 });
  assert.equal(calls.length, 1);
  const [{ url, options }] = calls;
  assert.equal(`${url.origin}${url.pathname}`, "https://geocoding.geo.census.gov/geocoder/locations/address");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    street: address.street, city: address.city, state: address.state, zip: address.zip,
    benchmark: "Public_AR_Current", format: "json",
  });
  assert.equal(options?.cache, "no-store");
  assert.equal(options?.redirect, "error");
  assert.ok(options?.signal instanceof AbortSignal);

  for (const response of [new Response(null, { status: 503 }), new Response("invalid JSON")]) {
    assert.equal(await fetchCensusAddressCoordinates(address, async () => response), null);
  }
  assert.equal(await fetchCensusAddressCoordinates(address, async () => { throw new TypeError("Synthetic failure"); }), null);
});

test("home address profile explains explicit geocoding and allows removal separately", () => {
  const props = {
    address: { street: "4 Example Lane", city: "Synthetic City", state: "FL", zip: "00000" },
    onChange: async () => {},
  };
  const available = renderToStaticMarkup(createElement(DiscountHomeAddressProfile, { ...props, canSave: true }));
  assert.match(available, /When you choose to search from home/);
  assert.match(available, /U\.S\. Census Geocoder/);
  assert.match(available, /4 Example Lane/);
  assert.match(available, /Save home address/);
  assert.match(available, /Remove home address/);
  const incomplete = renderToStaticMarkup(createElement(DiscountHomeAddressProfile, { ...props, canSave: false }));
  assert.doesNotMatch(incomplete, /Save home address|4 Example Lane/);
  assert.match(incomplete, /Remove home address/);
});

test("Near Me manual search accepts only a local market and city", () => {
  assert.deepEqual(localDiscountQuery(market, "  Synthetic City  "), {
    browse_scope: "local", anchor_market: market, home_city: "Synthetic City",
  });
  for (const invalid of ["", "<City>", "Two\nCities", "x".repeat(101), ["City"], undefined]) {
    assert.equal(localDiscountQuery(market, invalid), null);
  }
  for (const invalid of ["nationwide", [market], undefined]) {
    assert.equal(localDiscountQuery(invalid, "Synthetic City"), null);
  }
});

test("DX07 Near Me keeps its heading and exits valid, empty or invalid city searches in scope", () => {
  const heading = renderToStaticMarkup(createElement(NearbyDiscounts, { findNearby: async () => [], manual: true }));
  assert.match(heading, /<h1 id="nearby-heading">Near Me<\/h1>/);
  for (const search of [{ invalid: true }, { invalid: false, city: "Richmond", hits: [] }, { invalid: false, hits: null }]) {
    const html = renderToStaticMarkup(createElement(AppRouterContext.Provider, {
      value: {} as NonNullable<React.ContextType<typeof AppRouterContext>>,
      children: createElement(NearMeCitySearch, {
        markets: [], organizationId: merchant, teamId: location, unavailable: false, ...search,
      }),
    }));
    assert.ok(html.includes(`href="${discountsNearMePath}?org=${merchant}&amp;team=${location}">Back to Near Me</a>`));
  }
});

test("Near Me offers a city fallback on the same page without device coordinates", () => {
  const html = renderToStaticMarkup(createElement(NearMeCitySearch, {
    markets: [{ id: market, market: "Synthetic market", region: "VA", country: "US" }],
    organizationId: merchant,
    marketId: market,
    city: "Synthetic City",
    invalid: false,
    unavailable: false,
  }));
  assert.match(html, /Search by city/);
  assert.match(html, new RegExp(`<form[^>]+action="${discountsNearMePath}"`));
  assert.match(html, /name="org"/);
  assert.match(html, /name="market_id"/);
  assert.match(html, /name="city"[^>]+value="Synthetic City"/);
  assert.doesNotMatch(html, /name="[^"]*(?:latitude|longitude|address|coverage|tier|membership)/i);
});

test("DX06 location deals keep the exact branch, team and organization", () => {
  const teamId = "10000000-0000-4000-8000-000000000004";
  const organizationId = "10000000-0000-4000-8000-000000000005";
  const hit = { merchant_id: merchant, location_id: location, market_id: market };
  const url = new URL(dealLocationLink(hit, teamId, organizationId), "https://boss.invalid");
  assert.equal(url.pathname, discountsDealsPath);
  const params = Object.fromEntries(url.searchParams);
  assert.deepEqual(params, { ...hit, org: organizationId, team: teamId });
  assert.deepEqual(merchantQuery(params, "consumer"), { mode: "consumer", ...hit });
});

test("Near Me city results use the same exact location Deals path and contain no member terms", () => {
  const row = {
    merchant_id: merchant, merchant_name: "Synthetic brand", location_id: location, location_name: "Synthetic storefront",
    address: "1 Synthetic Street", city: "Synthetic City", postal_code: "00000", market_id: market,
    region: "VA", country: "US", favorite: false, distance_km: null,
  };
  const html = renderToStaticMarkup(createElement(AppRouterContext.Provider, {
    value: {} as NonNullable<React.ContextType<typeof AppRouterContext>>,
    children: createElement(NearMeCitySearch, {
      markets: [{ id: market, market: "Synthetic market", region: "VA", country: "US" }],
      city: row.city, marketId: market, hits: [row], invalid: false, unavailable: false,
    }),
  }));
  const href = dealLocationLink(row);
  assert.ok(html.includes(`href="${href.replaceAll("&", "&amp;")}"`));
  assert.doesNotMatch(html, /eligible|redeem|km away/i);
  const params = Object.fromEntries(new URL(href, "https://boss.invalid").searchParams);
  assert.deepEqual(merchantQuery(params, "consumer"), {
    mode: "consumer", merchant_id: merchant, location_id: location, market_id: market,
  });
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
