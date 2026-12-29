import { merchantAvailable, merchantFeed } from "./merchant-feed";
import { uuid } from "../communications/input";
import { validMerchantTerms, type Offer, type Terms } from "../merchants/contracts";
import { addDeal } from "../trials/alerts";
import type { Db } from "../trials/database";
import type { Point } from "../trials/types";

export type MemberDeal = {
  dealId: string; merchant: string; location: string; title: string; description: string;
  terms?: Terms; exclusions?: string; photo?: string; usageTimezone?: string; offerType?: string;
  discountBps?: number | null; maximumMinor?: number | null; amountMinor?: number | null;
  minimumMinor?: number | null; remaining: number | null; limit: Offer["usage_limit"]; period: Offer["reset_period"];
  canRedeem: boolean; merchantDescription: string; logo: string;
  address: string; city: string; state: string; zip: string; phone: string;
  latitude: number; longitude: number; startsAt: string; endsAt: string; variant: string;
  dailyLimit: number | null; dailyRemaining: number | null;
  globalRemaining?: number | null; globalLimit?: number | null;
};

export type Redemption = {
  id: string; dealId: string; merchant: string; title: string; redeemedAt: string;
  remaining: number | null; replayed: boolean; expiresAt?: string; limit: number | null; dailyLimit: number | null; dailyRemaining: number | null;
  globalRemaining?: number | null; globalLimit?: number | null;
  mode: "show" | "code" | "barcode" | "qr"; asset: string; instructions: string;
  location: string; variant: string;
};

// Run in the publication transaction. Only approved coordinates are used.
// The existing TEST outbox deduplicates by revision, member and
// channel. No capability or merchant secret enters the trial projection.
export async function publishMemberDealAlerts(db: Db, now: string) {
  const published = await merchantAvailable(db);
  const { rows } = await db.query<Point & { id: string; title: string }>(published ? `
    select p.deal_id || ':' || p.location_id as id, left(d.description,120) as title, p.latitude, p.longitude
    from boss_private.merchant_discount_placements p
    join boss_private.merchant_discount_deals d on d.id=p.deal_id
    where not exists (select 1 from boss_private.trial_deals t
      where t.id = p.deal_id || ':' || p.location_id)
    order by p.deal_id, p.location_id` : `
    select o.revision_id || ':' || o.location_id as id, o.terms->>'title' as title, o.latitude, o.longitude
    from boss_private.member_offers o
    where not exists (select 1 from boss_private.trial_deals t
      where t.id = o.revision_id || ':' || o.location_id)
    order by o.revision_id, o.location_id`);
  for (const row of rows) await addDeal(db, { ...row, code: "Member coupon" }, now);
}

export async function memberDeals(db: Db, person: string, now: string, dealId?: string): Promise<MemberDeal[]> {
  if (!uuid(person)) return [];
  if (await merchantAvailable(db)) return merchantFeed(db, person, now, dealId);
  const result = await db.query<Omit<MemberDeal, "title" | "description">>(`
    select o.revision_id || ':' || o.location_id as "dealId", o.merchant, o.location, o.terms,
      o.merchant_description as "merchantDescription", o.logo_ref as logo, o.variant, o.address, o.city,
      o.region as state, o.postal_code as zip, o.phone, o.latitude, o.longitude,
      to_char(o.starts_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "startsAt",
      to_char(o.ends_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "endsAt",
      o.daily_limit as "dailyLimit", greatest(0, o.daily_limit -
        boss_private.member_daily_uses(p.id,o.family_id,o.usage_timezone)) as "dailyRemaining",
      o.usage_limit as "limit", o.reset_period as period,
      case when o.usage_limit is not null then greatest(0, o.usage_limit -
        boss_private.merchant_usage(p.id,o.family_id,o.usage_window))::int end as remaining,
      (p.trial_status = 'premium'
        and boss_private.merchant_membership_source(p.id,o.location_id) is not null) as "canRedeem"
    from boss_private.member_offers o join public.people p on p.id = $1 and p.id <> o.clerk
    where boss_private.rails_actor_current(p.id)
      and ((p.trial_status = 'premium' and p.trial_premium_at <= $2 and $2 < p.trial_premium_end)
        or (p.trial_status = 'trial' and p.trial_start <= $2 and $2 < p.trial_end))
    order by o.merchant, o.location, o.revision_id`, [person, now]);
  return result.rows.map(row => {
    if (!validMerchantTerms(row.terms)) throw Error("Check the merchant offer terms.");
    return { ...row, title: row.terms.title, description: row.terms.description,
      canRedeem: row.canRedeem && row.remaining !== 0 && row.dailyRemaining !== 0 };
  });
}

// Read a member's own receipt, including after expiry. The confirmation
// number is evidence of past use and confers no further redemption rights.
export async function redemption(db: Db, person: string, requestId: string, now: string): Promise<Redemption | null> {
  if (!uuid(person) || !uuid(requestId)) return null;
  if (await merchantAvailable(db)) {
    const result = await db.query<{ receipt: Redemption | null }>(
      "select boss_private.member_receipt($1,$2,$3) as receipt", [person, requestId, now]);
    return result.rows[0].receipt;
  }
  const { rows } = await db.query<Redemption>(`
    select r.id, r.revision_id || ':' || r.location_id as "dealId", b.merchant, b.remaining,
      b.location, b.variant, b.mode, b.asset, b.instructions, b.total_limit as "limit",
      b.daily_limit as "dailyLimit", b.daily_remaining as "dailyRemaining",
      r.terms_snapshot->>'title' as title, false as replayed,
      to_char(w.recorded_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "redeemedAt"
    from boss_private.member_deal_receipts b
    join public.merchant_redemptions r on r.id = b.redemption_id and r.person_id = b.person
    join boss_private.member_wallet_entries w on w.id = b.entry_id and w.person = b.person
    where b.person = $1 and b.request_id = $2 and w.recorded_at <= $3 and boss_private.rails_actor_current($1)`,
  [person, requestId, now]);
  return rows[0] ?? null;
}

export function selectedDeal(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const [revision, location, version, extra] = value.split(":");
  return uuid(revision) && uuid(location) && extra === undefined &&
    (version === undefined || (/^[1-9][0-9]{0,9}$/.test(version) && Number(version) <= 2147483647));
}

export async function redeemDeal(db: Db, person: string, dealId: string, requestId: string, now: string) {
  if (!uuid(person) || !uuid(requestId) || !selectedDeal(dealId)) {
    throw Error("Check the selected deal.");
  }
  const [revision, location, version] = dealId.split(":");
  if (await merchantAvailable(db)) {
    if (!version) throw Object.assign(Error("Refresh the offer."), { code: "PT409" });
    const result = await db.query<{ receipt: Redemption }>(
      "select boss_private.member_issue($1,$2,$3,$4,$5,$6) as receipt",
      [person, revision, location, Number(version), requestId, now]);
    return result.rows[0].receipt;
  }
  if (version) throw Object.assign(Error("Refresh the offer."), { code: "PT409" });
  const { rows } = await db.query<{ replayed: boolean }>(
    "select boss_private.redeem_member_deal($1,$2,$3,$4,$5) as replayed",
    [person, revision, location, requestId, now]);
  const receipt = await redemption(db, person, requestId, now);
  if (!receipt) throw Error("Unable to read the TEST receipt.");
  return { ...receipt, replayed: rows[0].replayed };
}
