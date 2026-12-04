import { uuidPattern } from "../admin/input";
import { emptyBucks, type BucksData } from "../boss-bucks/contracts";
import { parseSelection } from "../calendar/temporal";

export type FamilyHousehold = { id: string; name: string };
export type FamilyOccurrence = {
  event_id: string;
  occurrence_key: string;
  title: string;
  start_at: string;
  end_at: string;
  timezone: string;
  all_day: boolean;
  status: string;
};
export type FamilyHubData = {
  households: FamilyHousehold[];
  household_id: string | null;
  occurrences: FamilyOccurrence[];
  wallet_ids: string[];
  limited: boolean;
  unavailable?: boolean;
  restricted?: boolean;
};

export const emptyFamilyHub: FamilyHubData = {
  households: [],
  household_id: null,
  occurrences: [],
  wallet_ids: [],
  limited: false,
};

export function parseFamilyHouseholdId(value: string | string[] | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  return typeof value === "string" && uuidPattern.test(value) ? value.toLowerCase() : null;
}

export function familyCalendarSelection(
  params: Record<string, string | string[] | undefined>,
  now = new Date(),
) {
  const selection = parseSelection({ date: params.date, view: "week" }, now);
  const householdId = parseFamilyHouseholdId(params.household);
  return {
    date: selection.date,
    from: selection.query.from,
    to: selection.query.to,
    householdId: householdId ?? undefined,
    invalid: !!selection.invalid || householdId === null,
  };
}

export function scopeFamilyWallet(scopes: BucksData[], family: FamilyHubData): BucksData {
  const walletIds = new Set(family.wallet_ids);
  const first = scopes[0] ?? emptyBucks;
  return {
    ...emptyBucks,
    restricted: scopes.some(scope => scope.restricted),
    unavailable: scopes.some(scope => scope.unavailable),
    wallets: scopes.flatMap(scope => scope.wallets.filter(wallet => walletIds.has(wallet.id))),
    charges: scopes.flatMap(scope => scope.charges.filter(charge => walletIds.has(charge.wallet_id))),
    payments: walletIds.size > 0 ? scopes.flatMap(scope => scope.payments)
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || b.payment_id.localeCompare(a.payment_id))
      .slice(0, 50) : [],
    provision_choices: first.provision_choices.filter(choice => choice.household_id === family.household_id),
    fundraisers: first.fundraisers.filter(fundraiser => fundraiser.household_id === family.household_id),
  };
}
