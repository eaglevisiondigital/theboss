import "server-only";
import { createClient } from "../supabase/server";
import { decodeFamilyMoneyStatus, type FamilyMoneyStatusResult } from "./money-status";

export async function loadFamilyMoneyStatus(householdId?: string): Promise<FamilyMoneyStatusResult> {
  try {
    const client = await createClient();
    const { data, error } = await client.rpc("boss_family_money_status", householdId ? { p_household_id: householdId } : {});
    if (error) return { state: error.code === "PT403" ? "restricted" : "unavailable" };

    const status = decodeFamilyMoneyStatus(data);
    return status ? { state: "ready", data: status } : { state: "unavailable" };
  } catch {
    return { state: "unavailable" };
  }
}
