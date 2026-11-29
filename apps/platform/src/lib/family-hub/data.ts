import "server-only";
import { emptyBucks } from "../boss-bucks/contracts";
import { loadBucks } from "../boss-bucks/data";
import { createClient } from "../supabase/server";
import { emptyFamilyHub, scopeFamilyWallet, type FamilyHubData, type familyCalendarSelection } from "./input";

export async function loadFamilyHub(
  selection: ReturnType<typeof familyCalendarSelection>,
): Promise<FamilyHubData> {
  try {
    const client = await createClient();
    const { data, error } = await client.rpc("boss_family_hub_read", {
      p_from: selection.from,
      p_to: selection.to,
      ...(selection.householdId ? { p_household_id: selection.householdId } : {}),
    });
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

export async function loadHouseholdWallet(family: FamilyHubData) {
  if (!family.household_id) return emptyBucks;
  // Payment history has no household field. Request it by each authorized wallet ID.
  const scopes = family.wallet_ids.length
    ? await Promise.all(family.wallet_ids.map(wallet_id => loadBucks({ mode: "family", wallet_id })))
    : [await loadBucks({ mode: "family" })];
  return scopeFamilyWallet(scopes, family);
}
