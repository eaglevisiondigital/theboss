import { createElement, useEffect } from "react";
import { hydrateRoot } from "react-dom/client";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { MerchantPortal } from "../src/components/merchants/portal";
import { MerchantSales } from "../src/components/merchants/sales";
import type { MerchantData, Terms } from "../src/lib/merchants/contracts";

export const salesPath = "/app/merchant-sales";
export const portalPath = "/app/merchants";
export const merchantId = "80000000-0000-4000-8000-000000000001";
export const locationId = "80000000-0000-4000-8000-000000000002";
export const leadId = "80000000-0000-4000-8000-000000000003";
export const leadName = "Synthetic bakery prospect";
export const terms: Terms = {
  title: "Synthetic bakery offer",
  description: "Synthetic checkout terms.",
  offer_type: "percentage_off",
  discount_bps: 1250,
  qualification: "none",
  exclusions: "Synthetic exclusions.",
  stacking: "none",
};

const marketId = "80000000-0000-4000-8000-000000000004";
const sales: MerchantData = {
  can_create: true,
  can_assign: true,
  markets: [{ id: marketId, country: "US", region: "IL", market: "Synthetic market" }],
  categories: [{ key: "restaurants", name: "Restaurants" }],
  leads: [
    {
      id: leadId,
      name: leadName,
      market_id: marketId,
      state: "onboarding",
      source: "Synthetic referral",
      rep_id: merchantId,
      manager_id: null,
      merchant_id: null,
      version: 1,
      can_reassign: true,
      activities: [{ id: locationId, kind: "follow_up", note: `Synthetic reference ${"S".repeat(100)} received.`, due_at: null }],
    },
    {
      id: "80000000-0000-4000-8000-000000000005",
      name: "Synthetic converted business",
      market_id: marketId,
      state: "submitted",
      source: "Synthetic referral",
      rep_id: merchantId,
      manager_id: null,
      merchant_id: merchantId,
      version: 2,
      activities: [],
    },
  ],
};

const portal: MerchantData = {
  mode: "portal",
  can_view_staff_recognition: true,
  staff_recognition: {
    page: 1, has_more: false,
    rows: [{ name: "Sam", confirmed: 32 }, { name: "Riley", confirmed: 3 }],
  },
  merchant: { id: merchantId, name: "Synthetic bakery", status: "active", claim_state: "claimed" },
  locations: [{
    id: locationId,
    name: "Synthetic location",
    address: "1 Synthetic Street",
    city: "Synthetic City",
    postal_code: "00000",
    timezone: "America/Chicago",
    status: "active",
  }],
  can_redeem: true,
};

const router: AppRouterInstance = {
  bfcacheId: "merchant-accessibility",
  back() {},
  forward() {},
  push() {},
  replace() {},
  refresh() {},
  prefetch() {},
};

export function MerchantAccessibilityFixture({ salesPage }: { salesPage: boolean }) {
  useEffect(() => { document.documentElement.dataset.fixtureReady = "true"; }, []);
  return createElement(AppRouterContext.Provider, { value: router },
    createElement("main", { className: "container app-main" },
      createElement("h1", null, salesPage ? "Merchant sales workspace" : "Merchant portal"),
      salesPage ? createElement(MerchantSales, { data: sales }) : createElement(MerchantPortal, { data: portal, merchantId, locationId }),
    ),
  );
}

if (typeof document !== "undefined") {
  const root = document.getElementById("merchant-fixture");
  if (root) hydrateRoot(root, createElement(MerchantAccessibilityFixture, { salesPage: location.pathname === salesPath }));
}
