import type { Metadata } from "next";
import Link from "next/link";
import { RosterWorkspace } from "@/components/roster/workspace";
import { requireSession } from "@/lib/auth/session";
import { parseRosterSelection } from "@/lib/roster/contracts";
import { loadRoster } from "@/lib/roster/data";

export const metadata: Metadata = { title: "Roster review" };

export default async function RosterPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSession("/app/teams/roster");
  const { organization, team, page } = parseRosterSelection(await searchParams);
  const { data, denied } = await loadRoster(organization, team, page);
  const currentTeam = data?.teams.find(choice => choice.id === team);
  const currentOrganization = data?.organizations.find(choice => choice.id === organization);
  return <>
    <Link href={organization ? `/app/teams?org=${organization}` : "/app/teams"}>Back to Teams</Link>
    <h1>Roster review</h1>
    {!data ? <p className="form-notice" role="status">
      {denied ? "You do not have access to this roster." : "Roster review is temporarily unavailable."}
    </p> : <>
      <form method="get" className="record-search">
        <label className="form-field">Organization
          <select name="org" required defaultValue={organization ?? ""}>
            <option value="" disabled>Select organization</option>
            {data.organizations.map(choice => <option key={choice.id} value={choice.id}>{choice.label}</option>)}
          </select>
        </label>
        <button className="button button-outline button-small">Show teams</button>
      </form>
      {organization && <form method="get" className="record-search">
        <input type="hidden" name="org" value={organization} />
        <label className="form-field">Program and team
          <select name="team" required defaultValue={team ?? ""}>
            <option value="" disabled>Select team</option>
            {data.teams.map(choice => <option key={choice.id} value={choice.id}>{choice.unit} / {choice.label}</option>)}
          </select>
        </label>
        <button className="button button-outline button-small">Open roster</button>
      </form>}
      {organization && team && currentTeam && <>
        <p>{currentOrganization?.label} / {currentTeam.unit} / {currentTeam.label}</p>
        {currentTeam.readOnly ? <section className="admin-section">
          <h2>Current athletes</h2>
          <p>Organization team · Read only</p>
          <ul>{data.members.map(m=><li key={m.id}>{m.label} {m.jersey}</li>)}</ul>
          {page>0 && <Link href={`/app/teams/roster?org=${organization}&team=${team}&page=${page-1}`}>Previous</Link>}
          {data.hasMore && <Link href={`/app/teams/roster?org=${organization}&team=${team}&page=${page+1}`}>Next</Link>}
        </section> : <RosterWorkspace key={`${team}:${page}`} data={data} organization={organization} team={team} page={page} />}
      </>}
    </>}
  </>;
}
