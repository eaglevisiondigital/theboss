import { estimateShare, inTerm, minor, unposted, validReference, type Rate } from "../commerce/estimates";
import { isUuid } from "../fundraising-allocation/contracts";
import type { PartnerFoundationTables } from "./database.types";

type Source = Pick<PartnerFoundationTables["partner_transaction_sources"],
  "id" | "provider_id" | "policy_id" | "eligible_minor" | "currency" | "occurred_at" | "synthetic">
  & { contract_id: string; snapshotId: string };
type Event = Pick<PartnerFoundationTables["partner_transaction_events"],
  "id" | "provider_id" | "transaction_id" | "kind" | "adjustment_minor" | "corrects_event_id">;
type Slot = { base: "eligible" | "recognition"; rate: Rate };
export type PartnerTerms = Pick<PartnerFoundationTables["partner_commission_policies"],
  "id" | "provider_id" | "contract_id" | "currency" | "starts_at" | "ends_at"> & {
  ownerApprovalRef: string;
  recognitionCondition: "confirmed" | "fulfilled" | "settled";
  recognition: Rate | null;
  compensation: (Slot & { repId: string; assignmentApprovalRef: string }) | null;
  settlement: Slot | null;
};

// Read ordered, already verified Phase 8B1 evidence. Corrections cancel one earlier refund.
function review(source: Source, events: readonly Event[]) {
  const ids = new Set<string>();
  const lifecycle = new Set<string>();
  const stages = ["requested", "confirmed", "fulfilled", "settled"];
  let nextStage = 0;
  const refunds = new Map<string, number>();
  let refunded = 0;
  for (const event of events) {
    if (!isUuid(event.id) || ids.has(event.id.toLowerCase()) || event.provider_id !== source.provider_id
        || event.transaction_id !== source.id || !minor(event.adjustment_minor)
        || (event.kind !== "correction" && event.corrects_event_id !== null)) return null;
    ids.add(event.id.toLowerCase());
    if (event.kind === "refund") {
      if (!event.adjustment_minor || event.adjustment_minor > source.eligible_minor - refunded) return null;
      refunds.set(event.id.toLowerCase(), event.adjustment_minor);
      refunded += event.adjustment_minor;
    } else if (event.kind === "correction") {
      if (!isUuid(event.corrects_event_id)) return null;
      const id = event.corrects_event_id.toLowerCase();
      if (!refunds.has(id) || event.adjustment_minor !== 0) return null;
      refunded -= refunds.get(id)!;
      refunds.delete(id);
    } else {
      if (event.adjustment_minor !== 0 || !["discovered", "referred", "handoff", "requested", "confirmed",
        "fulfilled", "settled", "canceled"].includes(event.kind)) return null;
      if (stages.includes(event.kind)) {
        if (lifecycle.has("canceled") || event.kind !== stages[nextStage]) return null;
        nextStage++;
      }
      lifecycle.add(event.kind);
    }
  }
  return { refunded, lifecycle };
}

export function estimatePartner(source: Source, events: readonly Event[], terms: PartnerTerms | null = null) {
  if (!terms || source.synthetic !== true || !minor(source.eligible_minor) || !validReference(terms.ownerApprovalRef)
      || ![source.id, source.policy_id, source.provider_id, source.contract_id, source.snapshotId].every(isUuid)
      || source.policy_id !== terms.id || source.contract_id !== terms.contract_id || source.provider_id !== terms.provider_id
      || source.currency !== terms.currency || !/^[A-Z]{3}$/.test(source.currency)
      || !inTerm(source.occurred_at, terms.starts_at, terms.ends_at)
      || !["confirmed", "fulfilled", "settled"].includes(terms.recognitionCondition)) return null;
  const evidence = review(source, events);
  if (!evidence) return null;
  const { lifecycle, refunded } = evidence;
  const canceled = lifecycle.has("canceled");
  if (!canceled && !lifecycle.has(terms.recognitionCondition)) return null;
  const reduction = canceled ? source.eligible_minor : refunded;
  const recognition = estimateShare(terms.recognition, source.eligible_minor, reduction);
  if (!recognition) return null;
  function commission(slot: Slot | null) {
    if (slot?.base === "eligible") return estimateShare(slot.rate, source.eligible_minor, reduction);
    if (slot?.base === "recognition" && recognition) {
      return estimateShare(slot.rate, recognition.originalMinor, recognition.reversalMinor);
    }
    return null;
  }
  const rep = terms.compensation;
  if (rep && (!isUuid(rep.repId) || !validReference(rep.assignmentApprovalRef))) return null;
  const compensation = commission(rep);
  const settlement = commission(terms.settlement);
  if ((rep && !compensation) || (terms.settlement && !settlement)) return null;
  return unposted({
    kind: "partner", sourceId: source.id, snapshotId: source.snapshotId, providerId: source.provider_id,
    agreementId: source.contract_id, policyId: source.policy_id, currency: source.currency,
    eligibleMinor: source.eligible_minor, confirmedRefundsMinor: refunded, canceled,
    recognitionMinor: recognition.retainedMinor, recognitionReductionMinor: recognition.reversalMinor,
    repId: rep?.repId ?? null, compensationMinor: compensation?.retainedMinor ?? null,
    settlementMinor: settlement?.retainedMinor ?? null, earnedRevenue: false, settlementExecuted: false, payoutEnabled: false,
  });
}
