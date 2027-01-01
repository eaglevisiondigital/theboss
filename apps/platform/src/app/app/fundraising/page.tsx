import { integratedReview } from "@/lib/portal-review";
import { fundraisingPageTrace } from "@/lib/fundraising/diagnostics-server";
import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { loadAdminView } from "@/lib/admin/data";
import { loadFundraising } from "@/lib/fundraising/data";
import { fundraisingQuery } from "@/lib/fundraising/input";
import { FundraisingConsole } from "@/components/fundraising/console";
import { MoneyBoardWorkspace } from "@/components/fundraising/money-board-workspace";
import { previewCampaignLimit, previewTileOffset } from "@/lib/fundraising/preview";
import { statUuid } from "@/lib/stat-intelligence/input";

export const metadata: Metadata = { title: "Fundraising & Digital Money Board" };
export const dynamic = "force-dynamic";

const route = "/app/fundraising";
const campaignPageSize = 30;

export default async function FundraisingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const trace = await fundraisingPageTrace(route, "src/app/app/fundraising/page.tsx");
  await requireSession(route);
  const input = await searchParams;
  const platform = process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform";
  const amountOffset = previewTileOffset(input.offset);
  if (platform && (amountOffset === null || (input.offset !== undefined && !input.board) ||
    (input.org && !statUuid(input.org)) || (input.view !== undefined && input.view !== "family" && input.view !== "organization") ||
    Array.isArray(input.surface) || (input.after !== undefined && !statUuid(input.after)))) {
    return <p role="status">Review the organization and fundraising filters.</p>;
  }
  const admin = await loadAdminView("home", input.org);
  const organizationId = typeof input.org === "string" ? input.org : admin.organizationId;
  const family = input.view === "family";
  const moneyBoard = input.surface === "money-board";
  const query = fundraisingQuery({ ...input, org: organizationId ?? undefined }, family);
  if (!query || (moneyBoard && ((input.board !== undefined && !statUuid(input.board)) ||
    (input.after !== undefined && !statUuid(input.after))))) {
    return <p role="status">Review the organization and fundraising filters.</p>;
  }
  if (platform && !family && query.child_id) return <p role="status">Clear the child selection to view staff campaigns.</p>;
  if (!family && !query.team_id && !query.unit_id) query.scopes_only = true;
  if (moneyBoard || platform) {
    query.limit = platform ? previewCampaignLimit + 1 : campaignPageSize;
    if (statUuid(input.after)) query.after = input.after;
  }
  const data = await loadFundraising(query, trace);
  const next = data.previewNext;
  const scope = new URLSearchParams();
  if (organizationId !== null) scope.set("org", organizationId);
  for (const name of ["team", "unit", "child", "campaign"] as const) {
    const id = input[name];
    if (statUuid(id)) scope.set(name, id);
  }
  if (family) scope.set("view", "family");

  function boardHref(board?: string, after = typeof input.after === "string" ? input.after : undefined) {
    const params = new URLSearchParams(scope);
    params.set("surface", "money-board");
    if (board) params.set("board", board);
    if (after) params.set("after", after);
    return `${route}?${params}`;
  }

  function campaignHref(after?: string) {
    const params = new URLSearchParams(scope);
    if (moneyBoard) params.set("surface", "money-board");
    if (after) params.set("after", after);
    return params.size ? `${route}?${params}` : route;
  }

  const selectedBoard = statUuid(input.board) ? input.board : undefined;
  const lastCampaign = data.campaigns.at(-1)?.id;
  return <>
    <h1>{moneyBoard ? "Digital Money Board" : "Fundraising"}</h1>
    <nav aria-label="Engage Fundraising" className="fundraising-share">
      <Link href={scope.size ? `${route}?${scope}` : route} aria-current={!moneyBoard ? "page" : undefined}>Campaigns</Link>
      {integratedReview() && organizationId && data.can_create && <Link href={`/app/sponsors?org=${organizationId}`}>Sponsors</Link>}
      <Link href={boardHref(undefined, "")} aria-current={moneyBoard ? "page" : undefined}>Money Boards</Link>
    </nav>
    <form method="get" className="fundraising-filters">
      {platform && family && statUuid(input.child) && <label>Participant scope<select name="child" defaultValue={input.child}>
        <option value={input.child}>Selected child</option><option value="">Clear selection</option>
      </select></label>}
      {moneyBoard && <input type="hidden" name="surface" value="money-board" />}
      <label>Organization<select name="org" defaultValue={organizationId ?? ""}><option value="">Choose organization</option>{admin.organizations.map(org => <option value={org.id} key={org.id}>{org.label}</option>)}</select></label>
      <label>Team<select name="team" defaultValue={typeof input.team === "string" ? input.team : ""}><option value="">All authorized teams</option>{data.catalog?.teams.map(team => <option value={team.id} key={team.id}>{team.name}</option>)}</select></label>
      <label>Program<select name="unit" defaultValue={typeof input.unit === "string" ? input.unit : ""}><option value="">All authorized programs</option>{data.catalog?.units.map(unit => <option value={unit.id} key={unit.id}>{unit.name}</option>)}</select></label>
      <label>View<select name="view" defaultValue={family ? "family" : "organization"}><option value="organization">Organization / team</option><option value="family">Whole Family</option></select></label>
      <button className="button button-outline">Apply filters</button>
    </form>
    {moneyBoard ? <>
      <p>Payment processing is disabled.</p>
      <MoneyBoardWorkspace data={data} selectedBoard={selectedBoard} amountOffset={platform ? amountOffset ?? 0 : undefined}
        href={(board, offset) => boardHref(board) + (offset ? `&offset=${offset}` : "")} />
      {!platform && !selectedBoard && !data.unavailable && !data.restricted && (family || data.can_view_money_boards === true) &&
        <div className="fundraising-share">
          {statUuid(input.after) && <Link href={boardHref(undefined, "")}>First campaign page</Link>}
          {data.campaigns.length === campaignPageSize && lastCampaign && <Link href={boardHref(undefined, lastCampaign)}>Next campaign page</Link>}
        </div>}
    </> : <FundraisingConsole diagnosticId={trace.correlationId} data={data} organizationId={organizationId} family={family}
      teamId={statUuid(input.team) ? input.team : undefined} unitId={statUuid(input.unit) ? input.unit : undefined} />}
    {platform && !(moneyBoard && selectedBoard) && !data.restricted && !data.unavailable &&
      (!moneyBoard || family || data.can_view_money_boards) && (input.after || next) &&
      <nav className="fundraising-share" aria-label="Campaign pages">
        {input.after && <Link href={campaignHref()}>First campaign page</Link>}
        {next && <Link href={campaignHref(next)}>Next campaign page</Link>}
      </nav>}
  </>;
}
