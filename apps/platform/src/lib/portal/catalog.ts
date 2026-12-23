// Local and online samples stay in this BOSS preview. No external feeds or redemptions.
export const categories = ["Local deals", "National discounts", "Cash back", "Travel", "Gift cards"] as const;
export type CatalogOffer = {
  id: string;
  name: string;
  saving: string;
  category: typeof categories[number];
  online: boolean;
  city: string;
};
export type OwnDeal = CatalogOffer & {
  active: boolean;
  version: number;
};

export const nearbyCity = "Manhattan, KS";
const nearby = { category: "Local deals", online: false, city: nearbyCity, active: true, version: 1 } as const;

// Each preview copies these into its editable BOSS inventory. Category describes
// the deal, never who owns it. A BOSS deal can be online, too.
export const ownDealSamples: readonly Readonly<OwnDeal>[] = [
  { ...nearby, id: "cox", name: "Cox Bros. BBQ", saving: "$5 off any purchase" },
  { ...nearby, id: "starbucks", name: "Starbucks", saving: "$1 off any drink" },
  { ...nearby, id: "taco-bell", name: "Taco Bell", saving: "$2 off any combo" },
  { ...nearby, id: "burger-king", name: "Burger King", saving: "$2 off any purchase" },
];

const online = { online: true, city: "" };
export const vendorOffers: readonly Readonly<CatalogOffer>[] = [
  { ...online, id: "practice", category: "National discounts", name: "Practice gear", saving: "15% off team apparel" },
  { ...online, id: "backpack", category: "Cash back", name: "School supplies", saving: "5% back on backpacks" },
  { ...online, id: "away", category: "Travel", name: "Away games", saving: "10% off a weekend stay" },
  { ...online, id: "cinema", category: "Gift cards", name: "Movie night", saving: "$5 off a $50 cinema gift card" },
];

export function visibleVendorOffers(vendors: readonly { category: string; source: string }[]) {
  const hidden = new Set(vendors.filter(vendor => vendor.source === "Hidden").map(vendor => vendor.category));
  return vendorOffers.filter(offer => !hidden.has(offer.category));
}
