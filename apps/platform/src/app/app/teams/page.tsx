import { Suspense } from "react";
import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/session";
import { loadAdminView } from "@/lib/admin/data";
import { AdminConsole } from "@/components/admin/console";

import type { StatQuery } from "@/lib/stat-intelligence/contracts";
import { loadStats } from "@/lib/stat-intelligence/data";
import { StatIntelligenceHub } from "@/components/stat-intelligence/hub";
import { parseStatQuery } from "@/lib/stat-intelligence/input";
import Link from "next/link";
import { loadEngageTeams } from "@/lib/engage-parity/data";
import { followTeamsPath } from "@/lib/engage-family/contracts";
import { operationalSportLabel } from "@/lib/teams/operational-sports";

export const metadata: Metadata = { title: "Teams" };

export default async function TeamsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSession("/app/teams");
  const query = await searchParams;
  const [data, engageTeams] = await Promise.all([
    loadAdminView("teams", typeof query.org === "string" ? query.org : undefined),
    loadEngageTeams(),
  ]);
  const statsQuery = parseStatQuery(query);
  return <>
    <Link className="button button-outline button-small" href={followTeamsPath}>Follow teams</Link>
    <Link className="button button-outline button-small" href={`/app/statistics${data.organizationId ? `?org=${data.organizationId}` : ""}`}>Season statistics</Link>
    {data.operations.includes("organization_membership.add") && <Link className="button button-outline button-small" href={`/app/teams/roster${data.organizationId ? `?org=${data.organizationId}` : ""}`}>Roster review</Link>}
    {engageTeams.length > 0 && <section className="coordination-card" aria-labelledby="engage-team-spaces">
      <h2 id="engage-team-spaces">Engage team spaces</h2>
      <ul>{engageTeams.map(team => {
        const sport = operationalSportLabel(team.operational_sport);
        return <li key={team.id}><Link href={`/app/teams/${team.id}/engage`}>{team.name}</Link>{sport && <> · {sport}</>}</li>;
      })}</ul>
    </section>}
    {statsQuery?.team_id && statsQuery.season_id && data.organizationId &&
      <Suspense fallback={null}>
        <TeamSeason query={{ sport_key: statsQuery.sport_key, team_id: statsQuery.team_id,
          season_id: statsQuery.season_id, organization_id: data.organizationId }} />
      </Suspense>}
    <AdminConsole view="teams" data={data} />
  </>;
}

// Keep team navigation independent of the optional season read.
async function TeamSeason({ query }: { query: StatQuery }) {
  const stats = await loadStats("team_season", query);
  return <StatIntelligenceHub data={stats} title="Team season" />;
}
