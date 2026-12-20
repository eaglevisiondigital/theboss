import { parsePaymentCommand, uuid } from "./input";
import { fundsHold } from "./readiness";

// Current private records, separate from the signed consent command.
type PlanAuthority = Readonly<{
  organizationId: string;
  personId: string;
  planId: string;
  termsRevisionId: string;
  active: boolean;
  chargeAuthorized: boolean;
  method: Readonly<{
    id: string;
    organizationId: string;
    personId: string;
    revokedAtMs: number | null;
  }>;
}>;

export type RecurringConsent = Readonly<{
  consentId: string;
  requestId: string;
  organizationId: string;
  personId: string;
  methodId: string;
  planId: string;
  termsRevisionId: string;
  acceptedAtMs: number;
  startsAtMs: number;
  endsAtMs: number | null;
  revokedAtMs: number | null;
  execution: "inactive";
}>;

function currentAuthority(context: PlanAuthority, planId: string, methodId: string) {
  const { personId, organizationId, method } = context;
  return [personId, organizationId, planId, methodId, context.termsRevisionId].every(uuid)
    && context.active === true && context.chargeAuthorized === true && context.planId === planId
    && method.id === methodId && method.organizationId === organizationId
    && method.personId === personId && method.revokedAtMs === null;
}

export function recordRecurringConsent(
  raw: unknown, context: PlanAuthority, consentId: string, nowMs: number,
): RecurringConsent | null {
  const command = parsePaymentCommand(raw);
  if (!command || command.action !== "consent.create" || !uuid(consentId) || !Number.isSafeInteger(nowMs)) return null;
  const { method_id, plan_id, starts_at, ends_at } = command.input;
  if (!uuid(plan_id) || !uuid(method_id) || !currentAuthority(context, plan_id, method_id)) return null;
  const startsAtMs = Date.parse(String(starts_at));
  const endsAtMs = ends_at === undefined ? null : Date.parse(String(ends_at));
  if (endsAtMs !== null && endsAtMs <= nowMs) return null;
  return Object.freeze({
    consentId, requestId: command.request_id, organizationId: context.organizationId, personId: context.personId,
    methodId: method_id, planId: plan_id, termsRevisionId: context.termsRevisionId, acceptedAtMs: nowMs,
    startsAtMs, endsAtMs, revokedAtMs: null, execution: "inactive",
  });
}

export function revokeRecurringConsent(
  consent: RecurringConsent, raw: unknown, personId: string, nowMs: number,
): RecurringConsent | null {
  const command = parsePaymentCommand(raw);
  if (command?.action !== "consent.revoke" || command.input.consent_id !== consent.consentId
    || consent.personId !== personId || !Number.isSafeInteger(nowMs) || nowMs < consent.acceptedAtMs) return null;
  return consent.revokedAtMs === null ? Object.freeze({ ...consent, revokedAtMs: nowMs }) : consent;
}

export function reviewRecurringConsent(consent: RecurringConsent, context: PlanAuthority, nowMs: number) {
  if (consent.revokedAtMs !== null || context.method.revokedAtMs !== null) return "revoked";
  if (!currentAuthority(context, consent.planId, consent.methodId) || context.personId !== consent.personId
    || context.organizationId !== consent.organizationId || context.termsRevisionId !== consent.termsRevisionId
    || !Number.isSafeInteger(nowMs) || nowMs < consent.acceptedAtMs) return "authority_missing";
  if (nowMs < consent.startsAtMs) return "pending";
  if (consent.endsAtMs !== null && nowMs >= consent.endsAtMs) return "expired";
  return "recorded";
}

type OperationalSchedule = Readonly<{
  scheduleId: string;
  organizationId: string;
  firstAtMs: number;
  intervalMs: number;
  endsAtMs: number;
  lastReviewedAtMs: number | null;
}> & (
  | Readonly<{ task: "recurring"; consent: RecurringConsent; context: PlanAuthority }>
  | Readonly<{ task: "reconciliation" | "refund_review" | "dispute_review" }>
);

// At most one review slot. A missed window never creates a series of catch-up charges.
export function previewOperationalSchedule(schedule: OperationalSchedule, nowMs: number) {
  const { scheduleId, organizationId, task, firstAtMs, intervalMs, endsAtMs, lastReviewedAtMs } = schedule;
  if (!uuid(scheduleId) || !uuid(organizationId)
    || !["recurring", "reconciliation", "refund_review", "dispute_review"].includes(task)
    || ![firstAtMs, intervalMs, endsAtMs, nowMs].every(Number.isSafeInteger)
    || firstAtMs < 0 || firstAtMs >= endsAtMs || intervalMs <= 0
    || (lastReviewedAtMs !== null && (!Number.isSafeInteger(lastReviewedAtMs)
      || lastReviewedAtMs < firstAtMs || lastReviewedAtMs > nowMs))) return null;

  const slot = firstAtMs + Math.floor((nowMs - firstAtMs) / intervalMs) * intervalMs;
  const due = nowMs >= firstAtMs && nowMs < endsAtMs && (lastReviewedAtMs === null || slot > lastReviewedAtMs);
  const review = task !== "recurring" || (
    schedule.consent.organizationId === organizationId
    && reviewRecurringConsent(schedule.consent, schedule.context, slot) === "recorded"
    && reviewRecurringConsent(schedule.consent, schedule.context, nowMs) === "recorded"
  );
  return { ...fundsHold, scheduleId, task, reviewAtMs: due && review ? slot : null };
}
