import { estimateShare, minor, unposted, validReference, type Rate } from "../commerce/estimates";
import { isUuid } from "./contracts";
import type { FundraisingAllocationProposalTables } from "./database.types";

type Checkout = Pick<FundraisingAllocationProposalTables["fundraising_checkout_snapshots"],
  "checkout_id" | "organization_id" | "campaign_id" | "participant_id" | "channel" | "currency" | "principal_minor" | "allocation_policy_id">;

type Evidence = {
  snapshotId: string;
  agreementId: string;
  verified: boolean;
  eligible: boolean;
  eligibleProceedsMinor: number;
  confirmedRefundsMinor: number;
};

type Agreement = {
  agreementId: string;
  ownerApprovalRef: string;
  organizationId: string;
  currency: string;
};

function entitlement(evidence: Evidence, agreement: Agreement, rate: Rate | null) {
  if (evidence.verified !== true || evidence.eligible !== true || !isUuid(evidence.snapshotId)
      || evidence.agreementId !== agreement.agreementId || !isUuid(agreement.agreementId) || !validReference(agreement.ownerApprovalRef)
      || !isUuid(agreement.organizationId) || !/^[A-Z]{3}$/.test(agreement.currency)) return null;
  const { eligibleProceedsMinor: gross, confirmedRefundsMinor: refunded } = evidence;
  const share = estimateShare(rate, gross, refunded);
  if (!share || share.originalMinor > gross || share.retainedMinor > gross - refunded) return null;
  return share;
}

export type FamilyLink = {
  id: string;
  householdId: string;
  participantId: string;
  campaignId: string;
  organizationId: string;
  checkoutId: string;
  verified: boolean;
};

export type FamilyTerms = Agreement & { campaignId: string; allocation: Rate };

// The household link is independent evidence. Names, addresses and inferred relationships are never inputs.
export function estimateFamily(checkout: Checkout, link: FamilyLink, evidence: Evidence & { checkoutId: string }, terms: FamilyTerms | null = null) {
  if (!terms || !link || link.verified !== true || checkout.channel !== "money_board"
      || ![link.id, link.householdId, link.participantId, link.campaignId, link.checkoutId].every(isUuid)
      || evidence.checkoutId !== checkout.checkout_id
      || (checkout.allocation_policy_id !== null && !isUuid(checkout.allocation_policy_id))
      || link.checkoutId !== checkout.checkout_id || link.participantId !== checkout.participant_id
      || link.organizationId !== checkout.organization_id || terms.organizationId !== checkout.organization_id
      || link.campaignId !== checkout.campaign_id || terms.campaignId !== checkout.campaign_id
      || terms.currency !== checkout.currency || !minor(checkout.principal_minor)
      || evidence.eligibleProceedsMinor > checkout.principal_minor) return null;
  const share = entitlement(evidence, terms, terms.allocation);
  if (!share) return null;
  return unposted({
    kind: "family", sourceId: checkout.checkout_id, snapshotId: evidence.snapshotId,
    agreementId: terms.agreementId, organizationId: terms.organizationId, currency: terms.currency,
    designationPolicyId: checkout.allocation_policy_id,
    campaignId: terms.campaignId, householdId: link.householdId, linkId: link.id,
    eligibleProceedsMinor: evidence.eligibleProceedsMinor, confirmedRefundsMinor: evidence.confirmedRefundsMinor,
    allocationMinor: share.originalMinor, reversalMinor: share.reversalMinor, retainedAllocationMinor: share.retainedMinor,
    postedCreditMinor: 0, availableFamilyValueMinor: 0, fanVisible: false,
  });
}

export type OriginalSeller = { itemId: string; organizationId: string; teamId: string | null; verified: boolean };
export type RenewalEvidence = Evidence & { renewalId: string; originalItemId: string; currency: string };
export type RenewalTerms = Agreement & { teamId: string | null; sellerCredit: Rate; disbursement: Rate | null };

// D04 follows the original item even when there is no active campaign.
// A credit calculation alone never implies a disbursement rate or withdrawal authority.
export function estimateRenewal(seller: OriginalSeller, renewal: RenewalEvidence, terms: RenewalTerms | null = null) {
  if (!terms || seller.verified !== true || !isUuid(seller.itemId) || !isUuid(renewal.renewalId)
      || seller.itemId !== renewal.originalItemId || terms.currency !== renewal.currency
      || seller.organizationId !== terms.organizationId || seller.teamId !== terms.teamId
      || (seller.teamId !== null && !isUuid(seller.teamId))) return null;
  const credit = entitlement(renewal, terms, terms.sellerCredit);
  if (!credit) return null;
  const disbursement = estimateShare(terms.disbursement, credit.originalMinor, credit.reversalMinor);
  if (terms.disbursement !== null && (!disbursement || disbursement.originalMinor > credit.originalMinor
      || disbursement.retainedMinor > credit.retainedMinor)) return null;
  return unposted({
    kind: "renewal", sourceId: renewal.renewalId, snapshotId: renewal.snapshotId, originalItemId: seller.itemId,
    agreementId: terms.agreementId, currency: terms.currency, organizationId: seller.organizationId, teamId: seller.teamId,
    eligibleProceedsMinor: renewal.eligibleProceedsMinor, confirmedRefundsMinor: renewal.confirmedRefundsMinor,
    originalCreditMinor: credit.originalMinor, reversalMinor: credit.reversalMinor, sellerCreditMinor: credit.retainedMinor,
    disbursementMinor: disbursement?.retainedMinor ?? null, withdrawalEnabled: false,
  });
}
