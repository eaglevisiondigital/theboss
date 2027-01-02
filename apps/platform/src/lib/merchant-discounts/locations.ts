import type { Feed, PlacedDeal } from "./contracts";

export type OfferPlace = Pick<PlacedDeal, "location_id" | "location_name" | "address" | "city" | "state"
  | "postal_code" | "latitude" | "longitude">;

// A deal may have 100 branches, while the authorized feed returns 12 at a
// time. Keep media for only the selected branch. Never rank a partial result.
export async function offerLocations(id: string, location: string | undefined,
  load: (offset: number) => Promise<Feed | null>) {
  const places: OfferPlace[] = [];
  const seen = new Set<string>();
  let selected: PlacedDeal | undefined;
  let version: number | undefined;
  let merchant: string | undefined;
  for (let offset = 0; offset < 100; offset += 12) {
    const page = await load(offset);
    if (!page || page.deals.length + offset > 100 || (page.has_more && page.deals.length !== 12)) return null;
    // The previous page promised more. Do not expose stale places or a stale card.
    if (offset > 0 && page.deals.length === 0) return null;
    for (const deal of page.deals) {
      version ??= deal.version;
      merchant ??= deal.merchant_name;
      const { location_id, location_name, address, city, state, postal_code, latitude, longitude } = deal;
      if (deal.id !== id || deal.version !== version || seen.has(location_id)) return null;
      seen.add(location_id);
      places.push({ location_id, location_name, address, city, state, postal_code, latitude, longitude });
      if (location_id === location) selected = deal;
    }
    if (!page.has_more) return { places, merchant, selected };
  }
  return null;
}
