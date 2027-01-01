import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EngageHub } from "@/components/engage-parity/team-chooser";
import { requireSession } from "@/lib/auth/session";
import { loadEngageTeams } from "@/lib/engage-parity/data";

export const metadata: Metadata = { title: "Boss Engage" };
export const dynamic = "force-dynamic";

export default async function EngagePage() {
  if (process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE !== "platform") notFound();
  await requireSession("/app/engage");
  return <EngageHub teams={await loadEngageTeams()} />;
}
