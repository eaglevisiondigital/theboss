import { estimateShare, minor, unposted, validReference } from "../commerce/estimates";
import { isUuid, type AllocationData } from "./contracts";

type Tiers = readonly [number, number, number, number, number];
const defaultRates: Tiers = [1000, 1200, 1400, 1600, 1800];
const cardPriceMinor = 2500;

export type CardTerms = {
  campaignId: string; organizationId: string; agreementId: string; ownerApprovalRef: string;
  method: "progressive" | "retroactive"; thresholds: Tiers;
  ratesMinor?: Tiers; salesRepMinor?: number; regionalManagerMinor?: number;
};
export type CardItem = {
  id: string; campaignId: string; teamId: string; organizationId: string; priceMinor: number;
  currency: string; channel: "digital_card" | "physical_card";
  state: "pending" | "review" | "settled" | "refunded" | "chargeback";
  reconciled: boolean;
  // A refund or chargeback can occur before settlement.
  priorSettlementEventId?: string;
};
type Batch = {
  campaignId: string; teamId: string; organizationId: string; snapshotId: string; agreementId: string;
  items: readonly CardItem[];
};

// Both methods use inclusive lower bounds supplied by the campaign.
// Progressive pays each band separately. Retroactive applies the final rate to all net cards.
function teamProceeds(count: number, terms: CardTerms, rates: Tiers) {
  let proceeds = 0;
  for (let index = 0; index < 5; index++) {
    const first = terms.thresholds[index];
    if (first > count) break;
    const last = Math.min(count, (terms.thresholds[index + 1] ?? count + 1) - 1);
    if (terms.method === "retroactive") proceeds = count * rates[index];
    else proceeds += (last - first + 1) * rates[index];
  }
  return proceeds;
}

export function estimateCards(batch: Batch, terms: CardTerms | null = null) {
  if (!terms || !validReference(terms.ownerApprovalRef)
      || ![batch.campaignId, batch.organizationId, batch.teamId, batch.snapshotId, terms.agreementId].every(isUuid)
      || terms.agreementId !== batch.agreementId || terms.campaignId !== batch.campaignId || terms.organizationId !== batch.organizationId
      || !["progressive", "retroactive"].includes(terms.method)
      || !Array.isArray(terms.thresholds) || terms.thresholds.length !== 5 || terms.thresholds[0] !== 1) return null;
  const { ratesMinor = defaultRates, salesRepMinor = 100, regionalManagerMinor = 50 } = terms;
  if (!Array.isArray(ratesMinor) || ratesMinor.length !== 5 || !minor(salesRepMinor) || !minor(regionalManagerMinor)) return null;
  for (let i = 0; i < 5; i++) {
    if (!minor(terms.thresholds[i]) || (i > 0 && terms.thresholds[i] <= terms.thresholds[i - 1])
        || !minor(ratesMinor[i]) || ratesMinor[i] + salesRepMinor + regionalManagerMinor > cardPriceMinor) return null;
  }

  const seen = new Set<string>();
  let allCorrectionsSettled = true;
  let settled = 0, refunded = 0, reconciled = batch.items.length > 0;
  for (const item of batch.items) {
    if (!item || !isUuid(item.id) || seen.has(item.id.toLowerCase()) || item.campaignId !== batch.campaignId
        || item.teamId !== batch.teamId || item.organizationId !== batch.organizationId
        || item.currency !== "USD" || item.priceMinor !== cardPriceMinor
        || !["digital_card", "physical_card"].includes(item.channel)) return null;
    seen.add(item.id.toLowerCase());
    if (item.reconciled !== true) reconciled = false;
    switch (item.state) {
      case "settled": settled++; break;
      case "refunded": case "chargeback":
        if (!isUuid(item.priorSettlementEventId)) allCorrectionsSettled = false;
        refunded++;
        break;
      case "pending": case "review": reconciled = false; break;
      default: return null;
    }
  }
  const team = teamProceeds(settled, terms, ratesMinor);
  const cardCount = settled + refunded;
  const verifiedSettlement = cardCount > 0 && cardCount === seen.size && allCorrectionsSettled;
  // A confirmed item refund removes exactly one unit from each per-card commission.
  const commission = (perCard: number) => estimateShare({
    basis: "fixed", fixedMinor: perCard * cardCount, partialRefund: "prorate",
  }, cardCount * cardPriceMinor, refunded * cardPriceMinor)!.retainedMinor;
  const rep = commission(salesRepMinor);
  const manager = commission(regionalManagerMinor);
  return unposted({
    kind: "campaign_cards", sourceId: batch.teamId, campaignId: batch.campaignId, organizationId: batch.organizationId,
    snapshotId: batch.snapshotId, agreementId: terms.agreementId, currency: "USD", method: terms.method,
    settledNetCards: settled, teamProceedsMinor: team, salesRepCommissionMinor: rep, regionalManagerCommissionMinor: manager,
    platformRevenueBeforeCostsMinor: settled * cardPriceMinor - team - rep - manager,
    confirmedRefundsMinor: refunded * cardPriceMinor, verifiedSettlement,
    reconciled: reconciled && verifiedSettlement, payoutEnabled: false,
  });
}

// Existing sandbox allocation console contract. A local calculation can never supply payout approval.
export function cardReview(row: NonNullable<ReturnType<typeof estimateCards>>): NonNullable<AllocationData["sandbox_card_economics"]> {
  return {
    tier_method: row.method, settled_net_cards: row.settledNetCards, card_price_minor: String(cardPriceMinor),
    team_proceeds_minor: String(row.teamProceedsMinor), sales_rep_commission_minor: String(row.salesRepCommissionMinor),
    regional_manager_commission_minor: String(row.regionalManagerCommissionMinor),
    platform_revenue_before_costs_minor: String(row.platformRevenueBeforeCostsMinor),
    confirmed_refunds_minor: String(row.confirmedRefundsMinor), recognition_issued: false, wallet_value_issued_minor: "0",
    verified_settlement: row.verifiedSettlement, reconciled: row.reconciled, contract_recorded: true,
    approved: false, eligible_for_payout_review: false,
  };
}
