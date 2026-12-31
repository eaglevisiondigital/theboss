import assert from "node:assert/strict";
import test from "node:test";
import type { PlacedDeal } from "../src/lib/merchant-discounts/contracts";
import { submissions, issueReceipt, validFeed, validOffice } from "../src/lib/merchant-discounts/responses";

const location = crypto.randomUUID();
const image = "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJaQAA3AA/vfwgAA=";
const offer: PlacedDeal = {
  id: crypto.randomUUID(), merchant_id: crypto.randomUUID(), version: 1, merchant_name: "TEST",
  business_description: "", logo: image, photo: image, location_id: location, location_name: "Branch A",
  location_ids: [location], variants: { [location]: "Branch coupon" }, market: "Tulsa",
  address: "1 Example Street", city: "Tulsa", state: "OK", postal_code: "00000",
  latitude: 36.1, longitude: -95.9, phone: "9185550100", timezone: "America/Chicago",
  offer_type: "free_item", description: "Free drinks with entrees", exclusions: "", redemption_method: "qr",
  daily_limit: 1, total_limit: 3, usage_limit: 100, usage_timezone: "America/Chicago",
  discount_bps: null, amount_minor: null, minimum_minor: null, maximum_minor: null, featured_rank: 18,
  standing: false, starts_at: "2026-12-01T12:00:00Z", ends_at: "2027-01-01T12:00:00Z",
  redemptions: 100, remaining_global: 0, remaining_total: 2, remaining_today: 0,
};

test("member feed permits exhausted cards and rejects mismatched coverage, external images and early assets", () => {
  const feed = (diff: object) => validFeed({ deals: [{ ...offer, ...diff }], markets: ["Tulsa"], has_more: false });
  assert.ok(feed({}));
  for (const diff of [
    { variants: { [crypto.randomUUID()]: "Another branch" } }, { location_id: crypto.randomUUID() },
    { instructions: "Later" }, { token: "0123456789AB" }, { seed: crypto.randomUUID() }, { latitude: -95 },
    { phone: null }, { logo: "https://example.invalid/image" }, { remaining_global: -1 }, { featured_rank: 19 },
  ]) assert.equal(feed(diff), false);
});

test("signed office requires the disabled send flag and scopes deal edits to the selected merchant", () => {
  const data = {
    merchant: { id: offer.merchant_id, version: 1, name: "TEST", category: "retail",
      business_description: "", market: "Tulsa", logo: image },
    markets: ["Tulsa"], can_create: false, can_manage: true, can_edit: true, can_redeem: true, can_feature: false,
    locations: [], deals: [{ ...offer, instructions: "Show this screen." }],
    merchants: [], categories: [], drafts: [], features: [],
    push_beta: { eligible: true, enabled: false, starts_at: "2027-07-01" },
  };
  assert.ok(validOffice(data));
  assert.equal(validOffice({ ...data, merchant: null }), false);
  assert.equal(validOffice({ ...data, push_beta: { ...data.push_beta, enabled: true } }), false);
});

test("checkout only returns display fields and never treats an unknown redemption mode as a code", () => {
  const receipt = {
    redemption_id: crypto.randomUUID(), token: "0123456789AB", instructions: "Show this screen.",
    expires_at: "2027-01-01T00:00:00Z", redemption_method: "qr", remaining_global: 0, remaining_today: 0, remaining_total: null,
  };
  assert.deepEqual(issueReceipt({ ...receipt, seed: crypto.randomUUID(), source_id: crypto.randomUUID() }), receipt);
  assert.equal(issueReceipt({ ...receipt, redemption_method: "redirect" }), null);
  assert.equal(issueReceipt({ ...receipt, token: "https://example.invalid/" }), null);
  assert.equal(issueReceipt({ ...receipt, remaining_total: -1 }), null);
});

test("intake receipts retain only the pending business summary", () => {
  const row = { id: location, business: "Cafe", location: "North", market: "Tulsa",
    created: "2026-12-30T10:00:00Z", offer: "Lunch", status: "pending" };
  assert.deepEqual(submissions([{ ...row, phone: "private", logo: image }]), [row]);
  assert.deepEqual(submissions([]), []);
  for (const bad of [{ id: "" }, { created: "bad" }, { status: "approved" }, { business: null }])
    assert.equal(submissions([{ ...row, ...bad }]), null);
  assert.equal(submissions(Array(11).fill(row)), null);
});
