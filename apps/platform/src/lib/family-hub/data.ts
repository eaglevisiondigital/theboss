import "server-only";
import { integratedReview } from "../portal-review";
import { emptyBucks } from "../boss-bucks/contracts";
import { loadBucks } from "../boss-bucks/data";
import { createClient } from "../supabase/server";
import { emptyFamilyHub, scopeFamilyWallet, type FamilyHubData, type familyCalendarSelection } from "./input";

async function readHousehold(
  method: "boss_family_schedule_read" | "boss_family_hub_read",
  selection: ReturnType<typeof familyCalendarSelection>,
): Promise<FamilyHubData> {
  try {
    const client = await createClient();
    const { data, error } = await client.rpc(method, {
      p_from: selection.from,
      p_to: selection.to,
      ...(selection.householdId ? { p_household_id: selection.householdId } : {}),
    });
    // The pinned TEST database predates the schedule-only RPC. Only a
    // missing function may use its existing guardian-scoped combined read.
    if (integratedReview() && method === "boss_family_schedule_read" && error?.code === "PGRST202") {
      const combined = await readHousehold("boss_family_hub_read", selection);
      return { ...combined, wallet_ids: [] };
    }
    if (error || !data || typeof data !== "object" || Array.isArray(data)
      || !Array.isArray(data.households) || !Array.isArray(data.occurrences)
      || !Array.isArray(data.wallet_ids)) {
      return { ...emptyFamilyHub, restricted: error?.code === "PT403", unavailable: error?.code !== "PT403" };
    }
    return data as FamilyHubData;
  } catch {
    return { ...emptyFamilyHub, unavailable: true };
  }
}

export function loadFamilySchedule(selection: ReturnType<typeof familyCalendarSelection>) {
  return readHousehold("boss_family_schedule_read", selection);
}

export async function loadHouseholdWallet(selection: ReturnType<typeof familyCalendarSelection>, householdId: string) {
  const family = await readHousehold("boss_family_hub_read", { ...selection, householdId });
  if (family.household_id !== householdId) return { ...emptyBucks, unavailable: true, walletIds: [] as string[] };
  // Payment history has no household field. Request it by each authorized wallet ID.
  const scopes = family.wallet_ids.length
    ? await Promise.all(family.wallet_ids.map(wallet_id => loadBucks({ mode: "family", wallet_id })))
    : [await loadBucks({ mode: "family" })];
  return { ...scopeFamilyWallet(scopes, family), walletIds: family.wallet_ids };
}
