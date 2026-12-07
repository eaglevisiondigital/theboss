import { isRecord, uuid } from "@/lib/communications/input";

export const familyViewersPath = "/app/families/viewers";
export const followTeamsPath = "/app/teams/following";
export const familyAccessActionPath = familyViewersPath + "/update";

export type ViewerCommand =
  | { p_action: "read" }
  | { p_action: "issue"; p_subject: string; p_recipient: string }
  | { p_action: "accept" | "revoke" | "schedule"; p_invitation: string };
export type TeamCommand =
  | { p_action: "read" }
  | { p_action: "follow" | "unfollow" | "gear"; p_team: string };

type RpcResult = Promise<{ data: unknown; error: { code: string } | null }>;
export type FamilyAccessRpc = {
  rpc(name: "boss_engage_family_viewers", command: ViewerCommand): RpcResult;
  rpc(name: "boss_engage_team_follow", command: TeamCommand): RpcResult;
};

type AccessMutation = { kind: "viewers"; command: ViewerCommand } | { kind: "teams"; command: TeamCommand };

export function parseFamilyAccessMutation(form: URLSearchParams | null): AccessMutation | null {
  if (!form || form.getAll("action").length !== 1) return null;
  const action = form.get("action");
  if (action === "issue" && form.size === 3) {
    const subject = form.get("subject");
    const recipient = form.get("recipient");
    return uuid(subject) && uuid(recipient) && subject !== recipient
      ? { kind: "viewers", command: { p_action: action, p_subject: subject, p_recipient: recipient } } : null;
  }
  if (form.size !== 2) return null;
  if (action === "accept" || action === "revoke") {
    const invitation = form.get("invitation");
    return uuid(invitation) ? { kind: "viewers", command: { p_action: action, p_invitation: invitation } } : null;
  }
  if (action === "follow" || action === "unfollow") {
    const team = form.get("team");
    return uuid(team) ? { kind: "teams", command: { p_action: action, p_team: team } } : null;
  }
  return null;
}

type ViewerKind = "family" | "grandparent";
type ViewerStatus = "pending" | "accepted" | "revoked" | "expired";
export type HouseholdViewers = {
  subjects: { id: string; name: string; household: string; recipients: { id: string; name: string; kind: ViewerKind }[] }[];
  invitations: { id: string; household: string; subject: string; recipient: string; kind: ViewerKind;
    status: ViewerStatus; issuedByMe: boolean; expiresAt?: string }[];
};
export type ViewerEvent = { title: string; team: string; starts: string; ends: string; status: string };
export type FollowTeam = { id: string; name: string; followed: boolean };

function label(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value : fallback;
}

export function decodeHouseholdViewers(value: unknown): HouseholdViewers | null {
  if (!isRecord(value) || !Array.isArray(value.subjects) || !Array.isArray(value.invitations)) return null;
  const subjects: HouseholdViewers["subjects"] = [];
  const invitations: HouseholdViewers["invitations"] = [];
  for (const row of value.subjects) {
    if (!isRecord(row) || !uuid(row.id) || !Array.isArray(row.recipients)) return null;
    const recipients: HouseholdViewers["subjects"][number]["recipients"] = [];
    for (const recipient of row.recipients) {
      if (!isRecord(recipient) || !uuid(recipient.id) || (recipient.kind !== "family" && recipient.kind !== "grandparent")) return null;
      recipients.push({ id: recipient.id, name: label(recipient.name, "Household member"), kind: recipient.kind });
    }
    subjects.push({ id: row.id, name: label(row.name, "Dependent"), household: label(row.household, "Household"), recipients });
  }
  for (const row of value.invitations) {
    if (!isRecord(row) || !uuid(row.id) || typeof row.issued_by_me !== "boolean" ||
      (row.kind !== "family" && row.kind !== "grandparent") ||
      (row.status !== "pending" && row.status !== "accepted" && row.status !== "revoked" && row.status !== "expired")) return null;
    const expiresAt = typeof row.expires_at === "string" && Number.isFinite(Date.parse(row.expires_at)) ? row.expires_at : undefined;
    if (row.status === "pending" && !expiresAt) return null;
    invitations.push({ id: row.id, household: label(row.household, "Household"), subject: label(row.subject, "Dependent"),
      recipient: label(row.recipient, "Household member"), issuedByMe: row.issued_by_me, kind: row.kind, status: row.status,
      ...(row.status === "pending" && expiresAt ? { expiresAt } : {}) });
  }
  return { subjects, invitations };
}

export function decodeViewerSchedule(value: unknown): ViewerEvent[] | null {
  if (!isRecord(value) || !Array.isArray(value.events)) return null;
  const events: ViewerEvent[] = [];
  for (const row of value.events) {
    if (!isRecord(row) || typeof row.title !== "string" || typeof row.team !== "string" ||
      typeof row.starts !== "string" || typeof row.ends !== "string" || typeof row.status !== "string" ||
      !Number.isFinite(Date.parse(row.starts)) || !Number.isFinite(Date.parse(row.ends))) return null;
    events.push({ title: row.title, team: row.team, starts: row.starts, ends: row.ends, status: row.status });
  }
  return events;
}

export function decodeFollowTeams(value: unknown): FollowTeam[] | null {
  if (!isRecord(value) || !Array.isArray(value.teams)) return null;
  const teams: FollowTeam[] = [];
  for (const row of value.teams) {
    if (!isRecord(row) || !uuid(row.id) || typeof row.name !== "string" || typeof row.followed !== "boolean") return null;
    teams.push({ id: row.id, name: row.name, followed: row.followed });
  }
  return teams;
}
