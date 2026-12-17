import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TeamGearCatalog } from "@/components/engage-family/team-gear";
import { requireSession } from "@/lib/auth/session";
import { uuid } from "@/lib/communications/input";
import { loadTeamGearName } from "@/lib/engage-family/team-gear";

export const metadata: Metadata = { title: "Team gear" };

export default async function TeamGearPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  if (!uuid(teamId)) notFound();
  const teamPath = `/app/teams/${teamId}/engage`;
  await requireSession(teamPath + "/gear");
  const team = await loadTeamGearName(teamId);
  if (!team) notFound();
  return <>
    <Link href={teamPath}>Team space</Link>
    <TeamGearCatalog team={team} previewSurface={process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE} />
  </>;
}
