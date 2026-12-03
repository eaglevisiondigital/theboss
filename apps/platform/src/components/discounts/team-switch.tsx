import { discountsDealsPath } from "@/lib/discounts/discovery";

export function DiscountsTeamSwitch({ organizationId, teamId, teams }: {
  organizationId?: string;
  teamId?: string;
  teams: { id: string; name: string }[];
}) {
  if (!teams.length && !teamId) return null;

  return (
    <form action={discountsDealsPath} method="get" className="discount-form">
      {organizationId && <input type="hidden" name="org" value={organizationId} />}
      <label>Team context
        <select name="team" defaultValue={teams.some(team => team.id === teamId) ? teamId : ""}>
          <option value="">All my coverage</option>
          {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
        </select>
      </label>
      <button className="button button-outline" type="submit">Switch team</button>
    </form>
  );
}
