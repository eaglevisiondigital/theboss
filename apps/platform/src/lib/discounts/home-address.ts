import { hasControlCharacters, isRecord } from "../communications/input";
import { coordinatePair } from "./discovery";

export type DiscountsHomeAddress = { street: string; city: string; state: string; zip: string };

function addressLine(value: unknown, max: number) {
  if (typeof value !== "string" || hasControlCharacters(value) || /[<>\t\r\n]/.test(value)) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= max ? trimmed : null;
}

export function parseDiscountsHomeAddress(value: unknown): DiscountsHomeAddress | null {
  if (!isRecord(value)) return null;
  const street = addressLine(value.street, 160);
  const city = addressLine(value.city, 100);
  const state = addressLine(value.state, 2)?.toUpperCase();
  const zip = addressLine(value.zip, 10);
  if (!street || !city || !state || !/^[A-Z]{2}$/.test(state) || !zip || !/^\d{5}(-\d{4})?$/.test(zip)) return null;
  return { street, city, state, zip };
}

export function censusAddressCoordinates(value: unknown) {
  if (!isRecord(value) || !isRecord(value.result)) return null;
  const matches = value.result.addressMatches;
  if (!Array.isArray(matches) || matches.length !== 1 || !isRecord(matches[0]?.coordinates)) return null;
  const { x, y } = matches[0].coordinates;
  return coordinatePair(y, x);
}

export async function fetchCensusAddressCoordinates(address: DiscountsHomeAddress, fetchAddress: typeof fetch = fetch) {
  const { street, city, state, zip } = address;
  const endpoint = new URL("https://geocoding.geo.census.gov/geocoder/locations/address");
  endpoint.search = new URLSearchParams({ street, city, state, zip, benchmark: "Public_AR_Current", format: "json" }).toString();
  try {
    const response = await fetchAddress(endpoint, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5_000) });
    return response.ok ? censusAddressCoordinates(await response.json()) : null;
  } catch {
    return null;
  }
}
