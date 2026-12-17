import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SponsorPreview } from "@/components/sponsors/preview";
import { loadAdminView } from "@/lib/admin/data";
import { requireSession } from "@/lib/auth/session";
import { loadDiscountOffers } from "@/lib/discounts/discovery-data";
import { sponsorPreviewPath, sponsorScope } from "@/lib/sponsors/preview";

export const metadata: Metadata = { title: "Sponsors and advertising", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SponsorsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const surface = process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE;
  if (surface !== "platform") notFound();
  await requireSession(sponsorPreviewPath);
  const scope = await sponsorScope(surface, (await searchParams).org, id => loadAdminView("account", id));
  if (!scope) notFound();

  // Use the same caller-scoped query as Discounts Home. No placement inputs reach discovery.
  const catalog = await loadDiscountOffers({ mode: "consumer", limit: 4 });
  return <SponsorPreview {...scope} catalog={catalog} />;
}
