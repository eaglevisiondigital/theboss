import { portalAccess, type PortalAccess, type PortalDirectory } from "../portal/access";
import { portalPreviewTime } from "../portal/fixtures";
import type { Campaign, Context, Page, State } from "./model";

export const campaignPages: Page[] = ["overview", "roster", "challenges", "sponsors", "share", "payouts", "preview"];
export const labels: Record<Page, string> = {
  sponsors: "Sponsors", groups: "Teams & fundraisers", preview: "Fundraiser page", fundraisers: "My fundraisers",
  overview: "Overview", roster: "Roster", challenges: "Challenges & prizes", share: "Share & message",
  payouts: "Payouts", books: "Team funds", family: "My Funds", discounts: "Boss Bucks Discounts",
  school: "School dashboard", organization: "Organization dashboard", settlement: "Settlement & chargebacks",
  platform: "Platform dashboard",
};

export function eligibleCampaigns(actor: PortalAccess, role: Context["role"], campaigns: Campaign[]) {
  if (actor.minor || (role !== "coordinator" && role !== "coach")) return [];
  return campaigns.filter(c => c.teamIds.length > 0 && new Set(c.teamIds).size === c.teamIds.length &&
    c.teamIds.every(id => actor.teams.some(t => t.organizationId === c.organizationId && t.id === id &&
      t.role === (role === "coach" ? "coach" : "team-admin") && t.actions.includes("funds"))));
}

function scope(directory: PortalDirectory, actor: PortalAccess, state: State) {
  const person = directory.people.find(p => p.id === actor.personId)!;
  const staff = actor.staff;
  if (actor.minor || person.tags.includes("merchant")) return null;
  const teamAdmin = actor.teams.some(t => t.role === "team-admin" && t.actions.includes("funds"));
  let role: Context["role"];
  const pages: Page[] = [];
  if (teamAdmin || staff.some(s => s.role === "coach")) {
    role = teamAdmin ? (person.tags.includes("coordinator") ? "coordinator" : "team-admin") : "coach";
    if (eligibleCampaigns(actor, role, state.campaigns).length) pages.push(...campaignPages);
    if (role === "coordinator" || role === "coach") pages.push("groups");
    pages.push("books");
  } else if (staff.some(s => s.role === "org-admin")) {
    role = "org-admin";
    pages.push("organization", "settlement");
  } else if (staff.some(s => s.role === "school-admin")) {
    role = "school-admin";
    pages.push("school");
  } else if (staff.some(s => s.role === "platform-admin")) {
    role = "platform-admin";
    pages.push("platform");
  } else if (actor.sections.includes("My Funds")) {
    role = "parent";
    pages.push("family", "fundraisers");
    if (actor.sections.includes("Boss Bucks Discounts")) pages.push("discounts");
  } else return null;
  return { role, pages };
}

// Resolve both navigation and direct requests from current, server-owned grants.
// Browser input can select a narrower view but cannot confer a role or team.
export function resolveOffice(directory: PortalDirectory, personId: string, state: State,
  url: URL, csrf: string) {
  const actor = portalAccess(directory, personId, new Date(portalPreviewTime));
  if (!actor) return null;
  const access = scope(directory, actor, state);
  const params = url.searchParams;
  if (!access) return url.pathname === "/" && !url.search ? { actor, office: null } : null;
  const { role, pages } = access;
  const page = params.has("page") ? pages.find(p => p === params.get("page")) : pages[0];
  if (!page || [...params.keys()].some(key => !["page", "team", "campaign", "export"].includes(key) ||
      params.getAll(key).length !== 1)) return null;
  const campaigns = eligibleCampaigns(actor, role, state.campaigns);
  const teams = actor.teams.filter(t => t.actions.includes("funds"));
  const selected = params.has("campaign") ? campaigns.find(c => c.id === params.get("campaign")) : campaigns[0];
  const defaultTeam = params.has("campaign") ? selected?.teamIds[0] : undefined;
  const team = params.has("team") ? teams.find(t => t.id === params.get("team")) :
    teams.find(t => t.id === defaultTeam) ?? teams[0];
  if ((params.has("team") && !team) || (params.has("campaign") && !selected) ||
      (page === "books" && !team) || (campaignPages.includes(page) && !selected)) return null;
  // Non-campaign views resolve their own entries from the ledger. Never carry
  // an unrelated campaign in a family, administrator or team-only form.
  const ctx: Context = {
    state, actor, role, page, teams, teamId: team?.id ?? "", origin: url.origin, csrf,
    campaign: selected ?? { id: "", name: "", organizationId: "", teamIds: [], status: "ended",
      start: "", end: "", challenges: [], participants: [], sales: [], agreement: null, payout: null },
  };
  return { actor, office: { ctx, pages, campaigns } };
}

export type Office = NonNullable<NonNullable<ReturnType<typeof resolveOffice>>["office"]>;
