import type { Database } from "../supabase/database.types";
import type { CommunicationData } from "../communications/contracts";
import { uuid as isUuid } from "../communications/input";
import { enrollmentAgeYears } from "./age";

const uuid = (value: unknown) => isUuid(value) && value === value.toLowerCase();

type Guardian = Database["public"]["Tables"]["guardian_relationships"]["Row"];

// Build this context from the current canonical enrollment and verified relationship
// on every operation. Neither an imported contact nor a session claim suffices.
export type EnrollmentContext = Readonly<{
  source: "import" | "enrollment";
  organizationId: string;
  teamId: string;
  participantId: string;
  personId: string;
  birthDate: string | null;
  currentMembership: boolean;
  guardian: Pick<Guardian, "id" | "guardian_person_id" | "dependent_person_id" | "authority_status" |
    "starts_at" | "ends_at" | "verified_at" | "updated_at" | "can_register" | "can_receive_communications"> | null;
  quarantined: boolean;
  canControlEmail: boolean;
  verifiedParentCanSign: boolean;
}>;

type AgeRule = Readonly<{ minimumAge: number; approvalId: string }>;
export type YouthPolicy = Readonly<{
  organizationId: string;
  privacyReviewId: string;
  email?: AgeRule;
  player?: AgeRule & {
    communicationsReviewId: string;
    visibility: "copy-parent";
    escalationStaffId: string;
    retentionDays: number;
  };
}>;

type Choice = "allow" | "deny" | "withdraw";
type Purpose = "email" | "player";
type SignOff = Readonly<{
  id: string;
  organizationId: string;
  teamId: string;
  participantId: string;
  personId: string;
  relationshipId: string;
  guardianId: string;
  relationshipRevision: string;
  purpose: Purpose;
  approvalId: string;
  privacyReviewId: string;
  choice: Choice;
  at: number;
}>;

type GroupContext = Readonly<{
  kind: "group" | "direct";
  organizationId: string;
  teamId: string;
  features: CommunicationData["features"];
  currentGroupMembers: readonly string[];
}>;

function validMinimum(value: number) {
  return Number.isInteger(value) && value > 0 && value <= 99;
}

function reviewedPlayerRules(policy: YouthPolicy, today: Date) {
  const rules = policy.player;
  if (!rules || rules.visibility !== "copy-parent" || !uuid(rules.communicationsReviewId) ||
    !uuid(rules.escalationStaffId) || !Number.isSafeInteger(rules.retentionDays) || rules.retentionDays <= 0) return null;
  const end = new Date(today.getTime() + rules.retentionDays * 86_400_000);
  return Number.isFinite(end.getTime()) ? {
    escalationStaffId: rules.escalationStaffId, retentionEndsAt: end.toISOString(),
  } : null;
}

function currentGuardian(context: EnrollmentContext, purpose: Purpose, at: number) {
  const link = context.guardian;
  if (context.source !== "enrollment" || context.currentMembership !== true || context.quarantined !== false ||
    !uuid(context.organizationId) || !uuid(context.teamId) || !uuid(context.participantId) || !uuid(context.personId) ||
    !link || !uuid(link.id) || !uuid(link.guardian_person_id) || link.guardian_person_id === context.personId ||
    link.dependent_person_id !== context.personId || link.authority_status !== "active" ||
    !link.verified_at || !(Date.parse(link.verified_at) <= at && Date.parse(link.starts_at) <= at &&
      Date.parse(link.updated_at) <= at && (link.ends_at === null || Date.parse(link.ends_at) > at))) return null;
  if (purpose === "email" && link.can_register === true && context.canControlEmail === true) return link;
  if (purpose === "player" && link.can_receive_communications === true && context.verifiedParentCanSign === true) return link;
  return null;
}

// No policy, thresholds or release approvals are configured in the product.
export function participantControls() {
  return controls(null);
}

// Local evaluation only. This cannot create accounts, send mail, or grant a session.
export function rehearseParticipantControls(policy: YouthPolicy) {
  return controls(structuredClone(policy));
}

function controls(policy: YouthPolicy | null) {
  const history: SignOff[] = [];
  const current = new Map<string, SignOff>();
  const seen = new Set<string>();

  function scope(context: EnrollmentContext, purpose: Purpose, today: Date) {
    const guardian = currentGuardian(context, purpose, today.getTime());
    const rule = policy?.[purpose];
    if (!guardian || !policy || policy.organizationId !== context.organizationId || !uuid(policy.privacyReviewId) ||
      !rule || !uuid(rule.approvalId) || !validMinimum(rule.minimumAge)) return null;
    const age = enrollmentAgeYears(context.birthDate ?? "", today);
    if (age === undefined || age < rule.minimumAge || (purpose === "player" && age < 14)) return null;
    const playerRules = purpose === "player" ? reviewedPlayerRules(policy, today) : null;
    if (purpose === "player" && !playerRules) return null;
    const key = [context.organizationId, context.teamId, context.participantId, context.personId, purpose].join("/");
    return { guardian, rule, key, age, playerRules, privacyReviewId: policy.privacyReviewId };
  }

  function decide(context: EnrollmentContext, actorId: string, today: Date, input: {
    id: string; purpose: Purpose; choice: Choice;
  }) {
    const { purpose, id, choice } = input;
    if (!uuid(id) || seen.has(id) || (choice !== "allow" && choice !== "deny" && choice !== "withdraw")) return false;
    const data = scope(context, purpose, today);
    if (!data || data.guardian.guardian_person_id !== actorId) return false;
    const previous = current.get(data.key);
    if ((previous && previous.at > today.getTime()) ||
      (choice === "withdraw" && previous?.choice !== "allow")) return false;
    const entry: SignOff = Object.freeze({
      id, purpose, choice, at: today.getTime(), guardianId: actorId, relationshipId: data.guardian.id,
      organizationId: context.organizationId, teamId: context.teamId, participantId: context.participantId,
      personId: context.personId, relationshipRevision: data.guardian.updated_at,
      approvalId: data.rule.approvalId, privacyReviewId: data.privacyReviewId,
    });
    history.push(entry);
    current.set(data.key, entry);
    seen.add(id);
    return true;
  }

  function signed(context: EnrollmentContext, purpose: Purpose, today: Date) {
    const data = scope(context, purpose, today);
    if (!data) return null;
    const entry = current.get(data.key);
    if (entry?.choice !== "allow" || entry.at > today.getTime() ||
      entry.guardianId !== data.guardian.guardian_person_id || entry.relationshipId !== data.guardian.id ||
      entry.relationshipRevision !== data.guardian.updated_at || entry.approvalId !== data.rule.approvalId ||
      entry.privacyReviewId !== data.privacyReviewId) return null;
    return { age: data.age, parentId: entry.guardianId, playerRules: data.playerRules };
  }

  function playerAccess(context: EnrollmentContext, group: GroupContext, today: Date) {
    const signature = signed(context, "player", today);
    const features = group.features;
    const minimum = features.minimum_participant_age;
    if (!signature?.playerRules || group.kind !== "group" || !Array.isArray(group.currentGroupMembers) ||
      group.organizationId !== context.organizationId || group.teamId !== context.teamId ||
      features.communications !== true || features.participant_messaging !== true ||
      features.guardian_visibility !== true || (signature.age < 18 && features.minor_groups !== true) ||
      typeof minimum !== "number" || !validMinimum(minimum) || signature.age < minimum ||
      !group.currentGroupMembers.includes(context.personId) || !group.currentGroupMembers.includes(signature.parentId)) return null;
    return {
      groupOnly: true, directMessages: false, copiedParentId: signature.parentId,
      ...signature.playerRules,
    } as const;
  }

  return {
    decide, playerAccess,
    emailEligible: (context: EnrollmentContext, today: Date) => !!signed(context, "email", today),
    audit: () => Object.freeze(history.slice()),
  };
}
