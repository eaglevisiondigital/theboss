import { randomUUID } from "node:crypto";
import { canManageTeam } from "../portal/access";
import { portalPreviewTime } from "../portal/fixtures";
import { csvRecords, rosterMaxBytes } from "../roster/input";
import type { Campaign, Context, PageSettings, State, Team } from "./model";

export const campaignToday = portalPreviewTime.slice(0, 10);
export type CampaignStatus = "Active" | "Paused" | "Ended" | "Upcoming";

// The date window is inclusive. Expiry closes sharing and receipt entry but
// staff can still extend the dates until they permanently end the campaign.
export function campaignStatus(c: Campaign): CampaignStatus {
  if (c.status === "ended" || campaignToday > c.end) return "Ended";
  if (c.status !== "active") return "Paused";
  return campaignToday < c.start ? "Upcoming" : "Active";
}

function text(value: string, limit: number) {
  const clean = value.trim();
  if (!clean || clean.length > limit || /[\p{Cc}\p{Cf}\u2014]/u.test(clean)) throw new Error("Check the text fields.");
  return clean;
}

export function campaignDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000") ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) {
    throw new Error("Choose a valid date.");
  }
  return value;
}

export function pageSettings(target: Team | Campaign): PageSettings {
  const settings = "settings" in target && target.settings;
  if (settings) return { story: settings.story, goalCents: settings.goalCents, deals: [...settings.deals] };
  // Older synthetic campaigns and teams predate editable supporter pages.
  return {
    story: "Help our team cover equipment, travel and activity fees.",
    goalCents: 250_000,
    deals: ["10% off team gear at Pine Street Sports"],
  };
}

export function campaignName(state: State, organizationId: string, value: string) {
  const name = text(value, 90);
  if (state.campaigns.some(row => row.organizationId === organizationId && row.name.toLowerCase() === name.toLowerCase())) {
    throw new Error("Choose a new name for this fundraiser.");
  }
  return name;
}

async function readRoster(file: FormDataEntryValue | null) {
  if (!file || typeof file === "string" || file.size > rosterMaxBytes) {
    throw new Error("Choose a CSV file up to 48 KB.");
  }
  const csv = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  const records = csvRecords(csv.replace(/\r\n?/g, "\n") + "\n");
  if (!records || records.length < 2) throw new Error("Use a CSV header and 1 to 100 rows.");
  const [columns, ...rows] = records;
  const header = columns.map(name => name.toLowerCase());
  if (new Set(header).size !== header.length || !header.includes("team") || !header.includes("name") ||
      header.some(key => !["name", "team", "jersey"].includes(key))) {
    throw new Error("Use name and team columns, plus an optional jersey column.");
  }
  return rows.map(row => {
    if (row.length !== header.length) throw new Error("Check the number of columns in each row.");
    return { name: row[header.indexOf("name")], team: row[header.indexOf("team")], jersey: row[header.indexOf("jersey")] ?? "" };
  });
}

export const products = { card: "Discount cards", direct: "Direct support", board: "Digital Money Board" };

// Context is derived by the server for one campaign. Never trust submitted team
// IDs, and never grant partial access to a multi-team campaign.
export function campaignTeams(ctx: Context) {
  const { actor, campaign, role } = ctx;
  if (actor.minor !== false || (role !== "coach" && role !== "coordinator") || !campaign.teamIds.length ||
      new Set(campaign.teamIds).size !== campaign.teamIds.length) {
    throw new Error("Campaign unavailable.");
  }
  return campaign.teamIds.map(id => {
    const matches = ctx.teams.filter(t => t.id === id && t.organizationId === campaign.organizationId);
    if (matches.length !== 1 || !canManageTeam(actor, id, "funds") ||
        !actor.teams.some(t => t.id === id && t.organizationId === campaign.organizationId)) {
      throw new Error("Campaign team unavailable.");
    }
    return matches[0];
  });
}

type RosterRow = { name: string; team: string; jersey: string };
function addParticipants(ctx: Context, rows: RosterRow[]) {
  const teams = campaignTeams(ctx);
  const existing = ctx.campaign.participants;
  const key = (name: string, teamId: string) => JSON.stringify([name.toLowerCase(), teamId]);
  const seen = new Set(existing.map(p => key(p.name, p.teamId)));
  const additions = rows.map(({ name, team, jersey }) => {
    const official = teams.filter(t => t.name === team.trim());
    if (official.length !== 1) throw new Error("Use an official team name from this campaign.");
    const teamId = official[0].id;
    name = text(name, 80);
    if (seen.has(key(name, teamId))) throw new Error("Check for duplicate participants on this team.");
    seen.add(key(name, teamId));
    jersey = jersey.trim();
    if (jersey && !/^\d{1,3}$/.test(jersey)) throw new Error("Jersey numbers can have up to three digits.");
    // Roster additions do not establish a guardian link or financial authority.
    return { id: randomUUID(), kidId: randomUUID(), name, teamId, ...(jersey ? { jersey } : {}) };
  });
  existing.push(...additions);
}

function field(form: FormData, name: string) {
  const values = form.getAll(name);
  if (values.length > 1 || (values.length && typeof values[0] !== "string")) throw new Error("Check the form fields.");
  return String(values[0] ?? "").trim();
}

function controls(ctx: Context, form: FormData, action: string) {
  const c = ctx.campaign;
  if (action === "duplicate") {
    const name = campaignName(ctx.state, c.organizationId, field(form, "name"));
    ctx.state.campaigns.push({
      id: randomUUID(), name, start: c.start, end: c.end, status: "paused",
      organizationId: c.organizationId, teamIds: [...c.teamIds], settings: pageSettings(c),
      participants: c.participants.map(p => ({ ...p, id: randomUUID() })),
      challenges: [], sales: [], agreement: null, payout: null,
    });
    return;
  }
  if (c.status === "ended") throw new Error("This fundraiser has ended.");
  if (action === "dates" || action === "extend") {
    const start = action === "extend" ? c.start : campaignDate(field(form, "start"));
    const end = campaignDate(field(form, "end"));
    if (start > end || (action === "extend" && end <= c.end) || c.sales.some(s => s.day < start || s.day > end)) {
      throw new Error("Check the dates. Keep previous sales in the campaign window.");
    }
    c.start = start;
    c.end = end;
  } else if (action === "pause" && c.status === "active") c.status = "paused";
  else if (action === "resume" && c.status === "paused") c.status = "active";
  else if (action === "end") c.status = "ended";
  else throw new Error("This campaign change is unavailable.");
}

function challenge(c: Campaign, form: FormData, action: string) {
  if (action === "create" || action === "edit") {
    if (c.status === "ended") throw new Error("This fundraiser has ended.");
    const title = text(field(form, "title"), 90);
    const prize = text(field(form, "prize"), 100);
    if (action === "create") {
      c.challenges.push({ id: randomUUID(), title, prize, status: "open" });
      return;
    }
    const item = c.challenges.find(row => row.id === field(form, "challengeId"));
    if (!item || item.status !== "open") throw new Error("Choose an open challenge.");
    Object.assign(item, { title, prize });
    return;
  }
  const item = c.challenges.find(row => row.id === field(form, "challengeId"));
  if (!item) throw new Error("Choose a challenge in this campaign.");
  if (action === "close" && item.status === "open") item.status = "closed";
  else if (action === "outcome" && item.status === "closed" && !item.outcome) {
    const participantId = field(form, "participantId");
    if (!c.participants.some(p => p.id === participantId)) throw new Error("Choose a participant in this campaign.");
    const outcome = text(field(form, "outcome"), 160);
    Object.assign(item, { participantId, outcome });
  } else throw new Error("This challenge change is unavailable.");
}

export async function updateCampaign(ctx: Context, form: FormData): Promise<void> {
  campaignTeams(ctx);
  const action = field(form, "action");
  if (ctx.page === "overview") return controls(ctx, form, action);
  if (ctx.page === "challenges") return challenge(ctx.campaign, form, action);
  if (ctx.page === "roster" && ctx.campaign.status !== "ended") {
    if (action === "add") return addParticipants(ctx, [{
      name: field(form, "name"), team: field(form, "team"), jersey: field(form, "jersey"),
    }]);
    if (action === "import" && form.getAll("file").length === 1) return addParticipants(ctx, await readRoster(form.get("file")));
  }
  throw new Error("This action is unavailable.");
}

// Sales are the single source for the participant page, earnings and rankings.
// Gross receipts, refunds and the calculated payout are separate quantities.
const amounts = () => ({ raisedCents: 0, refundCents: 0, quantity: 0 });
type Amounts = ReturnType<typeof amounts>;
const rank = (a: Amounts & { name: string }, b: Amounts & { name: string }) =>
  b.raisedCents - a.raisedCents || a.name.localeCompare(b.name);

export function campaignTotals(c: Campaign) {
  const total = amounts();
  const participants = new Map(c.participants.map(p => [p.id, { id: p.id, name: p.name, teamId: p.teamId, ...amounts() }]));
  const teams = new Map(c.teamIds.map(id => [id, { id, ...amounts() }]));
  const byProduct = new Map(Object.entries(products).map(([id, name]) => [id, { id, name, ...amounts() }]));
  const days = new Map<string, Amounts & { name: string }>();
  const ids = new Set<string>();
  if (participants.size !== c.participants.length || teams.size !== c.teamIds.length ||
      c.participants.some(p => !teams.has(p.teamId))) throw new Error("Review the campaign roster.");
  for (const s of c.sales) {
    const participant = participants.get(s.participantId);
    const team = teams.get(s.teamId);
    const product = byProduct.get(s.productId);
    if (!s.id || ids.has(s.id) || !participant || !team || !product || participant.teamId !== s.teamId ||
        s.day < c.start || s.day > c.end ||
        ![s.quantity, s.grossCents, s.refundCents].every(Number.isSafeInteger) ||
        s.quantity < 1 || s.grossCents < 0 || s.refundCents < 0 || s.refundCents > s.grossCents) {
      throw new Error("Review the campaign sales.");
    }
    ids.add(s.id);
    const day = days.get(s.day) ?? { name: campaignDate(s.day), ...amounts() };
    days.set(s.day, day);
    for (const group of [total, participant, team, product, day]) {
      group.raisedCents += s.grossCents;
      group.refundCents += s.refundCents;
      group.quantity += s.quantity;
    }
  }
  if (!Object.values(total).every(Number.isSafeInteger)) throw new Error("Check the campaign totals.");
  return { ...total, participants: [...participants.values()].sort(rank),
    teams: [...teams.values()].sort((a, b) => b.raisedCents - a.raisedCents),
    products: [...byProduct.values()].sort(rank), days: [...days.values()].sort((a, b) => b.name.localeCompare(a.name)) };
}

export function earningsRows(ctx: Context): (string | number)[][] {
  const teams = campaignTeams(ctx);
  const totals = campaignTotals(ctx.campaign);
  return [["Campaign", "Day", "Product", "Participant", "Team", "Quantity", "Gross (USD cents)", "Refunds (USD cents)"],
    ...ctx.campaign.sales.map(s => [ctx.campaign.name, s.day, products[s.productId],
      totals.participants.find(p => p.id === s.participantId)!.name, teams.find(t => t.id === s.teamId)!.name,
      s.quantity, s.grossCents, s.refundCents])];
}

export function rosterRows(ctx: Context): string[][] {
  const teams = campaignTeams(ctx);
  return [["name", "team", "jersey"], ...ctx.campaign.participants.map(p =>
    [p.name, teams.find(t => t.id === p.teamId)!.name, p.jersey ?? ""])];
}
