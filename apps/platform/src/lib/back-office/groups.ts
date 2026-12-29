import { randomUUID } from "node:crypto";
import { minorAmount } from "../fundraising/contracts";
import type { PortalDirectory } from "../portal/access";
import { portalPreviewTime } from "../portal/fixtures";
import { campaignDate, campaignName, pageSettings } from "./campaign";
import { directory } from "./fixtures";
import type { Campaign, Context, Group, PageSettings, Participant, State, Team } from "./model";

export { pageSettings };

function coordinator(base: PortalDirectory, personId: string, organizationId: string) {
  const people = base.people.filter(person => person.id === personId);
  return people.length === 1 && people[0].active && !people[0].minor &&
    people[0].tags.includes("coordinator") && !people[0].tags.includes("merchant") &&
    base.teams.some(t => t.organizationId === organizationId &&
      t.staff.some(grant => grant.personId === personId && grant.role === "team-admin"));
}

// A copy has no links to source households, staff, school, events or messages.
// The owner must still be an active coordinator in the original directory.
export function withGroups(base: PortalDirectory, state: State): PortalDirectory {
  const teams = [...base.teams];
  for (const { id, name, organizationId, ownerId } of state.groups ?? []) {
    if (!coordinator(base, ownerId, organizationId)) continue;
    teams.push({
      id, name, organizationId, schoolId: "", stats: false, contactRoles: [],
      staff: [{ personId: ownerId, role: "team-admin", actions: ["offline"] }],
      roster: [], schedule: [], announcements: [], feed: [],
    });
  }
  return { ...base, teams };
}

export function teamSettings(state: State, team: Team): PageSettings {
  const group = state.groups?.find(t => t.id === team.id && t.organizationId === team.organizationId);
  if (group) return pageSettings(group);
  const custom = state.teamSettings?.[team.id];
  return custom ? { story: custom.story, goalCents: custom.goalCents, deals: [...custom.deals] } : pageSettings(team);
}

const settingsFields = ["story", "goal", "deals"];
const forms: Record<string, string[]> = {
  "team-create": ["name", ...settingsFields],
  "team-edit": ["teamId", ...settingsFields],
  "team-duplicate": ["teamId", "name"],
  "fundraiser-create": ["name", "teamId", "start", "end", ...settingsFields],
  "fundraiser-edit": ["campaignId", ...settingsFields],
  "fundraiser-duplicate": ["campaignId", "teamId", "name"],
};

function fields(form: FormData) {
  const action = form.get("action");
  if (typeof action !== "string" || !Object.hasOwn(forms, action)) throw Error("Unknown action.");
  const allowed = ["action", "revision", "csrf", ...forms[action]];
  const values = new Map<string, string>();
  for (const [key, value] of form) {
    if (typeof value !== "string" || !allowed.includes(key) || values.has(key)) throw Error("Check the form fields.");
    values.set(key, value.trim().replace(/\r\n?/g, "\n"));
  }
  return { action, read: (key: string) => values.get(key) ?? "" };
}

function plain(value: string, limit: number, multiline = false) {
  const line = multiline ? value.replaceAll("\n", " ") : value;
  if (!value || value.length > limit || /[\p{Cc}\p{Cf}\u2014<>@]|benefit\s*hub/iu.test(line) ||
      /:\/\/|\bwww\.|\b[\w-]+\.[a-z]{2,}\b|\b(?:\d[ ().+-]*){9}\d\b/i.test(line)) {
    throw Error("Use plain text without contact details, links or supplier names.");
  }
  return value;
}

function settings(read: (key: string) => string): PageSettings {
  const story = plain(read("story"), 1200, true);
  const goalCents = minorAmount(read("goal"));
  if (goalCents === null || goalCents < 100 || goalCents > 1_000_000_000) {
    throw Error("Use a goal of $1 to $10,000,000 with up to two decimal places.");
  }
  const deals = read("deals").split("\n").map(s => s.trim()).filter(Boolean);
  if (deals.length > 12 || new Set(deals.map(value => value.toLowerCase())).size !== deals.length) {
    throw Error("Enter up to 12 different deals, one per line.");
  }
  return { story, goalCents, deals: deals.map(value => plain(value, 120)) };
}

type Official = PortalDirectory["teams"][number];

function roster(teams: Official[]): Participant[] {
  return teams.flatMap(team => {
    const seen = new Set<string>();
    return team.roster.map(({ kidId, number }) => {
      const kids = directory.kids.filter(k => k.id === kidId);
      if (!kidId || seen.has(kidId) || kids.length !== 1 || !/^\d{0,3}$/.test(number)) {
        throw Error("Review the official team roster.");
      }
      seen.add(kidId);
      return { id: randomUUID(), kidId, name: plain(kids[0].name, 80), teamId: team.id, ...(number ? { jersey: number } : {}) };
    });
  });
}

export function updateGroups(ctx: Context, form: FormData): string {
  const { role, actor, state } = ctx;
  const { action, read } = fields(form);
  if (ctx.page !== "groups" || actor.minor !== false || (role !== "coordinator" && role !== "coach") ||
      (action.startsWith("team-") && role !== "coordinator")) throw Error("Group management unavailable.");
  const current = withGroups(directory, state);
  const required = role === "coordinator" ? "team-admin" : "coach";
  function authorized(id: string) {
    const matches = current.teams.filter(team => team.id === id);
    const team = matches[0];
    if (matches.length !== 1 || !team.staff.some(grant => grant.personId === actor.personId && grant.role === required) ||
        (role === "coordinator" && !coordinator(directory, actor.personId, team.organizationId)) ||
        ctx.teams.filter(t => t.id === id && t.organizationId === team.organizationId).length !== 1 ||
        !actor.teams.some(t => t.id === id && t.organizationId === team.organizationId &&
          t.role === required && t.actions.includes("funds"))) {
      throw Error("Choose a team you manage.");
    }
    return team;
  }
  function campaign() {
    const matches = state.campaigns.filter(c => c.id === read("campaignId"));
    const source = matches[0];
    if (matches.length !== 1 || !source.teamIds.length || new Set(source.teamIds).size !== source.teamIds.length ||
        source.teamIds.some(id => authorized(id).organizationId !== source.organizationId)) {
      throw Error("Choose a fundraiser you manage.");
    }
    return source;
  }

  if (action === "team-edit") {
    const team = authorized(read("teamId"));
    const page = settings(read);
    const group = state.groups?.find(g => g.id === team.id);
    if (group) group.settings = page;
    else state.teamSettings = { ...state.teamSettings, [team.id]: page };
    return "/?page=groups&team=" + team.id;
  }

  if (action === "team-create" || action === "team-duplicate") {
    const original = authorized(action === "team-create" ? ctx.teamId : read("teamId"));
    const name = plain(read("name"), 90);
    if (current.teams.some(team => team.organizationId === original.organizationId &&
        team.name.toLowerCase() === name.toLowerCase())) throw Error("Choose a new name for this team.");
    const group: Group = {
      id: randomUUID(), name, organizationId: original.organizationId, ownerId: actor.personId,
      settings: action === "team-create" ? settings(read) : teamSettings(state, original),
    };
    (state.groups ??= []).push(group);
    return "/?page=groups&team=" + group.id;
  }

  if (action === "fundraiser-edit") {
    const target = campaign();
    if (target.status === "ended") throw Error("This fundraiser has ended.");
    target.settings = settings(read);
    const teamId = target.teamIds.includes(ctx.teamId) ? ctx.teamId : target.teamIds[0];
    return "/?page=groups&campaign=" + target.id + "&team=" + teamId;
  }

  const source = action === "fundraiser-duplicate" ? campaign() : null;
  const teamIds = read("teamId").split(",");
  if (new Set(teamIds).size !== teamIds.length || (source && teamIds.length !== 1)) {
    throw Error("Check the destination teams.");
  }
  const teams = teamIds.map(authorized);
  const organizationId = teams[0].organizationId;
  if (teams.some(t => t.organizationId !== organizationId) || (source && source.organizationId !== organizationId)) {
    throw Error("Choose teams in the same organization.");
  }
  const start = campaignDate(source?.start ?? read("start"));
  const end = campaignDate(source?.end ?? read("end"));
  if (start > end || (!source && end < portalPreviewTime.slice(0, 10))) throw Error("Check the fundraiser dates.");

  // Only public content and the program's proposed rates travel to another
  // group. A blank agreement reference cannot authorize a payout calculation.
  const next: Campaign = {
    id: randomUUID(), name: campaignName(state, organizationId, plain(read("name"), 90)),
    organizationId, teamIds, start, end, status: "paused",
    settings: source ? pageSettings(source) : settings(read),
    participants: roster(teams), sales: [], challenges: [], payout: null,
    agreement: source?.agreement ? { ...structuredClone(source.agreement), reference: "" } : null,
  };
  state.campaigns.push(next);
  return "/?page=overview&campaign=" + next.id + "&team=" + teamIds[0];
}
