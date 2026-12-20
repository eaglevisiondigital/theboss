import { uuid } from "./input";
import { fundsHold } from "./readiness";
import type { ExternalMethod } from "./providers/contracts";

// One original external allocation per review. No Wallet leg or provider response is inferred.
type OriginalLeg = Readonly<{
  organizationId: string;
  paymentId: string;
  allocationId: string;
  method: ExternalMethod;
  currency: string;
  remainingMinor: number;
}>;

type CaseKind = "refund" | "dispute";
type Stage = "opened" | "reviewing" | "evidence_attached" | "provider_hold" | "declined" | "withdrawn";
type Entry = Readonly<{ stage: Stage; actorId: string; atMs: number; evidenceId: string | null }>;
type Reviewer = Readonly<{ organizationId: string; actorId: string; permission: CaseKind }>;

export type CorrectionCase = typeof fundsHold & Readonly<{
  caseId: string;
  kind: CaseKind;
  organizationId: string;
  paymentId: string;
  allocationId: string;
  method: ExternalMethod;
  currency: string;
  amountMinor: number;
  stage: Stage;
  history: readonly Entry[];
}>;

export function openCorrectionCase(
  caseId: string, kind: CaseKind, leg: OriginalLeg, amountMinor: number, actor: Reviewer, nowMs: number,
): CorrectionCase | null {
  if (![caseId, leg.organizationId, leg.paymentId, leg.allocationId, actor.actorId].every(uuid)
    || (kind !== "refund" && kind !== "dispute") || actor.permission !== kind
    || actor.organizationId !== leg.organizationId || !Number.isSafeInteger(nowMs)
    || (leg.method !== "card" && leg.method !== "ach") || !/^[A-Z]{3}$/.test(leg.currency)
    || !Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > 1_000_000_000
    || !Number.isSafeInteger(leg.remainingMinor) || amountMinor > leg.remainingMinor) return null;
  const opened = Object.freeze({ stage: "opened", actorId: actor.actorId, atMs: nowMs, evidenceId: null } as const);
  return Object.freeze({
    ...fundsHold, caseId, kind, organizationId: leg.organizationId, paymentId: leg.paymentId,
    allocationId: leg.allocationId, currency: leg.currency, method: leg.method, amountMinor,
    stage: opened.stage, history: Object.freeze([opened]),
  });
}

// A provider hold has no outbound transition. Only private review notes are modeled.
const transitions: Record<Stage, readonly Stage[]> = {
  opened: ["reviewing", "withdrawn"],
  reviewing: ["evidence_attached", "declined", "provider_hold", "withdrawn"],
  evidence_attached: ["declined", "provider_hold", "withdrawn"],
  declined: [],
  withdrawn: [],
  provider_hold: [],
};

export function advanceCorrectionCase(
  current: CorrectionCase, stage: Stage, actor: Reviewer, nowMs: number, evidenceId: string | null = null,
): CorrectionCase | null {
  const last = current.history.at(-1);
  if (!last || last.stage !== current.stage || !transitions[current.stage].includes(stage)
    || actor.permission !== current.kind || actor.organizationId !== current.organizationId || !uuid(actor.actorId)
    || !Number.isSafeInteger(nowMs) || nowMs < last.atMs
    || (stage === "evidence_attached" ? !uuid(evidenceId) : evidenceId !== null)
    || (current.kind === "dispute" && stage === "provider_hold" && current.stage !== "evidence_attached")) return null;
  const entry = Object.freeze({ stage, actorId: actor.actorId, atMs: nowMs, evidenceId });
  return Object.freeze({ ...current, ...fundsHold, stage, history: Object.freeze([...current.history, entry]) });
}
