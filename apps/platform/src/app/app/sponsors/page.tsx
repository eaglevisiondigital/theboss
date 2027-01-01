import { integratedReview } from "@/lib/portal-review";
import { createClient } from "@/lib/supabase/server";
import { SponsorEditor, type SponsorRow } from "@/components/sponsors/editor";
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

  if (integratedReview()) {
    const org = scope.selected.id;
    const { data, error } = await (await createClient()).rpc("boss_review_sponsor",{command:{action:"list",org}});
    if (error || !Array.isArray(data)) notFound();
    const rows = data as {id:string;name:string;sponsors:SponsorRow[]}[];
    return <><h1>Sponsors · {scope.selected.label}</h1>
      {rows.map(c=><section className="admin-section" key={c.id}>
        <h2>{c.name}</h2>
        {c.sponsors.map(r=><SponsorEditor key={r.id+":"+r.revision} org={org} campaign={c.id} row={r}/>)}
        <SponsorEditor org={org} campaign={c.id}/>
        <h3>Recognition preview</h3>
        <ul>{c.sponsors.map(r=><li key={r.id}>{r.name} · {r.tier}</li>)}</ul>
      </section>)}</>;
  }
  // Use the same caller-scoped query as Discounts Home. No placement inputs reach discovery.
  const catalog = await loadDiscountOffers({ mode: "consumer", limit: 4 });
  return <SponsorPreview {...scope} catalog={catalog} />;
}
