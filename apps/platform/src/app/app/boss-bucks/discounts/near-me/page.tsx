import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/session";
import { discountsNearMePath } from "@/lib/discounts/discovery";
import { uuid } from "@/lib/communications/input";
import { findNearbyMerchants } from "../discovery-actions";
import { NearbyDiscounts } from "@/components/discounts/discovery";
import { DiscountsNavigation } from "@/components/discounts/navigation";

export const metadata: Metadata = { title: "Boss Bucks Discounts Near Me" };

export default async function NearMePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(discountsNearMePath);
  const { org } = await searchParams;
  return (
    <>
      <h1>Boss Bucks Discounts</h1>
      <DiscountsNavigation active="near-me" organizationId={uuid(org) ? org : undefined} />
      <NearbyDiscounts findNearby={findNearbyMerchants} />
    </>
  );
}
