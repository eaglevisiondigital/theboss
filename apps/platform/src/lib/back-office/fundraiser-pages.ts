import { portalPreviewTime } from "../portal/fixtures";
import { eligibleCampaigns, type Office } from "./access";
import { campaignTotals } from "./campaign";
import { pageSettings, teamSettings } from "./groups";
import type { Campaign, Context, PageSettings, Participant, Team } from "./model";

const today = portalPreviewTime.slice(0, 10);
type Status = "Active" | "Paused" | "Ended" | "Upcoming";
type Receipts = { raisedCents: number; refundCents: number };
type Card = Receipts & {
  title: string;
  status: Status;
  start: string;
  end: string;
  link?: string;
};
type Standing = Receipts & { name: string; team?: string; link?: string };
type Page = Receipts & { name: string; settings: PageSettings };
type Drive = Page & {
  status: Status;
  start: string;
  end: string;
  challenges: { title: string; prize: string; status: "open" | "closed" }[];
};
export type FundraiserPage =
  | (Drive & { kind: "participant"; campaign: string; team: string; teamLink: string; campaignLink?: string })
  | (Drive & { kind: "campaign"; participants: Standing[]; teams: Standing[] })
  | (Page & { kind: "team"; family: boolean; cards: Card[] });

function status(c: Campaign): Status {
  if (c.status === "ended" || today > c.end) return "Ended";
  if (c.status !== "active") return "Paused";
  return today < c.start ? "Upcoming" : "Active";
}

function family(ctx: Context) {
  return ctx.role === "parent" && ctx.actor.minor === false && ctx.actor.sections.includes("My Funds");
}

// A parent has a roster relationship, not a grant to view the team ledger.
function visibleTeam(ctx: Context, id: string): Team | undefined {
  if (ctx.actor.minor !== false) return;
  const grants = ctx.actor.teams.filter(t => t.id === id);
  if (grants.length !== 1) return;
  const grant = grants[0];
  if (family(ctx)) {
    if (grant.role === "parent" && ctx.actor.kids.some(k => k.teamIds.includes(id))) return grant;
    return;
  }
  if (!grant.actions.includes("funds") || !(ctx.role === "coach" && grant.role === "coach" ||
      ctx.role === "coordinator" && grant.role === "team-admin")) return;
  return ctx.teams.find(t => t.id === id && t.organizationId === grant.organizationId);
}

function manages(ctx: Context, campaign: Campaign) {
  return eligibleCampaigns(ctx.actor, ctx.role, [campaign]).length === 1 &&
    campaign.teamIds.every(id => visibleTeam(ctx, id)?.organizationId === campaign.organizationId);
}

function linkedChild(ctx: Context, c: Campaign, p: Participant) {
  if (!family(ctx) || !c.teamIds.includes(p.teamId) ||
      visibleTeam(ctx, p.teamId)?.organizationId !== c.organizationId) return;
  return ctx.actor.kids.find(k => k.id === p.kidId && k.teamIds.includes(p.teamId));
}

function totals(c: Campaign) {
  try { return campaignTotals(c); }
  catch { return null; } // Fail closed on mismatched sales, teams or participants.
}

const receipts = ({ raisedCents, refundCents }: Receipts) => ({ raisedCents, refundCents });
const share = (c: Campaign, id?: string) => "/share/" + c.id + (id ? "/" + id : "");
const teamPath = (id: string) => "/team/" + id;

// Return explicitly selected fields only. Never send a roster, placement, prize
// outcome, fee agreement, contact detail or receipt identifier to a guardian.
function drivePage(ctx: Context, c: Campaign, participantId?: string): FundraiserPage | null {
  const person = c.participants.find(p => p.id === participantId);
  const child = person && linkedChild(ctx, c, person);
  if ((participantId && !person) || (!child && !manages(ctx, c))) return null;
  const data = totals(c);
  if (!data) return null;
  const current = status(c);
  const common = {
    settings: pageSettings(c), start: c.start, end: c.end, status: current,
    challenges: c.challenges.filter(item => !person || item.status === "open" || item.participantId === person.id)
      .map(({ title, prize, status }) => ({ title, prize, status })),
  };
  if (person) {
    const row = data.participants.find(p => p.id === person.id)!;
    const team = visibleTeam(ctx, person.teamId)!;
    return {
      ...common, ...receipts(row), kind: "participant", name: child?.name ?? row.name, campaign: c.name,
      team: team.name, teamLink: teamPath(team.id), campaignLink: child ? undefined : share(c),
    };
  }
  const name = (id: string) => visibleTeam(ctx, id)!.name;
  return {
    ...common, ...receipts(data), kind: "campaign", name: c.name,
    participants: data.participants.map(p => ({
      ...receipts(p), name: p.name, team: name(p.teamId), link: current === "Active" ? share(c, p.id) : undefined,
    })),
    teams: data.teams.map(t => ({ ...receipts(t), name: name(t.id), link: teamPath(t.id) })),
  };
}

function card(c: Campaign, row: Receipts, participantId?: string): Card {
  const current = status(c);
  return {
    ...receipts(row), title: c.name, start: c.start, end: c.end, status: current,
    link: current === "Active" ? share(c, participantId) : undefined,
  };
}

export function familyFundraisers(ctx: Context) {
  if (!family(ctx)) return [];
  const result = [];
  for (const c of ctx.state.campaigns) {
    const own = c.participants.flatMap(p => {
      const child = linkedChild(ctx, c, p);
      return child ? [{ p, child }] : [];
    });
    if (!own.length) continue;
    const data = totals(c);
    if (!data) continue;
    for (const { p, child } of own) {
      const team = visibleTeam(ctx, p.teamId)!;
      const row = data.participants.find(entry => entry.id === p.id)!;
      result.push({
        ...card(c, row, p.id), child: child.name, team: team.name, teamLink: teamPath(p.teamId),
      });
    }
  }
  return result;
}

function teamPage(office: Office, team: Team): FundraiserPage {
  const { ctx } = office;
  const cards: Card[] = family(ctx) ? familyFundraisers(ctx)
    .filter(row => row.teamLink === teamPath(team.id))
    .map(row => ({ ...row, title: row.child + " · " + row.title })) :
    office.campaigns.flatMap(c => {
      if (!c.teamIds.includes(team.id) || !manages(ctx, c)) return [];
      const row = totals(c)?.teams.find(entry => entry.id === team.id);
      return row ? [card(c, row)] : [];
    });
  const active = cards.filter(row => row.status === "Active");
  return {
    kind: "team", name: team.name, settings: teamSettings(ctx.state, team), family: family(ctx), cards,
    raisedCents: active.reduce((sum, r) => sum + r.raisedCents, 0),
    refundCents: active.reduce((sum, r) => sum + r.refundCents, 0),
  };
}

export function fundraiserPage(office: Office, path: string): FundraiserPage | null {
  const { ctx } = office;
  const teamId = /^\/team\/([\w-]+)$/.exec(path)?.[1];
  if (teamId) {
    const team = visibleTeam(ctx, teamId);
    return team ? teamPage(office, team) : null;
  }
  const match = /^\/share\/([\w-]+)(?:\/([\w-]+))?$/.exec(path);
  if (!match) return null;
  const candidates = ctx.state.campaigns.filter(c => c.id === match[1]);
  if (candidates.length !== 1 || status(candidates[0]) !== "Active") return null;
  const c = candidates[0];
  if (!family(ctx) && !office.campaigns.includes(c)) return null;
  return drivePage(ctx, c, match[2]);
}

export function staffPreview(ctx: Context) {
  if (!ctx.state.campaigns.includes(ctx.campaign) || !manages(ctx, ctx.campaign)) return null;
  return drivePage(ctx, ctx.campaign);
}
