import { estimateShare, inTerm, minor, unposted, validReference, type Rate } from "../commerce/estimates";
import { isUuid } from "../fundraising-allocation/contracts";
import type { Lead } from "./contracts";

type Attribution = Pick<Lead, "id" | "merchant_id" | "rep_id" | "market_id">;
export type BillingDraft = Readonly<{
  merchantId: string; planId: string; currency: string; priceMinor: number; billingEnabled: false;
}>;
export type PlacementDraft = Readonly<{
  merchantId: string; marketId: string; slotId: string; startsAt: string; endsAt: string; published: false;
}>;
export type CrmDraft = Readonly<{
  merchantId: string; marketId: string; leadId: string; repId: string; externalSync: false; outboundEnabled: false;
}>;

type Plan = Pick<BillingDraft, "planId" | "currency" | "priceMinor">;
type Placement = Pick<PlacementDraft, "slotId" | "startsAt" | "endsAt">;

// Explicit projections keep internal lead notes and all customer data out of commercial drafts.
export function merchantDrafts(lead: Attribution, plan: Plan, slot: Placement) {
  const merchantId = lead.merchant_id;
  if (!isUuid(merchantId) || ![lead.id, lead.rep_id, lead.market_id, plan.planId, slot.slotId].every(isUuid)
      || !minor(plan.priceMinor) || !/^[A-Z]{3}$/.test(plan.currency)
      || !inTerm(slot.startsAt, slot.startsAt, slot.endsAt)) return null;
  const billing: BillingDraft = Object.freeze({
    merchantId, planId: plan.planId, currency: plan.currency, priceMinor: plan.priceMinor, billingEnabled: false,
  });
  const placement: PlacementDraft = Object.freeze({
    merchantId, marketId: lead.market_id, slotId: slot.slotId, startsAt: slot.startsAt, endsAt: slot.endsAt, published: false,
  });
  const crm: CrmDraft = Object.freeze({
    merchantId, marketId: lead.market_id, leadId: lead.id, repId: lead.rep_id, externalSync: false, outboundEnabled: false,
  });
  return Object.freeze({ billing, placement, crm });
}

export type CommercialTerms = {
  agreementId: string; ownerApprovalRef: string; merchantId: string; marketId: string; repId: string;
  leadId: string; currency: string; startsAt: string; endsAt: string; commission: Rate;
};
type CommercialSource = {
  id: string; snapshotId: string; agreementId: string; merchantId: string; leadId: string; currency: string; occurredAt: string;
  eligibleMinor: number; confirmedRefundsMinor: number; verified: boolean;
};

export function estimateMerchantCommission(lead: Attribution, source: CommercialSource, terms: CommercialTerms | null = null) {
  if (!terms || !validReference(terms.ownerApprovalRef) || source.verified !== true
      || ![lead.id, lead.merchant_id, lead.rep_id, lead.market_id, source.id, source.snapshotId, terms.agreementId].every(isUuid)
      || source.agreementId !== terms.agreementId || source.merchantId !== lead.merchant_id || terms.merchantId !== source.merchantId
      || source.leadId !== lead.id || terms.leadId !== lead.id || terms.marketId !== lead.market_id || terms.repId !== lead.rep_id
      || source.currency !== terms.currency || !/^[A-Z]{3}$/.test(source.currency)
      || !inTerm(source.occurredAt, terms.startsAt, terms.endsAt)) return null;
  const commission = estimateShare(terms.commission, source.eligibleMinor, source.confirmedRefundsMinor);
  if (!commission) return null;
  return unposted({
    kind: "merchant", sourceId: source.id, snapshotId: source.snapshotId, agreementId: terms.agreementId,
    merchantId: source.merchantId, leadId: lead.id, repId: terms.repId, currency: source.currency,
    eligibleMinor: source.eligibleMinor, confirmedRefundsMinor: source.confirmedRefundsMinor,
    commissionMinor: commission.retainedMinor, commissionReductionMinor: commission.reversalMinor,
    billingEnabled: false, outboundEnabled: false,
  });
}
