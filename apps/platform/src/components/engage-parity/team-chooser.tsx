import Link from "next/link";
import type { TeamRoom } from "@/lib/engage-parity/contracts";
import { operationalSportLabel } from "@/lib/teams/operational-sports";

type TeamChoice = Pick<TeamRoom["team"], "id" | "name" | "operational_sport">;

export function EngageTeamChooser({ teams, showSingle = false }: { teams: readonly TeamChoice[]; showSingle?: boolean }) {
  if (!teams.length || (!showSingle && teams.length === 1)) return null;

  const nameCounts = new Map<string, number>();
  for (const team of teams) {
    nameCounts.set(team.name, (nameCounts.get(team.name) ?? 0) + 1);
  }

  return (
    <nav className="coordination-card" aria-labelledby="engage-team-chooser-heading">
      <h2 id="engage-team-chooser-heading">Choose an Engage team</h2>
      <ul>
        {teams.map((team, index) => {
          const sport = operationalSportLabel(team.operational_sport);
          return <li key={team.id}>
            <Link href={`/app/teams/${team.id}/engage`}>
              {team.name}{(nameCounts.get(team.name) ?? 0) > 1 ? ` (${index + 1})` : ""}
            </Link>
            {sport && <> · {sport}</>}
          </li>;
        })}
      </ul>
    </nav>
  );
}

export function EngageHub({ teams }: { teams: readonly TeamChoice[] }) {
  return <>
    <header className="page-heading admin-page-heading">
      <p className="eyebrow muted">Team spaces</p>
      <h1>Boss Engage</h1>
      <p>Open a team to check the schedule, respond to events, read messages and find shared files.</p>
    </header>
    {teams.length ? <EngageTeamChooser teams={teams} showSingle /> :
      <p className="form-notice" role="status">No team spaces are available for this account right now.</p>}
    <Link className="button button-outline button-small" href="/app/teams">Teams</Link>
  </>;
}
