import { isSyntheticEngage } from "@/lib/engage-parity/synthetic";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TeamWorkspace } from "@/components/engage-parity/team-workspace";
import { TeamWatchLink } from "@/components/engage-video/team-watch-link";
import { requireSession } from "@/lib/auth/session";
import { uuid } from "@/lib/communications/input";
import { loadEngageRoom } from "@/lib/engage-parity/data";
import { engagePushConfig } from "@/lib/engage-parity/push";
import type { TeamEvent } from "@/lib/engage-parity/contracts";
import { getOutdoorForecasts } from "@/lib/engage-parity/weather";
import { loadTeamGearName } from "@/lib/engage-family/team-gear";
import "@/components/engage-parity/workspace.css";

export const metadata: Metadata = { title: "Team space" };
export const dynamic = "force-dynamic";

export default async function EngageTeamPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  if (!uuid(teamId)) notFound();
  await requireSession("/app/teams/" + teamId + "/engage");
  const [response, teamGearName] = await Promise.all([loadEngageRoom(teamId), loadTeamGearName(teamId)]);
  if (!response) notFound();
  const now = Date.now();
  const outdoor = response.room.events.filter(event => event.latitude !== null && event.longitude !== null &&
    Date.parse(event.start_at) >= now && Date.parse(event.start_at) <= now + 7 * 86_400_000);
  const venues = new Map<string, { latitude: number; longitude: number; events: TeamEvent[] }>();
  for (const event of outdoor) {
    if (event.latitude === null || event.longitude === null) continue;
    const key = event.latitude + "/" + event.longitude;
    const venue = venues.get(key);
    if (venue) venue.events.push(event);
    else if (venues.size < 8) venues.set(key, { latitude: event.latitude, longitude: event.longitude, events: [event] });
  }
  const forecastGroups = await Promise.all(Array.from(venues.values(), async venue => {
    const byStart = await getOutdoorForecasts(venue.latitude, venue.longitude, Array.from(new Set(venue.events.map(event => event.start_at))));
    return venue.events.map(event => [event.event_id + "/" + event.start_at, byStart.get(event.start_at) ?? null] as const);
  }));
  const forecasts = Object.fromEntries(forecastGroups.flat());
  return <TeamWorkspace {...response} forecasts={forecasts} now={now} showMissingWeather={isSyntheticEngage()}
    gearHref={teamGearName ? `/app/teams/${teamId}/engage/gear` : null}
    pushPublicKey={engagePushConfig()?.publicKey ?? null} watchLive={<TeamWatchLink teamId={teamId} />} />;
}
