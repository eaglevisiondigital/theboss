import type { AttendanceResponse } from "../attendance/contracts";
import { activeDiscount, type DiscountGrant } from "./bucks";

type Named = { id: string; name: string };
type Person = Named & {
  active: boolean;
  minor: boolean;
  tags: readonly ("parent" | "platform-admin" | "eagle-vision")[];
};
type TeamRole = "parent" | "player" | "coach" | "team-admin";
type TeamAction = "registration" | "offline" | "release" | "documents" | "funds";
type TeamEvent = { id: string; title: string; starts: string; location: string };
type Team = Named & {
  organizationId: string;
  schoolId: string;
  activeDrives?: readonly string[];
  stats: boolean;
  staff: readonly {
    personId: string;
    role: "coach" | "team-admin";
    actions: readonly Exclude<TeamAction, "funds">[];
  }[];
  contactRoles: readonly TeamRole[];
  roster: readonly { kidId: string; number: string; contact: string }[];
  feed: readonly string[];
  announcements: readonly string[];
  schedule: readonly TeamEvent[];
};

// Server input only. Links, role assignments and rosters are the current, verified
// records. Never hydrate this from form fields, a URL or editable account metadata.
export type PortalDirectory = {
  people: readonly Person[];
  kids: readonly (Named & { personId?: string })[];
  households: readonly {
    id: string;
    guardians: readonly { personId: string; kidId: string }[];
    servingSpouses: readonly { personId: string; spouseId: string }[];
  }[];
  schools: readonly (Named & { admins: readonly string[]; stats: boolean })[];
  organizations: readonly (Named & { admins: readonly string[] })[];
  teams: readonly Team[];
  grants: readonly DiscountGrant[];
};

export type PortalSection = "My BOSS" | "Family Hub" | "My Teams" | "Kids" | "Boss Bucks Discounts" | "My Funds" | "Fundraising";
export type TeamTab = "Team home" | "Schedule" | "Roster" | "Boss Engage" | "Boss Stats" | "Team funds";
type TeamLink = Named & { organizationId: string; role: TeamRole; tabs: TeamTab[]; actions: TeamAction[] };
type StaffScope = {
  role: "coach" | "school-admin" | "org-admin" | "platform-admin";
  scopeId: string;
  name: string;
  teams: Named[];
  tools: ("Vendor configuration" | "Discount catalog")[];
};

export type PortalAccess = {
  personId: string;
  name: string;
  minor: boolean;
  sections: PortalSection[];
  kids: (Named & { householdId: string; teamIds: string[] })[];
  teams: TeamLink[];
  staff: StaffScope[];
};

function named({ id, name }: Named): Named {
  return { id, name };
}

function familyKids(directory: PortalDirectory, person: Person): PortalAccess["kids"] {
  if (person.minor || !person.tags.includes("parent")) return [];
  return directory.kids.flatMap(kid => {
    const households = directory.households.filter(h => h.guardians.some(link =>
      link.personId === person.id && link.kidId === kid.id));
    // An ambiguous household cannot authorize a charge against a family balance.
    if (households.length !== 1) return [];
    const teamIds = directory.teams.filter(team => team.roster.some(r => r.kidId === kid.id)).map(team => team.id);
    return [{ ...named(kid), householdId: households[0].id, teamIds }];
  });
}

function teamLinks(directory: PortalDirectory, person: Person, kids: PortalAccess["kids"]): TeamLink[] {
  return directory.teams.flatMap<TeamLink>(team => {
    const base = { ...named(team), organizationId: team.organizationId };
    const tabs: TeamTab[] = ["Team home", "Schedule"];
    if (person.minor) {
      const player = directory.kids.find(kid => kid.personId === person.id);
      if (!player || !team.roster.some(r => r.kidId === player.id)) return [];
      tabs.push("Boss Engage");
      return [{ ...base, role: "player" as const, tabs, actions: [] }];
    }

    const grant = team.staff.find(s => s.personId === person.id && (s.role === "coach" || s.role === "team-admin"));
    if (!grant && !kids.some(kid => kid.teamIds.includes(team.id))) return [];
    const actions: TeamAction[] = [];
    tabs.push("Roster", "Boss Engage");
    if (team.stats === true || directory.schools.some(school => school.id === team.schoolId && school.stats === true)) {
      tabs.push("Boss Stats");
    }
    if (grant) {
      tabs.push("Team funds");
      actions.push("funds", ...grant.actions.filter(action => action !== "offline" || grant.role === "team-admin"));
    }
    return [{ ...base, role: grant?.role ?? "parent", tabs, actions }];
  });
}

function staffScopes(directory: PortalDirectory, person: Person, teams: TeamLink[]): StaffScope[] {
  if (person.minor) return [];
  const scopes: StaffScope[] = [];
  const coaching = teams.filter(team => team.role === "coach");
  if (coaching.length) {
    scopes.push({ role: "coach", scopeId: person.id, name: person.name, teams: coaching.map(named), tools: [] });
  }
  for (const school of directory.schools) {
    if (school.admins.includes(person.id)) {
      const teams = directory.teams.filter(team => team.schoolId === school.id).map(named);
      scopes.push({ role: "school-admin", scopeId: school.id, name: school.name, teams, tools: [] });
    }
  }
  for (const org of directory.organizations) {
    if (org.admins.includes(person.id)) {
      const teams = directory.teams.filter(team => team.organizationId === org.id).map(named);
      scopes.push({ role: "org-admin", scopeId: org.id, name: org.name, teams, tools: [] });
    }
  }
  if (person.tags.includes("eagle-vision") && person.tags.includes("platform-admin")) {
    scopes.push({ role: "platform-admin", scopeId: "eagle-vision", name: "Eagle Vision", teams: [],
      tools: ["Vendor configuration", "Discount catalog"] });
  }
  return scopes;
}

export function portalAccess(directory: PortalDirectory, personId: string, now: Date): PortalAccess | null {
  if (!personId || !Number.isFinite(now.getTime())) return null;
  // A link cannot establish authority if its scope or subject is ambiguous.
  for (const rows of [directory.teams, directory.kids, directory.households, directory.schools, directory.organizations]) {
    if (new Set(rows.map(row => row.id)).size !== rows.length) return null;
  }
  if (directory.kids.filter(kid => kid.personId === personId).length > 1) return null;
  const records = directory.people.filter(p => p.id === personId);
  const person = records[0];
  if (records.length !== 1 || person.active !== true || typeof person.minor !== "boolean") return null;
  const kids = familyKids(directory, person);
  const teams = teamLinks(directory, person, kids);
  const sections: PortalSection[] = [];
  if (!person.minor) {
    sections.push("My BOSS");
    const servingSpouse = directory.households.some(h => h.servingSpouses.some(link =>
      link.personId === person.id && link.spouseId !== person.id &&
      directory.people.some(p => p.id === link.spouseId && p.minor === false && p.active === true)));
    if (kids.length || servingSpouse) sections.push("Family Hub");
  }
  if (teams.length) sections.push("My Teams");
  if (kids.length) sections.push("Kids");
  if (!person.minor && activeDiscount(person.id, directory.grants, now.toISOString())) sections.push("Boss Bucks Discounts");
  if (kids.length) sections.push("My Funds");
  if (directory.teams.some(team => team.activeDrives?.length &&
      kids.some(kid => kid.teamIds.includes(team.id)))) sections.push("Fundraising");
  return { personId, name: person.name, minor: person.minor, sections, kids, teams, staff: staffScopes(directory, person, teams) };
}

export function canManageTeam(access: PortalAccess | null, teamId: string, action: TeamAction): boolean {
  return access?.minor === false && access.teams.some(team => team.id === teamId && team.actions.includes(action));
}

export function canManageKid(access: PortalAccess | null, kidId: string, teamId: string): boolean {
  return access?.minor === false && access.kids.some(kid => kid.id === kidId && kid.teamIds.includes(teamId));
}

export type PortalRsvp = {
  teamId: string;
  eventId: string;
  subjectId: string;
  status: Extract<AttendanceResponse["status"], "attending" | "not_attending" | "maybe">;
};

export function teamDashboard(directory: PortalDirectory, personId: string, teamId: string, now: Date,
  responses: readonly PortalRsvp[] = []) {
  const access = portalAccess(directory, personId, now);
  const link = access?.teams.find(item => item.id === teamId);
  const team = directory.teams.find(item => item.id === teamId);
  if (!access || !link || !team) return null;

  const subjects = access.kids.filter(kid => kid.teamIds.includes(teamId)).map(named);
  if (link.role === "coach" || link.role === "team-admin") subjects.push({ id: personId, name: access.name });
  const schedule = team.schedule.filter(event => Number.isFinite(Date.parse(event.starts)))
    .map(({ id, title, starts, location }) => ({ id, title, starts, location }))
    .sort((a, b) => Date.parse(a.starts) - Date.parse(b.starts));
  const nextEvent = schedule.find(event => Date.parse(event.starts) > now.getTime()) ?? null;
  const roster = link.tabs.includes("Roster") ? team.roster.flatMap(row => {
    const kid = directory.kids.find(kid => kid.id === row.kidId);
    if (!kid) return [];
    const contact = team.contactRoles.includes(link.role) ? { contact: row.contact } : {};
    return [{ name: kid.name, number: row.number, ...contact }];
  }) : undefined;
  const rsvp = nextEvent && subjects.length ? subjects.map(subject => ({
    ...subject,
    status: responses.find(r => r.teamId === team.id && r.eventId === nextEvent.id && r.subjectId === subject.id)?.status ?? null,
  })) : undefined;
  return { ...link, feed: [...team.feed], announcements: [...team.announcements], schedule, nextEvent,
    ...(roster ? { roster } : {}), ...(rsvp ? { rsvp } : {}) };
}

// Replace only this subject's reply for this team's next event. Recheck links on
// each write so a stale page cannot submit after a player changes teams.
export function recordRsvp(directory: PortalDirectory, personId: string, input: PortalRsvp, now: Date,
  responses: readonly PortalRsvp[] = []): PortalRsvp[] | null {
  const { teamId, eventId, subjectId, status } = input;
  if (status !== "attending" && status !== "not_attending" && status !== "maybe") return null;
  const dashboard = teamDashboard(directory, personId, teamId, now);
  if (!dashboard?.nextEvent || dashboard.nextEvent.id !== eventId || !dashboard.rsvp?.some(s => s.id === subjectId)) return null;
  return [...responses.filter(r => r.teamId !== teamId || r.eventId !== eventId || r.subjectId !== subjectId),
    { teamId, eventId, subjectId, status }];
}
