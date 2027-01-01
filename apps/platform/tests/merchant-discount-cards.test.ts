import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test, { before } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import QRCode from "qrcode";
import { ScanSymbol } from "../src/components/merchant-discounts/cards/symbols";
import type { Deal } from "../src/lib/merchant-discounts/contracts";

let cards: typeof import("../src/components/merchant-discounts/cards");
let redemption: typeof import("../src/components/merchant-discounts/cards/redemption");
before(async () => {
  // Node's test runner has no CSS module loader. Only stub this stylesheet.
  const hooks = registerHooks({
    load: (url, context, next) => url.endsWith("/cards.module.css")
      ? { format: "commonjs", source: "module.exports = {}", shortCircuit: true }
      : next(url, context),
  });
  try {
    cards = await import("../src/components/merchant-discounts/cards");
    redemption = await import("../src/components/merchant-discounts/cards/redemption");
  } finally {
    hooks.deregister();
  }
});

const location = {
  id: "store", name: "Main Street", address: "1 Example St", city: "Wichita",
  market: "Wichita", state: "KS", postal_code: "00000", timezone: "America/Chicago",
};
const merchant = { name: "Synthetic store", logo: "data:image/webp;base64,TE9HTw==" };
const deal: Deal = {
  id: "01234abc-0000-4000-8000-123456789abc", version: 1, merchant_id: "merchant", location_ids: [location.id], redemption_method: "app",
  offer_type: "percentage_off", description: "Synthetic offer & terms", photo: "data:image/webp;base64,UEhPVE8=",
  discount_bps: 1250, maximum_minor: 2035, amount_minor: null, minimum_minor: null, standing: true,
  daily_limit: null, total_limit: null, usage_timezone: "America/Chicago", variants: {}, exclusions: "",
  starts_at: "2026-12-29T14:00:00Z", ends_at: "2027-12-29T14:00:00Z", usage_limit: null, redemptions: 0,
};

test("merchant previews compose the current photo, logo, local time and terms without issuing a code", () => {
  const preview = render(createElement(cards.DealCard, { deal, merchant, location }));
  assert.ok(preview.includes(merchant.logo) && preview.includes(deal.photo));
  assert.match(preview, /BOSS .*PLUS/);
  assert.match(preview, /Unlimited use/);
  assert.match(preview, /12\.5% off, up to <sup>\$<\/sup>20\.35/);
  assert.match(preview, /Synthetic offer &amp; terms/);
  assert.match(preview, /Main Street · Wichita/);
  assert.match(preview, /8:00 AM CST/);
  assert.doesNotMatch(preview, /<form|<button|name="token"/);
});

test("edits regenerate each offer shape, the cap and the merchant's own words", () => {
  const updated = { ...deal, standing: false, usage_limit: 1000, maximum_minor: null, discount_bps: null } as const;
  const preview = (patch: Partial<Deal>) =>
    render(createElement(cards.DealCard, { deal: { ...updated, ...patch }, merchant, location }));
  const fixed = { offer_type: "fixed_amount_off", amount_minor: 500 } as const;
  assert.match(preview({ ...fixed, minimum_minor: 2000 }), /<sup>\$<\/sup>5 off when you spend <sup>\$<\/sup>20/);
  assert.doesNotMatch(preview(fixed), /when you spend/);
  const branded = preview({ ...fixed, amount_minor: 575, variants: { store: "Save $5.75" }, exclusions: "Items under $8" });
  assert.ok(branded.includes("<sup>$</sup>5.75 off"));
  assert.ok(branded.includes("Save <sup>$</sup>5.75"));
  assert.ok(branded.includes("Items under <sup>$</sup>8"));
  assert.doesNotMatch(branded, /\$\d/);
  assert.match(preview({ offer_type: "buy_one" }), /Buy one, get one free/);
  assert.match(preview({ offer_type: "buy_two" }), /Buy two, get one free/);
  assert.match(preview({ offer_type: "free_item" }), /Free item with purchase/);
  const custom = preview({ offer_type: "other", description: "Own words & terms" });
  assert.match(custom, /Own words &amp; terms/);
  assert.match(custom, /First 1,000 redemptions/);
  assert.doesNotMatch(custom, /Unlimited use|Synthetic offer/);
});

test("only Redeem reveals instructions and assets, tied to the displayed revision and location", () => {
  for (const redemption_method of ["app", "code", "barcode", "qr"] as const) {
    const card = render(createElement(cards.DealCard, {
      deal: { ...deal, version: 7, redemption_method, instructions: "After redemption only" },
      merchant, location, action: async () => ({}),
    }));
    assert.match(card, />Redeem<\/button>/);
    assert.match(card, /counts one TEST use immediately/);
    assert.ok(card.includes(`name="deal_id" value="${deal.id}"`));
    assert.match(card, /name="version" value="7"/);
    assert.match(card, /name="location_id" value="store"/);
    assert.match(card, /name="request_id" value="[a-f0-9-]{36}"/);
    assert.doesNotMatch(card, /<code>|name="token"|aria-label="Code 128 barcode"|TEST01234ABC|After redemption only|QR code/);
  }
});

test("coupon terms use the chosen location and show exclusions and remaining member and deal limits", () => {
  const card = render(createElement(cards.DealCard, {
    deal: {
      ...deal, standing: false, variants: { store: "Main Street variant", other: "Other store variant" },
      exclusions: "Excluded items", daily_limit: 2, total_limit: 10, usage_limit: 100,
      remaining_today: 1, remaining_total: 8, remaining_global: 55,
    },
    merchant, location, action: async () => ({}),
  }));
  for (const text of ["Main Street variant", "Excluded items", "Wichita, KS 00000", "1 of 2 left",
    "8 of 10 left", "55 of 100 left", "America/Chicago"]) assert.ok(card.includes(text), text);
  assert.doesNotMatch(card, /Other store variant|Unlimited use/);
});

test("a depleted daily, total or offer count takes away the Redeem action", () => {
  for (const key of ["remaining_today", "remaining_total", "remaining_global"] as const) {
    const card = render(createElement(cards.DealCard, {
      deal: {
        ...deal, standing: false, daily_limit: 1, total_limit: 3, usage_limit: 100,
        remaining_today: 1, remaining_total: 2, remaining_global: 50, [key]: 0,
      },
      merchant, location, action: async () => ({}),
    }));
    assert.match(card, /no uses left|out of uses/);
    assert.doesNotMatch(card, /<form|<button|name="request_id"/);
  }
});

test("the final use still shows the issued receipt, instructions and only its selected instrument inside BOSS", () => {
  for (const redemption_method of ["app", "code", "barcode", "qr"] as const) {
    const view = render(createElement(redemption.Receipt, {
      receipt: {
        redemption_method, instructions: "Synthetic instructions", expires_at: "2027-01-01T00:05:00Z",
        token: code, remaining_today: 0, remaining_total: 2, remaining_global: 13,
      },
      limits: { daily_limit: 1, total_limit: 3, usage_limit: 100, usage_timezone: "America/Chicago" },
      done: () => {},
    }));
    assert.match(view, /One use recorded/);
    for (const text of [code, "Synthetic instructions", "0 of 1 left", "2 of 3 left", "13 of 100 left",
      "no uses left today", "Confirmation does not count another use"]) assert.ok(view.includes(text), text);
    assert.equal(view.includes("Code 128 barcode"), redemption_method === "barcode");
    assert.equal(view.includes("QR code"), redemption_method === "qr");
    assert.equal(view.includes("Show this screen"), redemption_method === "app");
    assert.equal(view.includes("Give this code"), redemption_method === "code");
    assert.doesNotMatch(view, /href=|<form|Redeem again/);
  }
});

test("merchant sample symbols match the selected scanner and cannot redeem", () => {
  const sampleCode = "TEST01234ABC";
  assert.doesNotMatch(sampleCode, /^[0-9A-F]{12}$/i);
  for (const redemption_method of ["barcode", "qr"] as const) {
    const card = render(createElement(cards.DealCard, {
      deal: { ...deal, redemption_method }, merchant, location,
    }));
    assert.ok(card.includes(render(createElement(ScanSymbol, { code: sampleCode, format: redemption_method }))));
    assert.ok(card.includes(`<code>${sampleCode}</code>`));
    assert.match(card, /This sample cannot be redeemed/);
    assert.doesNotMatch(card, /<form/);
  }
});

test("merchant confirmation accepts manual or scanner input at one location", () => {
  const form = render(createElement(cards.MerchantCheck, { action: async () => ({}), locationId: location.id }));
  assert.match(form, /name="action" value="redeem"/);
  assert.match(form, /name="location_id" value="store"/);
  assert.match(form, /name="request_id" value="[a-f0-9-]{36}"/);
  assert.match(form, /Member code<input[^>]*autoComplete="off"[^>]*name="token"/);
  assert.match(form, /Confirm recorded redemption/);
  assert.match(form, /confirms the use already recorded/);
});

const code = "0123456789AB";
test("Code 128 set B emits the expected start, symbol widths, checksum 25, stop and quiet zones", () => {
  const svg = render(createElement(ScanSymbol, { code, format: "barcode" }));
  const bars = [...svg.matchAll(/M(\d+) 4h(\d+)v48/g)];
  let end = 0;
  const widths = [];
  for (const [, x, span] of bars) {
    widths.push(Number(x) - end, Number(span));
    end = Number(x) + Number(span);
  }
  assert.equal(widths.shift(), 10);
  assert.match(svg, new RegExp(`viewBox="0 0 ${end + 10} 56"`));
  assert.equal(widths.join(""),
    "211214 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 111323 131123 321122 2331112".replaceAll(" ", ""));
});

test("the rendered QR preserves every module and a four-module white border", () => {
  const svg = render(createElement(ScanSymbol, { code, format: "qr" }));
  const { modules } = QRCode.create(code, { errorCorrectionLevel: "M" });
  const size = modules.size + 8;
  assert.ok(svg.includes(`viewBox="0 0 ${size} ${size}"`));
  const dark = new Set([...svg.matchAll(/M(\d+) (\d+)h1v1/g)].map(([, x, y]) => `${x},${y}`));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inside = x >= 4 && y >= 4 && x < size - 4 && y < size - 4;
      assert.equal(dark.has(`${x},${y}`), inside && Boolean(modules.get(y - 4, x - 4)));
    }
  }
  assert.equal(render(createElement(ScanSymbol, { code: "invalid", format: "qr" })), "");
});

test("member directions and call use this branch without publishing a code or placing a call", () => {
  const branch = { ...location, latitude: 0, longitude: -97.74, phone: "3165550123" };
  const card = render(createElement(cards.DealCard, { deal, merchant, location: branch, action: async () => ({}) }));
  assert.match(card, /<summary>Directions<\/summary>/);
  assert.ok(card.includes('href="https://maps.apple.com/?daddr=0%2C-97.74&amp;dirflg=d" rel="noreferrer"'));
  assert.ok(card.includes('href="https://www.google.com/maps/dir/?api=1&amp;destination=0%2C-97.74&amp;travelmode=driving" rel="noreferrer"'));
  assert.match(card, /href="tel:\+13165550123">Call \(316\) 555-0123/);
  assert.doesNotMatch(card, /<code>|name="token"/);
  const preview = render(createElement(cards.DealCard, { deal, merchant, location: branch }));
  assert.doesNotMatch(preview, /maps\.apple|google\.com|tel:/);
});
