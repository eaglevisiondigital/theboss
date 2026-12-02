import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/session";
import { discountsNearMePath, localDiscountQuery } from "@/lib/discounts/discovery";
import { loadDiscountDirectory } from "@/lib/discounts/discovery-data";
import { loadMerchants } from "@/lib/merchants/data";
import { uuid } from "@/lib/communications/input";
import { findNearbyMerchants } from "../discovery-actions";
import { NearbyDiscounts, NearMeCitySearch } from "@/components/discounts/discovery";
import { DiscountsFrame } from "@/components/discounts/frame";

export const metadata: Metadata = { title: "Boss Bucks Discounts Near Me" };

export default async function NearMePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(discountsNearMePath);
  const { org, market_id, city } = await searchParams;
  const organizationId = uuid(org) ? org : undefined;
  const query = localDiscountQuery(market_id, city);
  const [catalog, hits] = await Promise.all([
    loadMerchants({ mode: "consumer" }),
    query ? loadDiscountDirectory(query) : Promise.resolve(undefined),
  ]);
  return (
    <DiscountsFrame active="near-me" organizationId={organizationId}>
      <NearbyDiscounts findNearby={findNearbyMerchants} />
      <NearMeCitySearch
        markets={catalog.markets ?? []}
        organizationId={organizationId}
        marketId={query?.anchor_market}
        city={query?.home_city}
        hits={hits}
        invalid={(market_id !== undefined || city !== undefined) && !query}
        unavailable={Boolean(catalog.restricted || catalog.unavailable)}
      />
    </DiscountsFrame>
  );
}
