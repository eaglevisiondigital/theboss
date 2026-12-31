import { isRecord, uuid } from "../communications/input";
import { methods, offerTypes, type Feed, type IssueState, type OfficeData } from "./contracts";

type Row = Record<string, unknown>;
const text = (v: unknown): v is string => typeof v === "string";
const count = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const positive = (v: unknown) => count(v) && v > 0;
const date = (v: unknown) => text(v) && Number.isFinite(Date.parse(v));
const image = (v: unknown) => text(v) && /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
const rows = (v: unknown, check: (r: Row) => boolean) => Array.isArray(v) && v.every(item => isRecord(item) && check(item));
const list = (v: unknown) => Array.isArray(v) && v.every(text);
const counts = (v: Row) => [v.remaining_global, v.remaining_today, v.remaining_total].every(n => n === null || count(n));
const coords = (v: Row) => typeof v.latitude === "number" && Math.abs(v.latitude) <= 90
  && typeof v.longitude === "number" && Math.abs(v.longitude) <= 180;
const address = (v: Row) => [v.address, v.city, v.postal_code, v.timezone, v.market].every(text);
const rank = (v: unknown) => count(v) && v >= 1 && v <= 18;

function validDeal(v: Row) {
  const ids = v.location_ids;
  return uuid(v.id) && uuid(v.merchant_id) && positive(v.version) && image(v.photo)
    && Array.isArray(ids) && ids.length > 0 && ids.every(uuid)
    && text(v.description) && text(v.exclusions) && text(v.usage_timezone)
    && isRecord(v.variants) && Object.entries(v.variants).every(([id, words]) => ids.includes(id) && text(words))
    && methods.some(method => v.redemption_method === method) && offerTypes.some(type => v.offer_type === type)
    && date(v.starts_at) && date(v.ends_at) && typeof v.standing === "boolean" && count(v.redemptions)
    && [v.daily_limit, v.total_limit, v.discount_bps, v.amount_minor, v.maximum_minor, v.minimum_minor]
      .every(n => n === null || positive(n))
    && (v.offer_type !== "percentage_off" || positive(v.discount_bps))
    && (v.offer_type !== "fixed_amount_off" || positive(v.amount_minor))
    && (v.usage_limit === null || v.usage_limit === 100 || v.usage_limit === 1000 || v.usage_limit === 10000);
}

export function validOffice(data: unknown): data is OfficeData {
  if (!isRecord(data) || !list(data.markets)) return false;
  const profile = data.merchant;
  return ["can_manage", "can_edit", "can_redeem", "can_create", "can_feature"].every(k => typeof data[k] === "boolean")
    && isRecord(data.push_beta) && data.push_beta.enabled === false && typeof data.push_beta.eligible === "boolean"
    && date(data.push_beta.starts_at)
    && (profile === null || (isRecord(profile) && uuid(profile.id) && positive(profile.version)
      && [profile.name, profile.business_description, profile.category, profile.market].every(text)
      && (profile.logo === null || image(profile.logo))))
    && rows(data.categories, c => text(c.key) && text(c.name))
    && rows(data.merchants, m => uuid(m.id) && text(m.name))
    && rows(data.locations, l => uuid(l.id) && text(l.name) && address(l) && positive(l.version)
      && typeof l.can_redeem === "boolean" && (l.state === null || text(l.state)) && (l.phone === null || text(l.phone))
      && ((l.latitude === null && l.longitude === null) || coords(l)))
    && rows(data.features, f => uuid(f.deal_id) && rank(f.rank) && text(f.market))
    && rows(data.drafts, d => uuid(d.deal_id) && text(d.message))
    && rows(data.deals, d => validDeal(d) && text(d.instructions) && isRecord(profile) && d.merchant_id === profile.id);
}

export function validFeed(data: unknown): data is Feed {
  return isRecord(data) && list(data.markets) && typeof data.has_more === "boolean"
    && Array.isArray(data.deals) && data.deals.length <= 12 && rows(data.deals, d =>
      validDeal(d) && counts(d) && image(d.logo) && uuid(d.location_id)
      && Array.isArray(d.location_ids) && d.location_ids.length === 1 && d.location_ids[0] === d.location_id
      && [d.merchant_name, d.business_description, d.location_name, d.state, d.phone].every(text)
      && address(d) && coords(d) && (d.featured_rank === null || rank(d.featured_rank))
      && !["instructions", "token", "seed", "token_digest", "source_id", "person_id"].some(k => k in d));
}

// Only the checkout fields are returned to the member's browser.
export function issueReceipt(data: unknown): IssueState | null {
  if (!isRecord(data) || !uuid(data.redemption_id) || !text(data.token)
    || !/^[0-9A-F]{12}$/.test(data.token) || !date(data.expires_at) || !counts(data)
    || !text(data.instructions)) return null;
  const method = methods.find(m => m === data.redemption_method);
  if (!method) return null;
  return {
    redemption_id: data.redemption_id, token: data.token, redemption_method: method,
    expires_at: String(data.expires_at), instructions: data.instructions,
    remaining_today: data.remaining_today as number | null,
    remaining_total: data.remaining_total as number | null,
    remaining_global: data.remaining_global as number | null,
  };
}

export function failure(code?: string) {
  switch (code) {
    case "PT401": case "PT403": return "restricted";
    case "PT409": case "23505": return "conflict";
    case "PT422": return "invalid";
    case "PT429": return "busy";
    default: return "unavailable";
  }
}

export const notices = {
  restricted: "This account cannot make that change here.",
  conflict: "That record changed or is already in use. Check the latest details and try again.",
  invalid: "Check the fields, locations and offer dates. A standing offer must cover every special.",
  busy: "Please wait before trying again.",
  unavailable: "We could not confirm the change. Check the saved details before trying again.",
  saved: "Saved in TEST.",
  pending: "Test submission saved. Merchant authorization is still pending.",
  draft: "Draft saved. Nothing was sent.",
};

type Submission = {
  id: string; created: string; status: "pending"; business: string;
  location: string; market: string; offer: string;
};

export function submissions(data: unknown): Submission[] | null {
  if (!Array.isArray(data) || data.length > 10) return null;
  const result: Submission[] = [];
  for (const row of data) {
    if (!isRecord(row)) return null;
    const { id, created, status, business, location, market, offer } = row;
    if (!uuid(id) || !text(created) || !date(created) || status !== "pending" ||
        !text(business) || !text(location) || !text(market) || !text(offer)) return null;
    result.push({ id, created, status, business, location, market, offer });
  }
  return result;
}
