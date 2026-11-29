import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TeamWorkspace } from "@/components/engage-parity/team-workspace";
import { TeamWatchLink } from "@/components/engage-video/team-watch-link";
import { requireSession } from "@/lib/auth/session";
import { uuid } from "@/lib/communications/input";
import { loadEngageRoom } from "@/lib/engage-parity/data";
import { engagePushConfig } from "@/lib/engage-parity/push";
import { getOutdoorForecast } from "@/lib/engage-parity/weather";

export const metadata: Metadata = { title: "Team space" };
export const dynamic = "force-dynamic";

export default async function EngageTeamPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  if (!uuid(teamId)) notFound();
  await requireSession("/app/teams/" + teamId + "/engage");
  const response = await loadEngageRoom(teamId);
  if (!response) notFound();
  const now = Date.now();
  const outdoor = response.room.events.filter(event => event.latitude !== null && event.longitude !== null &&
    Date.parse(event.start_at) >= now && Date.parse(event.start_at) <= now + 7 * 86_400_000);
  const uniqueVenues = new Map<string, number>();
  const featured = outdoor.filter(event => {
    const key = event.latitude + "/" + event.longitude;
    if (uniqueVenues.has(key)) return true;
    if (uniqueVenues.size >= 8) return false;
    uniqueVenues.set(key, 1);
    return true;
  });
  const forecasts = Object.fromEntries(await Promise.all(featured.map(async event => [
    event.event_id + "/" + event.start_at,
    await getOutdoorForecast(event.latitude!, event.longitude!, event.start_at),
  ] as const)));
  return <TeamWorkspace {...response} forecasts={forecasts}
    pushPublicKey={engagePushConfig()?.publicKey ?? null} watchLive={<TeamWatchLink teamId={teamId} />} />;
}
