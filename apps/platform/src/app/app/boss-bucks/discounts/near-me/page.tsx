import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/session";
import { discountsNearMePath, discountsTeam, localDiscountQuery } from "@/lib/discounts/discovery";
import { loadDiscountDirectory, loadDiscountOffers } from "@/lib/discounts/discovery-data";
import { loadEngageTeams } from "@/lib/engage-parity/data";
import { uuid } from "@/lib/communications/input";
import { findNearbyMerchants } from "../discovery-actions";
import { NearbyDiscounts, NearMeCitySearch } from "@/components/discounts/discovery";
import { DiscountsFrame } from "@/components/discounts/frame";

export const metadata: Metadata = { title: "Boss Bucks Discounts Near Me" };

export default async function NearMePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(discountsNearMePath);
  const { org, team, market_id, city } = await searchParams;
  const organizationId = uuid(org) ? org : undefined;
  const teamId = discountsTeam(team);
  if (teamId === null) return <p role="status">Choose a valid team context.</p>;
  const query = localDiscountQuery(market_id, city);
  const [catalog, hits, teams] = await Promise.all([
    loadDiscountOffers({ mode: "consumer" }, teamId),
    query ? loadDiscountDirectory(query, teamId) : Promise.resolve(undefined),
    loadEngageTeams(),
  ]);
  return (
    <DiscountsFrame active="near-me" organizationId={organizationId} teamId={teamId} teams={teams}>
      <NearbyDiscounts findNearby={findNearbyMerchants.bind(null, teamId)} teamId={teamId} />
      <NearMeCitySearch
        markets={catalog.markets ?? []}
        organizationId={organizationId}
        teamId={teamId}
        marketId={query?.anchor_market}
        city={query?.home_city}
        hits={hits}
        invalid={(market_id !== undefined || city !== undefined) && !query}
        unavailable={Boolean(catalog.restricted || catalog.unavailable)}
      />
    </DiscountsFrame>
  );
}
