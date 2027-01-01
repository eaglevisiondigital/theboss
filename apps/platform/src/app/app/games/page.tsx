import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { coachReviewPath } from "@/lib/boss-stats/draft";
import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/session";
import { loadGames } from "@/lib/games/data";
import { gameConsoleKey, parseGameQuery } from "@/lib/games/input";
import { GameConsole } from "@/components/games/console";
export const metadata: Metadata = { title: "Game Center" };
export const dynamic = "force-dynamic";
export default async function GamesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const identity = await requireSession("/app/games"); const params = await searchParams, query = parseGameQuery(params);
  if (!query) return <p className="form-notice" role="status">Review the game filters and date range, then try again.</p>;
  const data = await loadGames(query, params.from === undefined && params.to === undefined);
  const game = query.view !== "family" && data.games.find(item => item.id === query.game_id);
  return <>
    <GameConsole key={gameConsoleKey(query, params)} data={data} query={query} offlineActor={identity.subject} />
    {game && game.sport_key === "basketball" && game.capabilities.view_roster &&
      <Suspense fallback={null}><CoachReviewLink gameId={game.id} /></Suspense>}
  </>;
}

// The console streams independently. Hide this optional link unless Stats
// confirms current coach access to the exact game.
async function CoachReviewLink({ gameId }: { gameId: string }) {
  const href = await coachReviewPath(gameId, async signal => {
    const client = await createClient();
    return client.rpc("boss_stats_video", {
      p_game_id: gameId, p_command: { action: "read" },
    }).abortSignal(signal);
  });
  return href ? <Link href={href} prefetch={false}>Review video in Boss Stats</Link> : null;
}
