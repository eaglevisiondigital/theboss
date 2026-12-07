import { bucksRecord } from "../boss-bucks/contracts";
import type { FamilyHousehold } from "./input";

export const familyMoneyStatusPath = "/app/boss-bucks/status";

export function familyMoneyStatusHref(householdId?: string | null) {
  return householdId ? `${familyMoneyStatusPath}?${new URLSearchParams({ household: householdId })}` : familyMoneyStatusPath;
}

type WalletStatus = {
  id: string;
  currency: string;
  available_minor: string;
  organizations: { id: string; name: string; available_minor: string }[];
};

type DiscountStatus = {
  id: string;
  name: string;
  subject_type: "person" | "household";
  state: string;
  tier: "local" | "state" | "nationwide" | null;
  ends_at: string | null;
};

type FundraisingStatus = {
  id: string;
  campaign: string;
  participant: string;
  currency: string;
  confirmed_minor: string;
};

export type FamilyMoneyStatus = {
  households: FamilyHousehold[];
  household_id: string | null;
  wallets: WalletStatus[];
  discounts: DiscountStatus[];
  fundraising: FundraisingStatus[];
};

export type FamilyMoneyStatusResult =
  | { state: "ready"; data: FamilyMoneyStatus }
  | { state: "restricted" | "unavailable" };

const isText = (value: unknown): value is string => typeof value === "string";
const isCurrency = (value: unknown) => isText(value) && /^[A-Z]{3}$/.test(value);
const isMinor = (value: unknown) => isText(value) && /^-?[0-9]{1,19}$/.test(value);

function records<T>(value: unknown, isRow: (row: Record<string, unknown>) => boolean): value is T[] {
  return Array.isArray(value) && value.every(row => bucksRecord(row) && isRow(row));
}

export function decodeFamilyMoneyStatus(value: unknown): FamilyMoneyStatus | null {
  if (!bucksRecord(value)) return null;
  const { households, household_id, wallets, discounts, fundraising } = value;
  if (!records<FamilyHousehold>(households, row => isText(row.id) && isText(row.name))
    || !(household_id === null || isText(household_id) && households.some(row => row.id === household_id))
    || !records<WalletStatus>(wallets, row => isText(row.id) && isCurrency(row.currency) && isMinor(row.available_minor)
      && records(row.organizations, org => isText(org.id) && isText(org.name) && isMinor(org.available_minor)))
    || !records<DiscountStatus>(discounts, row => isText(row.id) && isText(row.name) && isText(row.state)
      && (row.subject_type === "person" || row.subject_type === "household")
      && (row.tier === null || row.tier === "local" || row.tier === "state" || row.tier === "nationwide")
      && (row.ends_at === null || isText(row.ends_at)))
    || !records<FundraisingStatus>(fundraising, row => isText(row.id) && isText(row.campaign)
      && isText(row.participant) && isCurrency(row.currency) && isMinor(row.confirmed_minor))) return null;

  return { households, household_id, wallets, discounts, fundraising };
}
