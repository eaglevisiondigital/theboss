import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { projectStats } from "@/lib/boss-stats/draft";
import { uuid } from "@/lib/coordination/input";
import { createClient } from "@/lib/supabase/server";
import { StatsReview } from "./review";

export const metadata = { title: "Boss Stats | Coach review" };
export const dynamic = "force-dynamic";

export default async function StatsPage({ params, searchParams }: {
  params: Promise<{ gameId: string }>;
  searchParams: Promise<{ clip?: string | string[] }>;
}) {
  const { gameId } = await params;
  const { clip } = await searchParams;
  if (!uuid(gameId) || (clip !== undefined && !uuid(clip))) notFound();
  await requireSession(`/app/stats/${gameId}`);
  const client = await createClient();
  const { data, error } = await client.rpc("boss_stats_video", {
    p_game_id: gameId, p_command: { action: "read", ...(clip ? { clip_id: clip } : {}) },
  });
  if (error?.code === "PT403" || error?.code === "PT422") notFound();
  const draft = !error && projectStats(data, gameId);
  if (!draft || (clip && clip !== draft.clipId)) return <p role="alert">Boss Stats is unavailable. Try again later.</p>;
  return <StatsReview game={gameId} draft={draft} />;
}
