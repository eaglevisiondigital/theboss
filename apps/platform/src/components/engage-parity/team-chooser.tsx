import Link from "next/link";
import type { TeamRoom } from "@/lib/engage-parity/contracts";

type TeamChoice = Pick<TeamRoom["team"], "id" | "name">;

export function EngageTeamChooser({ teams }: { teams: readonly TeamChoice[] }) {
  if (teams.length < 2) return null;

  const nameCounts = new Map<string, number>();
  for (const team of teams) {
    nameCounts.set(team.name, (nameCounts.get(team.name) ?? 0) + 1);
  }

  return (
    <nav className="coordination-card" aria-labelledby="engage-team-chooser-heading">
      <h2 id="engage-team-chooser-heading">Choose an Engage team</h2>
      <ul>
        {teams.map((team, index) => (
          <li key={team.id}>
            <Link href={`/app/teams/${team.id}/engage`}>
              {team.name}{(nameCounts.get(team.name) ?? 0) > 1 ? ` (${index + 1})` : ""}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
