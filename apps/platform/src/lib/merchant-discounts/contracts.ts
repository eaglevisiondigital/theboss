export const basePath = "/app/merchants/discounts";
export const offerTypes = ["percentage_off", "fixed_amount_off", "buy_one", "buy_two", "free_item", "other"] as const;
export const methods = ["app", "code", "barcode", "qr"] as const;
export type RedemptionMethod = typeof methods[number];
export type OfferType = typeof offerTypes[number];
export type Confirmation = { error?: string; description?: string; redemption_id?: string };
export type ConfirmAction = (state: Confirmation, form: FormData) => Promise<Confirmation>;
export type Action = (form: FormData) => Promise<void>;
export type Availability = {
  remaining_today?: number | null; remaining_total?: number | null; remaining_global?: number | null;
};
export type IssueState = Availability & { instructions?: string; redemption_id?: string; error?: string; token?: string; expires_at?: string; redemption_method?: RedemptionMethod };
export type IssueAction = (state: IssueState, form: FormData) => Promise<IssueState>;

export type Merchant = {
  id: string; version: number; name: string; category: string; business_description: string; market: string; logo: string | null;
};
export type Location = {
  id: string; version: number; name: string; address: string; city: string; postal_code: string;
  market: string; timezone: string; can_redeem: boolean;
  state: string | null; phone: string | null; latitude: number | null; longitude: number | null;
};
export type Deal = Availability & {
  variants: Record<string, string>; exclusions: string; instructions?: string; usage_timezone: string;
  daily_limit: number | null; total_limit: number | null;
  id: string; version: number; merchant_id: string; location_ids: string[]; offer_type: OfferType;
  description: string; photo: string; discount_bps: number | null; maximum_minor: number | null;
  amount_minor: number | null; minimum_minor: number | null; redemption_method: RedemptionMethod;
  standing: boolean; usage_limit: 100 | 1000 | 10000 | null; starts_at: string; ends_at: string; redemptions: number;
};
export type OfficeData = {
  can_create: boolean; markets: string[]; categories: {key: string; name: string}[];
  merchants: Pick<Merchant, "id" | "name">[]; merchant?: Merchant | null;
  can_manage: boolean; can_edit: boolean; can_redeem: boolean; can_feature: boolean;
  locations: Location[]; deals: Deal[]; drafts: {deal_id: string; message: string}[];
  push_beta: {eligible: boolean; enabled: false; starts_at: string};
  features: {market: string; deal_id: string; rank: number}[];
};
export type PlacedDeal = Deal & {
  business_description: string; state: string; phone: string; latitude: number; longitude: number; timezone: string;
  merchant_name: string; logo: string | null; location_id: string; location_name: string;
  address: string; city: string; market: string; postal_code: string; featured_rank: number | null;
};
export type Feed = {has_more: boolean; markets: string[]; deals: PlacedDeal[]};
