import type { Metadata } from "next";
import Link from "next/link";
import { TeamFollowingPanel } from "@/components/engage-family/access";
import { requireSession } from "@/lib/auth/session";
import { decodeFollowTeams, followTeamsPath, type FamilyAccessRpc } from "@/lib/engage-family/contracts";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Follow teams" };

export default async function TeamFollowingPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(followTeamsPath);
  const { notice } = await searchParams;
  const client = await createClient() as unknown as FamilyAccessRpc;
  const result = await client.rpc("boss_engage_team_follow", { p_action: "read" });
  return <>
    <Link href="/app/teams">Teams</Link>
    <TeamFollowingPanel previewSurface={process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE} teams={result.error ? null : decodeFollowTeams(result.data)} notice={typeof notice === "string" ? notice : undefined} />
  </>;
}
