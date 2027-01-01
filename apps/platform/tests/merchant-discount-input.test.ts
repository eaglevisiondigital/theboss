import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { OfficeData } from "../src/lib/merchant-discounts/contracts";
import { parseDiscountForm } from "../src/lib/merchant-discounts/input";

const request_id = crypto.randomUUID();
const merchant_id = crypto.randomUUID();
const location_id = crypto.randomUUID();
const other = crypto.randomUUID();
const deal_id = crypto.randomUUID();
// One pixel of synthetic artwork.
const pixel = "UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJaQAA3AA/vfwgAA=";
const image = new File([Buffer.from(pixel, "base64")], "test.webp", {type: "image/webp"});
const business = { name: "Test merchant", category: "restaurants", logo: image, market: "Tulsa" };
const address = { address: "1 Example Street", city: "Tulsa", state: "ok", postal_code: "00000-0000",
  phone: "+1 (918) 555-0100", timezone: "America/Chicago", latitude: "36.1", longitude: "-95.989" };
const terms = { description: "Free drinks with entrees", offer_type: "free_item", photo: image,
  instructions: "Show at the counter.", redemption_method: "app" };
const deal = { action: "deal.save", merchant_id, location_ids: location_id, ...terms };
const intake = { action: "intake", ...business, ...address, ...terms, location_name: "First location" };

function form(fields: Record<string, string | File | undefined>) {
  const data = new FormData();
  data.set("request_id", request_id);
  for (const [key, value] of Object.entries(fields)) if (value !== undefined) data.set(key, value);
  return data;
}

const parse = (fields: Record<string, string | File | undefined>) => parseDiscountForm(form(fields));

test("back office requires complete locations and starts with an unlimited year, while intake reserves authorization", async () => {
  const hooks = registerHooks({
    load: (url, context, next) => url.endsWith("/office.module.css")
      ? { format: "commonjs", source: "module.exports = {}", shortCircuit: true }
      : next(url, context),
  });
  try {
    const { Office, Intake } = await import("../src/components/merchant-discounts/office");
    const action = async () => {};
    const merchant = { ...business, id: merchant_id, version: 1, logo: "data:image/webp;base64," + pixel, business_description: "" };
    const data: OfficeData = {
      can_manage: true, can_edit: true, can_create: false, can_redeem: false, can_feature: false,
      merchant, merchants: [merchant], markets: [business.market], categories: [{ key: "restaurants", name: "Restaurants" }],
      locations: [{ ...address, name: "Main", id: location_id, version: 1, market: "Tulsa", can_redeem: false,
        latitude: 36.1, longitude: -95.989, state: "OK" }],
      deals: [], drafts: [], features: [], push_beta: { eligible: true, enabled: false, starts_at: "2027-07-01T00:00:00Z" },
    };
    const office = () => renderToStaticMarkup(createElement(Office, { data, action }));
    const first = office();
    assert.match(first, /name="standing" value="true"/);
    assert.doesNotMatch(first, /name="(daily_limit|total_limit|usage_limit|starts_at|ends_at)"/);
    assert.match(first, new RegExp('name="variant\\.' + location_id + '"'));
    data.locations[0].latitude = null;
    assert.doesNotMatch(office(), /value="deal.save"/);
    data.can_manage = data.can_edit = false;
    assert.doesNotMatch(office(), /name="request_id"/);
    const slot = renderToStaticMarkup(createElement(Intake, { action, markets: data.markets }));
    assert.match(slot, /id="merchant-authorization"/);
    assert.match(slot, /value="intake"/);
    assert.doesNotMatch(slot, /name="authorization"/);
  } finally {
    hooks.deregister();
  }
});

test("intake accepts the complete location, logo, photo, instructions and optional member limits only", async () => {
  const input = form({ ...intake, daily_limit: "1", total_limit: "2", business_description: "Test business" });
  input.set("$ACTION_ID_example", "");
  const saved = await parseDiscountForm(input);
  assert.ok(saved);
  assert.equal(saved.action, "intake");
  assert.equal(saved.state, "OK");
  assert.equal(saved.phone, "9185550100");
  assert.equal(saved.longitude, -95.989);
  assert.equal(saved.latitude, 36.1);
  assert.equal(saved.daily_limit, 1);
  assert.equal(saved.total_limit, 2);
  assert.equal(saved.business_description, "Test business");
  assert.equal(saved.photo, "data:image/webp;base64," + pixel);
  assert.equal(saved.logo, saved.photo);
  assert.equal(saved.instructions, terms.instructions);
  assert.ok(!("$ACTION_ID_example" in saved));
  for (const key of ["authorization", "status", "merchant_id", "variant." + location_id]) {
    assert.equal(await parse({ ...intake, [key]: merchant_id }), null);
  }
});

test("merchant and location edits require matching version fields and can keep their media", async () => {
  assert.ok(await parse({ action: "merchant.save", ...business }));
  const edit = { action: "merchant.save", ...business, merchant_id, logo: new File([], "") };
  assert.equal(await parse(edit), null);
  const saved = await parse({ ...edit, version: "4" });
  assert.ok(saved && saved.version === 4 && !("logo" in saved));
  const branch = { action: "location.save", merchant_id, market: "Tulsa", name: "Main", ...address };
  assert.ok(await parse(branch));
  assert.equal(await parse({ ...branch, version: "1" }), null);
  assert.ok(await parse({ ...branch, location_id, version: "2" }));
  for (const bad of [{ state: "ZZ" }, { postal_code: "0123" }, { latitude: "90.1" }, { longitude: "-181" },
    { latitude: "" }, { phone: "555" }, { phone: "+2 918 555 0100" }]) {
    assert.equal(await parse({ ...branch, ...bad }), null);
  }
});

test("offer shape selects exactly one set of terms, including precise cents and basis points", async () => {
  const percent = { ...deal, offer_type: "percentage_off", percentage: "15.05" };
  const capped = await parse({ ...percent, max_discount: "19.99" });
  assert.ok(capped && capped.discount_bps === 1505 && capped.maximum_minor === 1999);
  assert.equal((await parse(percent))?.maximum_minor, undefined);
  const dollar = { ...deal, offer_type: "fixed_amount_off", amount: "5.01" };
  const fixed = await parse({ ...dollar, minimum: "20" });
  assert.ok(fixed && fixed.amount_minor === 501 && fixed.minimum_minor === 2000);
  assert.equal((await parse({ ...dollar, minimum: "" }))?.minimum_minor, undefined);
  for (const offer_type of ["buy_one", "buy_two", "free_item", "other"]) {
    assert.ok(await parse({ ...deal, offer_type }));
    assert.equal(await parse({ ...deal, offer_type, amount: "5" }), null);
  }
  for (const bad of ["0", "-1", "100.01", "1.001", "1e1", "15%", ""]) {
    assert.equal(await parse({ ...percent, percentage: bad }), null);
  }
  assert.equal(await parse({ ...dollar, minimum: "10000000.01" }), null);
  assert.equal(await parse({ ...dollar, percentage: "1" }), null);
  assert.equal(await parse({ ...deal, redemption_method: "link" }), null);
});

test("standing terms exclude every cap and window, while limited offers keep separate member and overall limits", async () => {
  const annual = { ...deal, standing: "true" };
  assert.equal((await parse(annual))?.standing, true);
  for (const field of ["usage_limit", "daily_limit", "total_limit", "starts_at", "ends_at"]) {
    assert.equal(await parse({ ...annual, [field]: field.endsWith("_at") ? "2027-01-01T00:00" : "100" }), null);
  }
  const special = { ...deal, starts_at: "2027-01-01T10:30", ends_at: "2027-01-02T10:30",
    daily_limit: "1", total_limit: "3" };
  for (const limit of [100, 1000, 10000]) {
    const saved = await parse({ ...special, usage_limit: String(limit) });
    assert.ok(saved && !saved.standing && saved.usage_limit === limit);
    assert.equal(saved.starts_at, "2027-01-01T10:30:00.000Z");
    assert.equal(saved.ends_at, "2027-01-02T10:30:00.000Z");
  }
  for (const bad of [{ daily_limit: "4" }, { total_limit: "0" }, { daily_limit: "1.2" }, { usage_limit: "101" },
    { ends_at: special.starts_at }, { ends_at: "2027-02-29T10:30" }, { starts_at: "2027-01-01T10:30-05:00" }]) {
    assert.equal(await parse({ ...special, ...bad }), null);
  }
});

test("coupon wording belongs only to selected locations, with no external redemption links", async () => {
  const input = form({ ...deal, ["variant." + location_id]: "Test coupon", exclusions: "Test exclusion" });
  input.append("location_ids", other);
  const saved = await parseDiscountForm(input);
  assert.deepEqual(saved?.location_ids, [location_id, other]);
  assert.deepEqual(saved?.variants, { [location_id]: "Test coupon" });
  assert.equal(saved?.exclusions, "Test exclusion");
  input.append("location_ids", other.toUpperCase());
  assert.equal(await parseDiscountForm(input), null);
  assert.equal(await parse({ ...deal, ["variant." + other]: "Test" }), null);
  assert.equal(await parse({ ...deal, instructions: " " }), null);
  for (const field of ["description", "instructions", "exclusions", "variant." + location_id]) {
    for (const value of ["https://example.invalid", "example.invalid", "//example", "<a>", "a".repeat(501)]) {
      assert.equal(await parse({ ...deal, [field]: value }), null);
    }
  }
});

test("media is bounded WebP and replacement can be omitted only for an edit", async () => {
  for (const photo of ["data:image/webp;base64," + pixel, new File([], ""),
    new File(["invalid"], "x.webp", {type: "image/webp"}), new File([image], "x.png", {type: "image/png"}),
    new File([new Uint8Array(185001)], "x.webp", {type: "image/webp"})]) {
    assert.equal(await parse({ ...deal, photo }), null);
  }
  const edit = form({ ...deal, version: "3", deal_id });
  edit.delete("photo");
  assert.ok(await parseDiscountForm(edit));
  edit.append("version", "3");
  assert.equal(await parseDiscountForm(edit), null);
});

test("feature ranks are bounded, removal is explicit and push accepts only a draft", async () => {
  const feature = { action: "feature", merchant_id, deal_id, market: "Tulsa" };
  assert.equal((await parse({ ...feature, rank: "18" }))?.rank, 18);
  assert.equal((await parse({ ...feature, rank: "" }))?.rank, null);
  assert.equal(await parse({ ...feature, rank: "19" }), null);
  assert.equal(await parse(feature), null);
  const draft = { action: "push.save", merchant_id, deal_id, message: "Draft\nmessage" };
  assert.equal((await parse(draft))?.message, "Draft message");
  assert.equal(await parse({ ...draft, action: "push.send" }), null);
  assert.equal(await parse({ ...draft, send: "true" }), null);
});

test("member issue and merchant redemption have distinct, closed forms", async () => {
  const issue = form({ deal_id, location_id, version: "2" });
  assert.deepEqual(await parseDiscountForm(issue, true), { action: "issue", request_id, deal_id, location_id, version: 2 });
  issue.delete("version");
  assert.equal(await parseDiscountForm(issue, true), null);
  issue.set("version", "2");
  issue.set("action", "issue");
  assert.equal(await parseDiscountForm(issue, true), null);
  assert.equal(await parseDiscountForm(issue), null);
  const redeem = { action: "redeem", location_id, token: "0123456789ab" };
  assert.deepEqual(await parse(redeem), { ...redeem, request_id, token: "0123456789AB" });
  for (const bad of [{ token: "INVALID" }, { request_id: "" }, { location_id: "invalid" }, { deal_id }]) {
    assert.equal(await parse({ ...redeem, ...bad }), null);
  }
});
