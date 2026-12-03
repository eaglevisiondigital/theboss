import "server-only";
import { createClient } from "../supabase/server";
import { safeDirectoryHits, type BrowseRange } from "./discovery";
import { validMerchantData, type MerchantData } from "../merchants/contracts";
import type { Json } from "../supabase/database.types";

type DiscoveryQuery = {
  browse_scope: BrowseRange | "nearby" | "favorites";
  anchor_market?: string;
  home_city?: string;
  search_latitude?: number;
  search_longitude?: number;
};
type LocationUpdate = { merchant: string; location: string; latitude: number; longitude: number };
type DiscoveryClient = {
  rpc(name: "boss_discounts_member_discover", input: DiscoveryQuery & { p_team?: string }): Promise<{ data: unknown; error: unknown }>;
  rpc(name: "boss_discounts_member_offers", input: { query: Record<string, Json>; p_team?: string }): Promise<{ data: unknown; error: { code?: string } | null }>;
  rpc(name: "boss_discounts_save_location", input: LocationUpdate): Promise<{ error: unknown }>;
};

export async function loadDiscountDirectory(query: DiscoveryQuery, teamId?: string) {
  try {
    const client = (await createClient()) as unknown as DiscoveryClient;
    const { data, error } = await client.rpc("boss_discounts_member_discover", { ...query, p_team: teamId });
    return error ? null : safeDirectoryHits(data);
  } catch {
    return null;
  }
}

export async function saveDiscountLocation(input: LocationUpdate) {
  try {
    const client = (await createClient()) as unknown as DiscoveryClient;
    const { error } = await client.rpc("boss_discounts_save_location", input);
    return !error;
  } catch {
    return false;
  }
}

export async function loadDiscountOffers(query: Record<string, Json>, teamId?: string): Promise<MerchantData> {
  try {
    const client = (await createClient()) as unknown as DiscoveryClient;
    const { data, error } = await client.rpc("boss_discounts_member_offers", { query, p_team: teamId });
    if (error) return { restricted: error.code === "PT403", unavailable: error.code !== "PT403" };
    return validMerchantData(data) ? data : { unavailable: true };
  } catch {
    return { unavailable: true };
  }
}
