import { fundraisingPageTrace } from "@/lib/fundraising/diagnostics-server";
import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { loadAdminView } from "@/lib/admin/data";
import { loadFundraising } from "@/lib/fundraising/data";
import { fundraisingQuery } from "@/lib/fundraising/input";
import { FundraisingConsole } from "@/components/fundraising/console";
import { MoneyBoardWorkspace } from "@/components/fundraising/money-board-workspace";
import { campaignPage, participantCursor } from "@/lib/fundraising/pages";
import { statUuid } from "@/lib/stat-intelligence/input";

export const metadata: Metadata = { title: "Fundraising & Digital Money Board" };
export const dynamic = "force-dynamic";

const route = "/app/fundraising";
const campaignPageSize = 30;

export default async function FundraisingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const trace = await fundraisingPageTrace(route, "src/app/app/fundraising/page.tsx");
  await requireSession(route);
  const input = await searchParams;
  const admin = await loadAdminView("home", input.org);
  const organizationId = typeof input.org === "string" ? input.org : admin.organizationId;
  const family = input.view === "family";
  const moneyBoard = input.surface === "money-board";
  const query = fundraisingQuery({ ...input, org: organizationId ?? undefined }, family);
  const page = campaignPage(input);
  if (!page || !query || (moneyBoard && ((input.board !== undefined && !statUuid(input.board)) ||
    (input.after !== undefined && !statUuid(input.after))))) {
    return <p role="status">Review the organization and fundraising filters.</p>;
  }
  if (!family && !query.team_id && !query.unit_id) query.scopes_only = true;
  query.limit = campaignPageSize;
  Object.assign(query, page);
  const data = await loadFundraising(query, trace);
  const scope = new URLSearchParams();
  if (organizationId !== null) scope.set("org", organizationId);
  for (const name of ["team", "unit", "child", "campaign"] as const) {
    const id = input[name];
    if (statUuid(id)) scope.set(name, id);
  }
  if (family) scope.set("view", "family");

  if (page.campaign_status) scope.set("status", page.campaign_status);
  function pageHref(extra: Record<string, string>) {
    const params = new URLSearchParams(scope);
    for (const [key, value] of Object.entries(extra)) params.set(key, value);
    return `${route}?${params}`;
  }

  function boardHref(board?: string, after = typeof input.after === "string" ? input.after : undefined) {
    const params = new URLSearchParams(scope);
    params.set("surface", "money-board");
    if (board) params.set("board", board);
    if (after) params.set("after", after);
    return `${route}?${params}`;
  }

  const selectedBoard = statUuid(input.board) ? input.board : undefined;
  const lastCampaign = data.campaigns.at(-1)?.id;
  return <>
    <h1>{moneyBoard ? "Digital Money Board" : "Fundraising"}</h1>
    <nav aria-label="Engage Fundraising" className="fundraising-share">
      <Link href={scope.size ? `${route}?${scope}` : route} aria-current={!moneyBoard ? "page" : undefined}>Campaigns</Link>
      <Link href={boardHref(undefined, "")} aria-current={moneyBoard ? "page" : undefined}>Money Boards</Link>
    </nav>
    <form method="get" className="fundraising-filters">
      {moneyBoard && <input type="hidden" name="surface" value="money-board" />}
      <label>Organization<select name="org" defaultValue={organizationId ?? ""}><option value="">Choose organization</option>{admin.organizations.map(org => <option value={org.id} key={org.id}>{org.label}</option>)}</select></label>
      <label>Team<select name="team" defaultValue={typeof input.team === "string" ? input.team : ""}><option value="">All authorized teams</option>{data.catalog?.teams.map(team => <option value={team.id} key={team.id}>{team.name}</option>)}</select></label>
      <label>Program<select name="unit" defaultValue={typeof input.unit === "string" ? input.unit : ""}><option value="">All authorized programs</option>{data.catalog?.units.map(unit => <option value={unit.id} key={unit.id}>{unit.name}</option>)}</select></label>
      <label>Campaign status<select name="status" defaultValue={page.campaign_status ?? ""}>
        <option value="">All statuses</option><option value="draft">Awaiting approval</option>
        <option value="scheduled">Scheduled</option><option value="active">Active</option>
      </select></label>
      <label>View<select name="view" defaultValue={family ? "family" : "organization"}><option value="organization">Organization / team</option><option value="family">Whole Family</option></select></label>
      <button className="button button-outline">Apply filters</button>
    </form>
    {moneyBoard ? <>
      <p>Payment processing is disabled.</p>
      <MoneyBoardWorkspace data={data} selectedBoard={selectedBoard} href={boardHref} />
      {!selectedBoard && !data.unavailable && !data.restricted && (family || data.can_view_money_boards === true) &&
        <div className="fundraising-share">
          {statUuid(input.after) && <Link href={boardHref(undefined, "")}>First campaign page</Link>}
          {data.campaigns.length === campaignPageSize && lastCampaign && <Link href={boardHref(undefined, lastCampaign)}>Next campaign page</Link>}
        </div>}
    </> : <FundraisingConsole diagnosticId={trace.correlationId} data={data} organizationId={organizationId} family={family}
      teamId={statUuid(input.team) ? input.team : undefined} unitId={statUuid(input.unit) ? input.unit : undefined} />}
    {!moneyBoard && <nav aria-label="Fundraising pages" className="fundraising-share">
      {(page.after || page.fundraiser_after) && <Link href={pageHref({})}>First page</Link>}
      {data.campaigns.length === campaignPageSize && lastCampaign &&
        <Link href={pageHref({after: lastCampaign})}>Next campaign page</Link>}
      {data.campaigns.map(c => {
        const cursor = participantCursor(c.fundraisers);
        return cursor && <Link key={c.id} href={pageHref({campaign:c.id, participants:cursor})}>
          More participants for {c.name}
        </Link>;
      })}
    </nav>}
  </>;
}
