import "server-only";
import { createClient } from "../supabase/server";
import { safeDirectoryHits, type BrowseRange } from "./discovery";

type DiscoveryQuery = {
  browse_scope: BrowseRange | "nearby" | "favorites";
  anchor_market?: string;
  home_city?: string;
  search_latitude?: number;
  search_longitude?: number;
};
type LocationUpdate = { merchant: string; location: string; latitude: number; longitude: number };
type DiscoveryClient = {
  rpc(name: "boss_discounts_discover", input: DiscoveryQuery): Promise<{ data: unknown; error: unknown }>;
  rpc(name: "boss_discounts_save_location", input: LocationUpdate): Promise<{ error: unknown }>;
};

export async function loadDiscountDirectory(query: DiscoveryQuery) {
  try {
    const client = (await createClient()) as unknown as DiscoveryClient;
    const { data, error } = await client.rpc("boss_discounts_discover", query);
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
