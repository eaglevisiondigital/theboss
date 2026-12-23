import { randomUUID } from "node:crypto";
import { canManageKid, type PortalAccess, type PortalDirectory } from "./access";
import { categories, ownDealSamples, type OwnDeal } from "./catalog";
import { portalFixtures } from "./fixtures";
import { value } from "./registrations";

type Event = { teamId: string; id: string; title: string; location: string; starts: string };
type Message = { teamId: string; author: string; message: string; announcement: boolean };
type PlayerLine = { kidId: string; score: number; second: number; third: number };
type Game = { teamId: string; played: string; opponent: string; against: number; lines: PlayerLine[] };
type Drive = {
  id: string; teamId: string; name: string; goalCents: number; raisedCents: number; active: boolean;
  supporters: { kidId: string; name: string }[];
};
export const complianceOptions = ["Needs review", "Follow-up required", "Reviewed"] as const;
export const pilotOptions = ["Planning", "In review", "Pilot", "Paused"] as const;
export const sources = ["Sample catalog", "Partner sample", "Hidden"] as const;
type TeamReview = {
  teamId: string; season: string; assistant: string; compliance: typeof complianceOptions[number];
};
type Organization = { id: string; name: string; pilot: typeof pilotOptions[number] };
export type TeamTools = {
  events: Event[];
  posts: Message[];
  games: Game[];
  drives: Drive[];
  reviews: TeamReview[];
  organizations: Organization[];
  vendors: { category: string; source: typeof sources[number] }[];
  ownDeals: OwnDeal[];
};

// All state is disposable. A coach name in a season plan never grants an account or a role.
export function initialTools(): TeamTools {
  return {
    events: [], posts: [], ownDeals: ownDealSamples.map(deal => ({ ...deal })),
    games: [
      { teamId: "owls", played: "2026-12-12", opponent: "Lynx", against: 18, lines: [
        { kidId: "mia", score: 12, second: 5, third: 3 },
        { kidId: "avery", score: 9, second: 4, third: 6 },
      ] },
      { teamId: "owls", played: "2026-12-19", opponent: "Foxes", against: 24, lines: [
        { kidId: "mia", score: 14, second: 6, third: 5 },
        { kidId: "avery", score: 8, second: 4, third: 5 },
      ] },
    ],
    drives: [
      { id: "owls-fall", teamId: "owls", name: "Fall drive", active: true, goalCents: 1500000,
        raisedCents: 842500, supporters: [{ kidId: "mia", name: "The Johnson Family" }, { kidId: "mia", name: "Anonymous" }] },
      { id: "hawks-winter", teamId: "hawks", name: "Winter drive", active: true, goalCents: 500000,
        raisedCents: 216000, supporters: [{ kidId: "mia", name: "A. Gray" }] },
      { id: "bears-winter", teamId: "bears", name: "Winter drive", active: true, goalCents: 800000,
        raisedCents: 314000, supporters: [{ kidId: "leo", name: "Coach Miller" }] },
    ],
    reviews: portalFixtures.teams.map(team => ({
      teamId: team.id, season: team.id === "bears" ? "Spring 2027" : "Winter 2026",
      assistant: "", compliance: "Needs review",
    })),
    organizations: portalFixtures.organizations.map(org => ({ id: org.id, name: org.name, pilot: "Pilot" })),
    vendors: categories.filter(category => category !== "Local deals")
      .map(category => ({ category, source: "Sample catalog" })),
  };
}

export function teamDirectory(tools: TeamTools): PortalDirectory {
  return {
    ...portalFixtures,
    teams: portalFixtures.teams.map(team => {
      const posts = tools.posts.filter(post => post.teamId === team.id);
      const messages = (announcement: boolean) => posts.filter(post => post.announcement === announcement)
        .map(post => post.author + " · " + post.message);
      return {
        ...team,
        activeDrives: tools.drives.filter(d => d.teamId === team.id && d.active).map(d => d.id),
        feed: [...messages(false), ...team.feed],
        announcements: [...messages(true), ...team.announcements],
        schedule: [...tools.events.filter(e => e.teamId === team.id), ...team.schedule],
      };
    }),
  };
}

export function familyDrives(access: PortalAccess, tools: TeamTools) {
  if (access.minor || !access.sections.includes("Fundraising")) return [];
  return tools.drives.flatMap(drive => {
    const team = access.teams.find(t => t.id === drive.teamId);
    if (!team || !drive.active) return [];
    return access.kids.filter(kid => kid.teamIds.includes(team.id)).map(kid => ({
      id: drive.id, name: drive.name, teamId: team.id, teamName: team.name, kidId: kid.id,
      goalCents: drive.goalCents, raisedCents: drive.raisedCents,
      share: "/?" + new URLSearchParams({ view: "board", drive: drive.id, kid: kid.id }),
      donors: drive.supporters.filter(donor => donor.kidId === kid.id).map(donor => donor.name),
    }));
  });
}

function statsEnabled(access: PortalAccess, teamId: string) {
  return !access.minor && access.teams.some(t => t.id === teamId && t.tabs.includes("Boss Stats"));
}

export function scorebook(access: PortalAccess, tools: TeamTools, teamId: string) {
  const team = portalFixtures.teams.find(t => t.id === teamId);
  if (!team || !statsEnabled(access, teamId)) return null;
  const columns = team.id === "bears" ? ["Runs", "Hits", "RBI"] : ["Points", "Assists", "Rebounds"];
  const games = tools.games.filter(g => g.teamId === team.id).sort((a, b) => b.played.localeCompare(a.played))
    .map(g => ({ ...g, scored: g.lines.reduce((sum, row) => sum + row.score, 0) }));
  const players = team.roster.map(row => {
    const name = portalFixtures.kids.find(k => k.id === row.kidId)!.name;
    const lines = games.flatMap(game => game.lines.filter(l => l.kidId === row.kidId));
    const totals = lines.reduce((sum, line) => ({
      score: sum.score + line.score, second: sum.second + line.second, third: sum.third + line.third,
    }), { score: 0, second: 0, third: 0 });
    return { name, kidId: row.kidId, number: row.number, played: lines.length, ...totals };
  });
  const wins = games.filter(g => g.scored > g.against).length;
  const draws = games.filter(g => g.scored === g.against).length;
  const losses = games.length - wins - draws;
  const scored = games.reduce((sum, game) => sum + game.scored, 0);
  const against = games.reduce((sum, game) => sum + game.against, 0);
  return { columns, players, games, wins, losses, draws, scored, against };
}

export function kidStats(access: PortalAccess, tools: TeamTools, kidId: string) {
  return access.teams.flatMap(team => {
    if (!canManageKid(access, kidId, team.id)) return [];
    const stats = scorebook(access, tools, team.id);
    const row = stats?.players.find(player => player.kidId === kidId);
    if (!stats || !row) return [];
    const values = [row.score, row.second, row.third];
    const summary = row.played ? [row.played + (row.played === 1 ? " game" : " games"),
      ...stats.columns.map((name, i) => values[i] + " " + name.toLowerCase())].join(" · ") : "No game results yet.";
    return [{ teamId: team.id, teamName: team.name, summary }];
  });
}

function csvCell(raw: string | number) {
  const text = String(raw).replace(/[\r\n]+/g, " ");
  const safe = /^[\s]*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function getStatsCsv(access: PortalAccess, tools: TeamTools, teamId: string): string | null {
  const stats = scorebook(access, tools, teamId);
  if (!stats) return null;
  const rows = [
    ["Date", "Opponent", "Team score", "Opponent score", "Player", "Games", ...stats.columns],
    ...stats.games.flatMap(g => g.lines.map(l => [
      g.played, g.opponent, g.scored, g.against, stats.players.find(p => p.kidId === l.kidId)!.name,
      1, l.score, l.second, l.third,
    ])),
    ...stats.players.map(p => [
      "Season", "", stats.scored, stats.against, p.name, p.played, p.score, p.second, p.third,
    ]),
  ];
  return rows.map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

function validDate(date: string) {
  return /^20\d\d-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date;
}

// Store an instant. The calendar and RSVP views format it in Central time.
const chicago = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Chicago", year: "numeric",
  month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
function centralTime(local: string) {
  if (!/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(local) || !validDate(local.slice(0, 10))) return null;
  for (const offset of ["-06:00", "-05:00"]) {
    const date = new Date(local + offset);
    if (Number.isFinite(date.getTime()) && chicago.format(date).replace(" ", "T") === local) return date.toISOString();
  }
  return null;
}

function saveGame(tools: TeamTools, team: PortalDirectory["teams"][number], data: FormData) {
  const played = value(data, "played");
  const opponent = value(data, "opponent");
  const num = (key: string) => /^\d{1,3}$/.test(value(data, key)) ? Number(value(data, key)) : NaN;
  const against = num("against");
  if (!validDate(played) || !opponent || opponent.length > 72 || !Number.isFinite(against) ||
      tools.games.length >= 200 || tools.games.some(g => g.teamId === team.id && g.played === played &&
        g.opponent.toLowerCase() === opponent.toLowerCase())) return false;
  const lines = team.roster.map(({ kidId }) => ({
    kidId, score: num("score-" + kidId), second: num("second-" + kidId), third: num("third-" + kidId),
  }));
  if (!lines.length || lines.some(l => !Number.isFinite(l.score + l.second + l.third))) return false;
  tools.games.push({ teamId: team.id, played, opponent, against, lines });
  return true;
}

function onlyFields(data: FormData, fields: string[]) {
  for (const [key, item] of data) {
    if ((key !== "action" && !fields.includes(key)) || typeof item !== "string" || data.getAll(key).length !== 1) return false;
  }
  return true;
}

function dealFields(data: FormData) {
  const name = value(data, "name");
  const saving = value(data, "saving");
  const category = categories.find(c => c === value(data, "category"));
  const city = value(data, "city");
  const local = category === "Local deals";
  if (!name || name.length > 60 || !saving || saving.length > 120 ||
      !category || (local && !city) || city.length > 60) return null;
  return { name, saving, category, online: !local, city: local ? city : "" };
}

// Only BOSS inventory is available here. A form can neither choose a source
// nor overwrite changes saved since the admin opened the editor.
function changeOwnDeal(deals: OwnDeal[], action: "tool-offer" | "tool-offer-edit" | "tool-offer-status", data: FormData) {
  const fields = ["name", "saving", "category", "city"];
  if (action === "tool-offer") {
    if (deals.length >= ownDealSamples.length + 50 || !onlyFields(data, fields)) return false;
    const details = dealFields(data);
    if (!details) return false;
    deals.unshift({ ...details, id: "own-" + randomUUID(), active: true, version: 1 });
    return true;
  }
  const deal = deals.find(d => d.id === value(data, "dealId"));
  if (!deal || String(deal.version) !== value(data, "version")) return false;
  if (action === "tool-offer-edit") {
    if (!onlyFields(data, ["dealId", "version", ...fields])) return false;
    const details = dealFields(data);
    if (!details) return false;
    Object.assign(deal, details);
  } else {
    if (!onlyFields(data, ["dealId", "version", "next"]) ||
        value(data, "next") !== (deal.active ? "pause" : "resume")) return false;
    deal.active = !deal.active;
  }
  deal.version++;
  return true;
}

function platformChange(tools: TeamTools, action: string, data: FormData) {
  const name = value(data, "name");
  switch (action) {
    case "tool-org": {
      if (!name || name.length > 72 || tools.organizations.length >= 50 ||
          tools.organizations.some(o => o.name.toLowerCase() === name.toLowerCase())) return false;
      tools.organizations.push({ name, id: randomUUID(), pilot: "Planning" });
      return true;
    }
    case "tool-pilot": {
      const org = tools.organizations.find(o => o.id === value(data, "orgId"));
      const pilot = pilotOptions.find(p => p === value(data, "pilot"));
      if (!org || !pilot) return false;
      org.pilot = pilot;
      return true;
    }
    case "tool-vendor": {
      if (!onlyFields(data, ["category", "source"])) return false;
      const vendor = tools.vendors.find(v => v.category === value(data, "category"));
      const source = sources.find(s => s === value(data, "source"));
      if (!vendor || !source || vendor.category === "Local deals") return false;
      vendor.source = source;
      return true;
    }
    case "tool-offer":
    case "tool-offer-edit":
    case "tool-offer-status":
      return changeOwnDeal(tools.ownDeals, action, data);
    default: return false;
  }
}

// Reuse only the server-computed role and team grants. No form supplies a role or an author.
export function changeTeamTools(access: PortalAccess, tools: TeamTools, data: FormData): boolean {
  const action = value(data, "action");
  if (access.minor && action !== "tool-message") return false;
  const teamId = value(data, "teamId");
  const team = portalFixtures.teams.find(t => t.id === teamId);
  if (action === "tool-review") {
    const authorized = access.staff.some(scope => (scope.role === "school-admin" || scope.role === "org-admin")
      && scope.teams.some(t => t.id === teamId));
    const row = tools.reviews.find(review => review.teamId === teamId);
    const season = value(data, "season");
    const assistant = value(data, "assistant");
    const compliance = complianceOptions.find(o => o === value(data, "compliance"));
    if (!authorized || !team || !row || !season || season.length > 50 || !compliance ||
        data.getAll("assistant").length !== 1 || assistant.length > 70) return false;
    Object.assign(row, { season, assistant, compliance });
    return true;
  }
  if (!team) {
    return !data.has("teamId") && access.staff.some(s => s.role === "platform-admin" && s.scopeId === "eagle-vision")
      && platformChange(tools, action, data);
  }
  const link = access.teams.find(t => t.id === teamId);
  if (!link) return false;
  const coach = link.role === "coach";
  switch (action) {
    case "tool-message":
    case "tool-announce": {
      const message = value(data, "message");
      const announcement = action === "tool-announce";
      if (!link.tabs.includes("Boss Engage") || (announcement && !coach && link.role !== "team-admin") ||
          !message || message.length > 600 || tools.posts.length >= 300) return false;
      tools.posts.unshift({ teamId, author: access.name, message, announcement });
      return true;
    }
    case "tool-event": {
      const title = value(data, "title");
      const location = value(data, "location");
      const starts = centralTime(value(data, "starts"));
      if (!coach || !starts || !title || title.length > 90 || !location || location.length > 100 ||
          tools.events.length >= 200) return false;
      tools.events.push({ id: randomUUID(), teamId, title, location, starts });
      return true;
    }
    case "tool-score":
      return coach && statsEnabled(access, team.id) && saveGame(tools, team, data);
    case "tool-drive": {
      const name = value(data, "name");
      const goal = value(data, "goal");
      if (!coach || !name || name.length > 75 || !/^\d{1,7}(\.\d{1,2})?$/.test(goal) ||
          Number(goal) <= 0 || tools.drives.length >= 100 ||
          tools.drives.some(d => d.teamId === team.id && d.name.toLowerCase() === name.toLowerCase())) return false;
      tools.drives.push({ teamId, id: randomUUID(), active: true, goalCents: Math.round(Number(goal) * 100),
        raisedCents: 0, name, supporters: [] });
      return true;
    }
    case "tool-drive-status": {
      const drive = tools.drives.find(d => d.teamId === team.id && d.id === value(data, "drive"));
      const next = value(data, "next");
      if (!coach || !drive || !["start", "pause"].includes(next)) return false;
      drive.active = next === "start";
      return true;
    }
    default: return false;
  }
}
