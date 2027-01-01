import { isRecord, uuid } from "../communications/input";

export type RosterChoice = { id: string; label: string; readOnly?: boolean; unit?: string; organization?: string; organizationId?: string };
export type RosterMember = RosterChoice & { jersey: string; position: string };
export type RosterReview = RosterMember & {
  operation: "add" | "correct" | "transfer";
  state: "pending" | "approved" | "rejected";
  source: string;
  reference: string;
  duplicate: boolean;
  ageKnown: boolean;
  importedContactId: string | null;
};

export type RosterData = {
  organizations: RosterChoice[];
  teams: RosterChoice[];
  targets: RosterChoice[];
  members: RosterMember[];
  proposals: RosterReview[];
  hasMore: boolean;
};

type Query = Record<string, string | string[] | undefined>;
export function parseRosterSelection(query: Query) {
  const organization = uuid(query.org) ? query.org : null;
  const team = organization && uuid(query.team) ? query.team : null;
  const page = typeof query.page === "string" && /^\d{1,3}$/.test(query.page) ? Number(query.page) : 0;
  return { organization, team, page: page <= 200 ? page : 0 };
}

function rows<T>(value: unknown, limit: number, project: (row: Record<string, unknown>) => T | null): T[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, limit).flatMap(row => {
    const projected = isRecord(row) ? project(row) : null;
    return projected ? [projected] : [];
  });
}

function label(value: unknown, max = 200) {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function choice(row: Record<string, unknown>): RosterChoice | null {
  return uuid(row.id) && typeof row.label === "string" ? {
    id: row.id, label: label(row.label),
    ...(row.read_only === true ? { readOnly: true } : {}),
    ...(typeof row.unit === "string" ? { unit: label(row.unit) } : {}),
    ...(typeof row.organization === "string" ? { organization: label(row.organization) } : {}),
    ...(uuid(row.organization_id) ? { organizationId: row.organization_id } : {}),
  } : null;
}

function member(row: Record<string, unknown>): RosterMember | null {
  const item = choice(row);
  return item ? { ...item, jersey: label(row.jersey_number, 30), position: label(row.position_label, 80) } : null;
}

function review(row: Record<string, unknown>): RosterReview | null {
  const entry = member(row);
  const { operation, state } = row;
  if (!entry || (operation !== "add" && operation !== "correct" && operation !== "transfer") ||
    (state !== "pending" && state !== "approved" && state !== "rejected")) return null;
  return {
    ...entry, operation, state, source: label(row.source), reference: label(row.import_reference, 64),
    duplicate: row.duplicate_detected === true, ageKnown: row.age_known === true,
    importedContactId: uuid(row.imported_contact_id) ? row.imported_contact_id : null,
  };
}

export function projectRosterData(value: unknown): RosterData | null {
  if (!isRecord(value) || !Array.isArray(value.organizations) || !Array.isArray(value.teams) || !Array.isArray(value.targets) ||
    !Array.isArray(value.members) || !Array.isArray(value.proposals)) return null;
  return {
    organizations: rows(value.organizations, 150, choice), teams: rows(value.teams, 150, choice),
    targets: rows(value.targets, 300, choice), members: rows(value.members, 50, member),
    proposals: rows(value.proposals, 50, review), hasMore: value.members.length > 50 || value.proposals.length > 50,
  };
}
