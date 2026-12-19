import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { access, enabled, restore, type StatsRpc } from "@/lib/stats/connected";
import { StatsReview } from "./review";

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ game?: string }> }) {
  if (!enabled()) notFound();
  const { game } = await searchParams;
  const { subject } = await requireSession();
  const grant = await access(await createClient() as unknown as StatsRpc, subject, game ?? "");
  if (!grant) return <section data-stats="denied"><h1>Boss Stats</h1>
    <p>This game is restricted. Ask the owning team for access.</p></section>;
  const state = grant.commands.length ? restore(grant).state() : null;
  return <StatsReview key={grant.game + grant.role} org={grant.org} game={grant.game} role={grant.role} initial={state} />;
}
