import "server-only";
import { createClient } from "../supabase/server";
import type { Json } from "../supabase/database.types";
import { bucksRecord, emptyBucks, type BucksData } from "./contracts";
import { parseWalletReports } from "../payments/organization";
export async function loadBucks(query: Record<string, Json>): Promise<BucksData> {
 try {
  const client = await createClient(), { data, error } = await client.rpc("boss_bucks_read", { query });
  if (error || !bucksRecord(data) || data.mode !== query.mode || (data.mode !== "family" && data.mode !== "organization")) return { ...emptyBucks, restricted: error?.code === "PT403", unavailable: error?.code !== "PT403" };
  if (data.mode === "organization" && (typeof query.organization_id !== "string" || !parseWalletReports(data, query.organization_id))) return { ...emptyBucks, unavailable: true };
  return { ...emptyBucks, ...data } as BucksData;
 }
 catch { return { ...emptyBucks, unavailable: true }; }
}
