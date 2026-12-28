import { hasControlCharacters, uuid } from "../communications/input";

export const discountsPath = "/app/boss-bucks/discounts";
export const discountsNearMePath = discountsPath + "/near-me";
export const discountsDealsPath = "/app/boss-bucks/deals";
export const browseRanges = [
  ["local", "Local"],
  ["metro", "Metro"],
  ["statewide", "Statewide"],
  ["nationwide", "Nationwide"],
] as const;
export type BrowseRange = (typeof browseRanges)[number][0];

export function discountsSurface(value: unknown) {
  if (value === "favorites" || value === "account") return value;
  return "home";
}

export function browseRange(value: unknown): BrowseRange | undefined {
  return browseRanges.find(([key]) => key === value)?.[0];
}

export function localDiscountQuery(market: unknown, value: unknown) {
  if (!uuid(market) || typeof value !== "string") return null;
  const city = value.trim();
  if (!city || city.length > 100 || /[<>\t\r\n]/.test(city) || hasControlCharacters(city)) return null;
  return { browse_scope: "local", anchor_market: market, home_city: city } as const;
}

export function coordinatePair(latitude: unknown, longitude: unknown) {
  if (typeof latitude !== "number" || typeof longitude !== "number" ||
    !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

export type DirectoryHit = {
  merchant_id: string;
  merchant_name: string;
  location_id: string;
  location_name: string;
  address: string;
  city: string;
  postal_code: string;
  market_id: string;
  region: string;
  country: string;
  favorite: boolean;
  distance_km: number | null;
};

export function safeDirectoryHits(value: unknown): DirectoryHit[] | null {
  if (!Array.isArray(value) || value.length > 30) return null;
  const rows: DirectoryHit[] = [];
  const seen = new Set<string>();
  for (const row of value as unknown[]) {
    if (!row || typeof row !== "object" || Array.isArray(row)) return null;
    const { merchant_id, merchant_name, location_id, location_name, address, city, postal_code,
      market_id, region, country, favorite, distance_km } = row as Record<string, unknown>;
    if (!uuid(merchant_id) || !uuid(location_id) || !uuid(market_id) ||
      typeof merchant_name !== "string" || typeof location_name !== "string" ||
      typeof address !== "string" || typeof city !== "string" || typeof postal_code !== "string" ||
      typeof region !== "string" || typeof country !== "string" ||
      typeof favorite !== "boolean" || (distance_km !== null &&
        (typeof distance_km !== "number" || !Number.isFinite(distance_km) || distance_km < 0)) ||
      seen.has(merchant_id.toLowerCase())) return null;
    seen.add(merchant_id.toLowerCase());
    rows.push({ merchant_id, merchant_name, location_id, location_name, address, city, postal_code,
      market_id, region, country, favorite, distance_km });
  }
  return rows;
}

export function discountsTeam(value: unknown) {
  if (value === undefined || value === "") return undefined;
  return uuid(value) ? value : null;
}

export function discountsScopedHref(href: string, organizationId?: string, teamId?: string) {
  const [pathAndQuery, hash] = href.split("#", 2);
  const [path, query] = pathAndQuery.split("?", 2);
  const params = new URLSearchParams(query);
  if (organizationId) params.set("org", organizationId);
  if (teamId) params.set("team", teamId);
  return path + (params.size ? "?" + params : "") + (hash === undefined ? "" : "#" + hash);
}

export function dealLocationLink(hit: Pick<DirectoryHit, "merchant_id" | "location_id" | "market_id">,
  teamId?: string, organizationId?: string) {
  return discountsScopedHref(discountsDealsPath + "?" + new URLSearchParams({
    merchant_id: hit.merchant_id, location_id: hit.location_id, market_id: hit.market_id,
  }), organizationId, teamId);
}
