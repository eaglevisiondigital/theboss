import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/session";
import { discountsNearMePath, discountsTeam, localDiscountQuery } from "@/lib/discounts/discovery";
import { loadDiscountDirectory, loadDiscountOffers } from "@/lib/discounts/discovery-data";
import { discountsGeocoderAvailable, discountsHomeAddress } from "@/lib/discounts/home-address-data";
import { loadEngageTeams } from "@/lib/engage-parity/data";
import { uuid } from "@/lib/communications/input";
import { findMerchantsNearHome, findNearbyMerchants, updateDiscountHomeAddress } from "../discovery-actions";
import { NearbyDiscounts, NearMeCitySearch } from "@/components/discounts/discovery";
import { DiscountsFrame } from "@/components/discounts/frame";
import { DiscountHomeAddressProfile } from "@/components/discounts/home-address";

export const metadata: Metadata = { title: "Boss Bucks Discounts Near Me" };

export default async function NearMePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(discountsNearMePath);
  const { org, team, market_id, city, address } = await searchParams;
  const organizationId = uuid(org) ? org : undefined;
  const teamId = discountsTeam(team);
  if (teamId === null) return <p role="status">Choose a valid team context.</p>;
  const query = localDiscountQuery(market_id, city);
  const [catalog, hits, teams, homeProfile] = await Promise.all([
    loadDiscountOffers({ mode: "consumer" }, teamId),
    query ? loadDiscountDirectory(query, teamId) : Promise.resolve(undefined),
    loadEngageTeams(),
    discountsHomeAddress(),
  ]);
  const mayGeocode = discountsGeocoderAvailable() && Boolean(homeProfile?.canSave);
  const addressNotice = address === "saved" || address === "removed" || address === "invalid" || address === "unavailable"
    ? address : undefined;
  return (
    <DiscountsFrame active="near-me" organizationId={organizationId} teamId={teamId} teams={teams}>
      <NearbyDiscounts key={JSON.stringify([organizationId, teamId])} manual={market_id !== undefined || city !== undefined}
        organizationId={organizationId} findNearby={findNearbyMerchants.bind(null, teamId)} teamId={teamId}
        findFromHome={mayGeocode && homeProfile?.address ? findMerchantsNearHome.bind(null, teamId) : undefined} />
      {homeProfile && (homeProfile.canSave || homeProfile.address) &&
        <DiscountHomeAddressProfile address={homeProfile.address} canSave={mayGeocode} notice={addressNotice}
          onChange={updateDiscountHomeAddress.bind(null, organizationId, teamId)} />}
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
