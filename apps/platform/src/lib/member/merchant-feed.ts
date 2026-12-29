import type { Db } from "../trials/database";
import type { MemberDeal } from "./deals";

// Subset of the merchant line's PlacedDeal contract used by the member UI.
// Never pass through the entire RPC response or accept receipt data here.
type Placement = {
  id: string; location_id: string; version: number; merchant_name: string; business_description: string;
  logo: string | null; photo: string; description: string; exclusions: string; usage_timezone: string;
  location_name: string; address: string; city: string; state: string; postal_code: string;
  phone: string; latitude: number; longitude: number; variants: Record<string, string>;
  offer_type: string; discount_bps: number | null; maximum_minor: number | null;
  amount_minor: number | null; minimum_minor: number | null; starts_at: string; ends_at: string;
  daily_limit: number | null; total_limit: number | null; usage_limit: number | null;
  remaining_today: number | null; remaining_total: number | null; remaining_global: number | null;
};

export async function merchantAvailable(db: Db) {
  const { rows } = await db.query<{ ready: boolean }>(
    "select to_regprocedure('public.boss_merchant_discounts(jsonb)') is not null as ready");
  return rows[0].ready;
}

function placement(row: Placement, premium: boolean): MemberDeal {
  return {
    dealId: [row.id, row.location_id, row.version].join(":"),
    merchant: row.merchant_name, merchantDescription: row.business_description, logo: row.logo ?? "",
    photo: row.photo, description: row.description, title: row.description, exclusions: row.exclusions,
    variant: row.variants[row.location_id] ?? row.description, location: row.location_name,
    address: row.address, city: row.city, state: row.state, zip: row.postal_code, phone: row.phone,
    latitude: row.latitude, longitude: row.longitude, usageTimezone: row.usage_timezone,
    startsAt: row.starts_at, endsAt: row.ends_at, period: "lifetime",
    offerType: row.offer_type, discountBps: row.discount_bps, maximumMinor: row.maximum_minor,
    amountMinor: row.amount_minor, minimumMinor: row.minimum_minor,
    dailyLimit: row.daily_limit, dailyRemaining: row.remaining_today, limit: row.total_limit,
    remaining: row.remaining_total, globalLimit: row.usage_limit, globalRemaining: row.remaining_global,
    canRedeem: premium && [row.remaining_today, row.remaining_total, row.remaining_global]
      .every(count => count === null || count > 0),
  };
}

// Never fall back to the standalone fixtures on an empty or denied feed.
// Fetch all placements for a deal before the device sorts by distance.
export async function merchantFeed(db: Db, person: string, now: string, dealId?: string) {
  const { rows } = await db.query<{ premium: boolean }>(`
    select p.trial_status = 'premium' as premium
    from public.people p where p.id = $1 and p.id = boss_private.current_person_id()
      and ((p.trial_status = 'premium' and p.trial_premium_at <= $2 and $2 < p.trial_premium_end)
        or (p.trial_status = 'trial' and p.trial_start <= $2 and $2 < p.trial_end))`, [person, now]);
  if (!rows.length) return [];
  const offers: MemberDeal[] = [];
  type Page = { page: { deals: Placement[]; has_more: boolean } };
  for (let offset = 0; offset <= 1000000; offset += 12) {
    const { rows: [{ page }] } = await db.query<Page>(
      "select public.boss_merchant_discounts($1::jsonb) as page",
      [JSON.stringify({ action: "feed", deal_id: dealId, offset })]);
    for (const row of page.deals) offers.push(placement(row, rows[0].premium));
    if (!page.has_more) return offers;
    if (page.deals.length !== 12) break;
  }
  throw Error("The merchant feed could not be read in full.");
}
