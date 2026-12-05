import "server-only";
import { isRecord } from "../communications/input";
import { createClient } from "../supabase/server";
import { censusAddressCoordinates, parseDiscountsHomeAddress, type DiscountsHomeAddress } from "./home-address";

type AddressClient = {
  rpc(name: "boss_discounts_home_address", args: {
    p_action: "read" | "save" | "remove";
    p_address?: DiscountsHomeAddress;
  }): Promise<{ data: unknown; error: unknown }>;
};

export async function discountsHomeAddress(action: "read" | "save" | "remove" = "read", address?: DiscountsHomeAddress) {
  try {
    const client = await createClient() as unknown as AddressClient;
    const { data, error } = await client.rpc("boss_discounts_home_address", { p_action: action, p_address: address });
    if (error || !isRecord(data) || typeof data.can_save !== "boolean") return null;
    const saved = parseDiscountsHomeAddress(data.address);
    if (data.address !== null && !saved) return null;
    return { canSave: data.can_save, address: saved };
  } catch {
    return null;
  }
}

export function discountsGeocoderAvailable() {
  return process.env.BOSS_DISCOUNTS_GEOCODER === "us-census";
}

export async function geocodeDiscountsHomeAddress(address: DiscountsHomeAddress) {
  if (!discountsGeocoderAvailable()) return null;
  const endpoint = new URL("https://geocoding.geo.census.gov/geocoder/locations/address");
  endpoint.search = new URLSearchParams({ ...address, benchmark: "Public_AR_Current", format: "json" }).toString();
  try {
    const response = await fetch(endpoint, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5_000) });
    return response.ok ? censusAddressCoordinates(await response.json()) : null;
  } catch {
    return null;
  }
}
