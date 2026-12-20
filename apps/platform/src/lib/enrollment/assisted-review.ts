import { randomInt, timingSafeEqual } from "node:crypto";
import { uuid as isUuid } from "../communications/input";

// Canonical IDs keep case changes from bypassing separation of duties.
const uuid = (value: unknown) => isUuid(value) && value === value.toLowerCase();

// Private references identify immutable submissions. Contact values, corrections,
// verification codes and supporting documents never enter the audit projection.
type CaseRequest = Readonly<{
  id: string;
  organizationId: string;
  personId: string;
} & (
  | { kind: "phone"; contactRevisionId: string }
  | { kind: "correction"; proposalId: string; identityRevisionId: string }
)>;

// Resolve from the current session and scoped staff privileges on every step.
// A request body, household membership or phone match cannot supply authority.
export type ReviewActor = Readonly<{
  personId: string;
  organizationId: string;
  verified: boolean;
  grants: readonly ("phone.assist" | "phone.review" | "correction.request" | "correction.review")[];
}>;

type ReviewEvent = Readonly<{
  requestId: string;
  organizationId: string;
  subjectId: string;
  kind: CaseRequest["kind"];
  revisionId: string;
  proposalId: string | null;
  actorId: string;
  at: number;
  action: "requested" | "challenged" | "verified" | "challenge_failed" | "expired" |
    "reviewed" | "approved" | "denied" | "blocked";
  evidenceId: string | null;
}>;

type ReviewStep =
  | { action: "challenge" }
  | { action: "verify"; code: string }
  | { action: "review"; evidenceId: string }
  | { action: "approve" | "deny"; decisionId: string; revisionId: string };

type Rehearsal = {
  phone?: {
    lifetimeMs: number;
    // Stand-in for a private challenge delivered to the bound contact.
    localInbox: (contactRevisionId: string, code: string) => void;
  };
  corrections?: boolean;
};

// Neither process has an approved release. The live entry point accepts no
// flags, and the local rehearsal below cannot provision or edit an identity.
export function assistedEnrollment() {
  return reviewQueue({});
}

export function rehearseAssistedEnrollment(settings: Rehearsal) {
  return reviewQueue(settings);
}

function reviewQueue(settings: Rehearsal) {
  type Case = {
    request: CaseRequest;
    requester: string;
    reviewer?: string;
    state: ReviewEvent["action"];
    lastAt: number;
    challenge?: { code: string; expiresAt: number };
  };
  const cases = new Map<string, Case>();
  const events: ReviewEvent[] = [];

  function record(item: Case, actor: ReviewActor, at: number, action: ReviewEvent["action"], evidenceId: string | null = null) {
    const request = item.request;
    events.push(Object.freeze({
      requestId: request.id, organizationId: request.organizationId, subjectId: request.personId,
      revisionId: request.kind === "phone" ? request.contactRevisionId : request.identityRevisionId,
      proposalId: request.kind === "correction" ? request.proposalId : null, kind: request.kind,
      actorId: actor.personId, at, action, evidenceId,
    }));
    if (action !== "blocked") {
      item.state = action;
      item.lastAt = at;
    }
    return action;
  }

  function authorized(actor: ReviewActor, request: CaseRequest) {
    return actor.verified === true && uuid(actor.personId) && actor.organizationId === request.organizationId;
  }

  function request(input: CaseRequest, actor: ReviewActor, at: number) {
    if (!uuid(input.id) || !uuid(input.personId) || !uuid(input.organizationId) ||
      !Number.isSafeInteger(at) || !uuid(actor.personId)) return "blocked";
    const existing = cases.get(input.id);
    if (existing) return record(existing, actor, at, "blocked");
    if (input.kind === "phone") {
      if (!settings.phone) return "disabled";
      if (Object.keys(input).length !== 5 || !uuid(input.contactRevisionId)) return "blocked";
    } else if (input.kind === "correction") {
      if (settings.corrections !== true) return "disabled";
      if (Object.keys(input).length !== 6 || !uuid(input.proposalId) || !uuid(input.identityRevisionId)) return "blocked";
    } else return "blocked";
    const item: Case = {
      request: Object.freeze({ ...input }), requester: actor.personId, state: "requested", lastAt: at,
    };
    if (!authorized(actor, input) || (input.kind === "phone"
      ? actor.personId === input.personId || !actor.grants.includes("phone.assist")
      : actor.personId !== input.personId && !actor.grants.includes("correction.request"))) {
      return record(item, actor, at, "blocked");
    }
    cases.set(input.id, item);
    return record(item, actor, at, "requested");
  }

  function advance(id: string, actor: ReviewActor, at: number, step: ReviewStep) {
    const item = cases.get(id);
    if (!item || !uuid(actor.personId) || !Number.isSafeInteger(at)) return "blocked";
    const { request, state } = item;
    const blocked = () => record(item, actor, at, "blocked");
    if (!authorized(actor, request) || at < item.lastAt || actor.personId === request.personId) return blocked();
    if (step.action === "challenge" || step.action === "verify") {
      const phone = settings.phone;
      if (request.kind !== "phone" || !phone || !actor.grants.includes("phone.assist") ||
        actor.personId !== item.requester) return blocked();
      if (step.action === "challenge") {
        const expiresAt = at + phone.lifetimeMs;
        if (state !== "requested" || !Number.isSafeInteger(expiresAt) || expiresAt <= at) return blocked();
        const code = randomInt(1_000_000).toString().padStart(6, "0");
        item.challenge = { code, expiresAt };
        record(item, actor, at, "challenged");
        try {
          phone.localInbox(request.contactRevisionId, code);
          return "challenged";
        } catch {
          item.challenge = undefined;
          return record(item, actor, at, "challenge_failed");
        }
      }
      const challenge = item.challenge;
      if (state !== "challenged" || !challenge) return blocked();
      item.challenge = undefined;
      if (at >= challenge.expiresAt) return record(item, actor, at, "expired");
      const matches = typeof step.code === "string" && /^\d{6}$/.test(step.code) &&
        timingSafeEqual(Buffer.from(step.code), Buffer.from(challenge.code));
      return record(item, actor, at, matches ? "verified" : "challenge_failed");
    }

    const grant = request.kind === "phone" ? "phone.review" : "correction.review";
    if (!actor.grants.includes(grant) || actor.personId === item.requester) return blocked();
    if (step.action === "review") {
      if (state !== (request.kind === "phone" ? "verified" : "requested") || !uuid(step.evidenceId)) return blocked();
      item.reviewer = actor.personId;
      return record(item, actor, at, "reviewed", step.evidenceId);
    }
    const current = request.kind === "phone" ? request.contactRevisionId : request.identityRevisionId;
    if (state !== "reviewed" || actor.personId !== item.reviewer || !uuid(step.decisionId) ||
      step.revisionId !== current || (step.action !== "approve" && step.action !== "deny")) return blocked();
    return record(item, actor, at, step.action === "approve" ? "approved" : "denied", step.decisionId);
  }

  return { request, advance, audit: () => Object.freeze(events.slice()) };
}
