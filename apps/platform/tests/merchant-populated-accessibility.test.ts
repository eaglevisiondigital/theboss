import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { MerchantPortal, RedemptionConsole } from "../src/components/merchants/portal";
import { MerchantSales } from "../src/components/merchants/sales";

const merchantId = "80000000-0000-4000-8000-000000000001";
const locationId = "80000000-0000-4000-8000-000000000002";
const router: AppRouterInstance = { bfcacheId: "merchant-accessibility", back() {}, forward() {}, push() {}, replace() {}, refresh() {}, prefetch() {} };
const render = (node: ReturnType<typeof createElement>) =>
  renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, node));

test("populated Merchant controls expose descriptive location, proof and status labels", () => {
  const html = render(createElement(MerchantPortal, {
    merchantId, locationId,
    data: {
      merchant: { id: merchantId, name: "Synthetic bakery", status: "active", claim_state: "claimed" },
      locations: [{ id: locationId, name: "Main Street", address: "1 Example St", city: "Sample", postal_code: "00000", timezone: "America/Chicago", status: "active" }],
      can_redeem: true,
    },
  }));
  assert.match(html, /aria-label="Open exact location at Main Street"/);
  assert.match(html, /One-time BOSS eligibility proof<input[^>]*aria-describedby="([^"]+)"/);
  assert.match(html, /role="status" aria-atomic="true"/);
  assert.doesNotMatch(html, /Confirm redemption once|Cancel confirmation/);
  const proofOnly = render(createElement(RedemptionConsole, { merchantId, locationId, act: async () => null, busy: true }));
  assert.match(proofOnly, /readOnly|readonly/);
  assert.match(proofOnly, /disabled=""[^>]*>Verify current eligibility/);
});

test("populated Merchant Sales lead card is named by its visible heading", () => {
  const html = render(createElement(MerchantSales, { data: {
    leads: [{ id: merchantId, name: "Synthetic lead", market_id: locationId, state: "new", source: "Local synthetic",
      rep_id: merchantId, manager_id: null, merchant_id: null, version: 1, activities: [] }],
  } }));
  assert.match(html, /<article[^>]*aria-labelledby="([^"]+)"[^>]*><h3 id="\1">Synthetic lead<\/h3>/);
  assert.match(html, /Activity note/);
  assert.match(html, /Pipeline state/);
});
