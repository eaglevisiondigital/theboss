import { createHash } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GearShop } from "@/components/engage-family/gear-shop";
import { TeamGearCatalog } from "@/components/engage-family/team-gear";
import { requireSession } from "@/lib/auth/session";
import { uuid } from "@/lib/communications/input";
import { teamAssortment } from "@/lib/engage-family/gear-orders";
import { loadTeamGearName } from "@/lib/engage-family/team-gear";
import "@/components/engage-parity/workspace.css";

export const metadata: Metadata = { title: "Team gear" };

export default async function TeamGearPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  if (!uuid(teamId)) notFound();
  const teamPath = `/app/teams/${teamId}/engage`;
  const identity = await requireSession(teamPath + "/gear");
  const team = await loadTeamGearName(teamId);
  if (!team) notFound();
  const shop = teamAssortment(teamId, process.env.BOSS_ENGAGE_TEAM_ASSORTMENTS);
  const scope = "boss:gear:" + createHash("sha256").update(identity.subject + "/" + teamId).digest("hex");
  return <>
    <Link href={teamPath}>Team space</Link>
    {shop ? <GearShop key={scope} team={team} shop={shop} scope={scope} /> : <TeamGearCatalog team={team} />}
  </>;
}
