import test from "node:test";
import assert from "node:assert/strict";
import { EstimateBook } from "../src/lib/commerce/estimates";
import { cardReview, estimateCards, type CardItem, type CardTerms } from "../src/lib/fundraising-allocation/card-estimates";
import { safeAllocationData } from "../src/lib/fundraising-allocation/contracts";

const id = (n: number) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const terms: CardTerms = {
  campaignId: id(1), organizationId: id(2), agreementId: id(3), ownerApprovalRef: "synthetic/campaign",
  method: "progressive", thresholds: [1, 2, 3, 4, 5],
};
const batch = (count: number) => ({
  campaignId: id(1), organizationId: id(2), teamId: id(4), snapshotId: id(5), agreementId: id(3),
  items: Array.from({ length: count }, (_, i): CardItem => ({
    id: id(i + 10), campaignId: id(1), organizationId: id(2), teamId: id(4), currency: "USD", priceMinor: 2500,
    channel: i % 2 ? "digital_card" : "physical_card", state: "settled", reconciled: true,
  })),
});

test("W1-L297 five rates, both methods, empty batches and inclusive lower bounds match sandbox examples", () => {
  const retroactive = { ...terms, method: "retroactive" } as const;
  for (const [count, expected] of [0, 1000, 2400, 4200, 6400, 9000, 10800].entries()) {
    assert.equal(estimateCards(batch(count), retroactive)?.teamProceedsMinor, expected);
  }
  assert.equal(estimateCards(batch(5), terms)?.teamProceedsMinor, 7000);
  assert.equal(estimateCards(batch(5), { ...terms, thresholds: [1, 10, 20, 30, 40] })?.teamProceedsMinor, 5000);
  assert.equal(estimateCards(batch(10), { ...terms, thresholds: [1, 10, 20, 30, 40] })?.teamProceedsMinor, 10200);
});

test("W1-L297 commissions, platform, refunds, recognition and Wallet stay separate in the existing console contract", () => {
  const original = estimateCards(batch(2), terms)!;
  const review = cardReview(original);
  const parsed = safeAllocationData({
    version: 3, campaign_id: id(1), organization_id: id(2), currency: "USD", accounting_kind: "noncash_designation",
    can_manage: false, can_manage_platform: false, source_page: [], platform_policies: [], allocation_policies: [],
    next_after: null, sandbox_card_economics: review,
  });
  assert.deepEqual(parsed?.sandbox_card_economics, {
    tier_method: "progressive", settled_net_cards: 2, card_price_minor: "2500", team_proceeds_minor: "2200",
    sales_rep_commission_minor: "200", regional_manager_commission_minor: "100",
    platform_revenue_before_costs_minor: "2500", confirmed_refunds_minor: "0", recognition_issued: false,
    wallet_value_issued_minor: "0", verified_settlement: true, reconciled: true,
    contract_recorded: true, approved: false, eligible_for_payout_review: false,
  });
  const book = new EstimateBook();
  assert.equal(book.record(original).status, "unposted");
  assert.equal(original.executed || original.payoutEnabled, false);
});

test("W1-L297 exact item refunds and chargebacks reduce volume and both commissions", () => {
  for (const state of ["refunded", "chargeback"] as const) {
    const input = batch(2);
    input.items[1].state = state;
    const row = estimateCards(input, terms)!;
    assert.equal(row.teamProceedsMinor, 1000);
    assert.equal(row.salesRepCommissionMinor, 100);
    assert.equal(row.regionalManagerCommissionMinor, 50);
    assert.equal(row.platformRevenueBeforeCostsMinor, 1350);
    assert.equal(row.confirmedRefundsMinor, 2500);
    input.items[0].state = state;
    assert.equal(estimateCards(input, terms)?.teamProceedsMinor, 0);
  }
});

test("W1-L297 agreement overrides include explicit zero rates and apply only to that campaign", () => {
  const row = estimateCards(batch(2), {
    ...terms, ratesMinor: [1100, 1300, 1350, 1400, 1450], salesRepMinor: 0, regionalManagerMinor: 75,
  })!;
  assert.equal(row.teamProceedsMinor, 2400);
  assert.equal(row.salesRepCommissionMinor, 0);
  assert.equal(row.regionalManagerCommissionMinor, 150);
  assert.equal(row.platformRevenueBeforeCostsMinor, 2450);
  assert.equal(estimateCards(batch(2), terms)?.teamProceedsMinor, 2200);
  assert.equal(estimateCards(batch(2), { ...terms, campaignId: id(30) }), null);
});

test("W1-L297 holds pending and reviewed cards out of net volume", () => {
  const input = batch(3);
  input.items[0].state = "pending";
  input.items[1].state = "review";
  const row = estimateCards(input, terms)!;
  assert.equal(row.settledNetCards, 1);
  assert.equal(row.teamProceedsMinor, 1000);
  assert.equal(row.verifiedSettlement || row.reconciled || row.payoutEnabled, false);
});

test("W1-L297 rejects repeated items, mismatched scope and any price other than USD 25", () => {
  for (const change of [{ id: id(10) }, { teamId: id(11) }, { organizationId: id(12) },
    { campaignId: id(13) }, { priceMinor: 2400 }, { priceMinor: 2501 }, { currency: "CAD" }]) {
    const input = batch(2);
    Object.assign(input.items[1], change);
    assert.equal(estimateCards(input, terms), null);
  }
});

test("W1-L297 no default thresholds or method and no negative platform residual", () => {
  assert.equal(estimateCards(batch(2)), null);
  for (const changes of [{ method: undefined }, { thresholds: undefined }, { thresholds: [1, 2, 2, 3, 4] },
    { thresholds: [2, 3, 4, 5, 6] }, { ownerApprovalRef: "" }, { agreementId: id(62) }, { salesRepMinor: -1 },
    { regionalManagerMinor: 0.25 }, { ratesMinor: [1000, 1200, 1400, 1600, 2351] }]) {
    assert.equal(estimateCards(batch(2), { ...terms, ...changes } as CardTerms), null);
  }
});

test("W1-L297 the same card cannot count twice with different UUID case", () => {
  const input = batch(2);
  input.items[0].id = "abcdef01-0000-4000-8000-000000000001";
  input.items[1].id = input.items[0].id.toUpperCase();
  assert.equal(estimateCards(input, terms), null);
});

test("W1-L297 a confirmed refund cannot attest to a settlement", () => {
  const input = batch(1);
  input.items[0].state = "refunded";
  const early = estimateCards(input, terms)!;
  assert.equal(early.verifiedSettlement || early.reconciled, false);
  assert.equal(early.confirmedRefundsMinor, 2500);
  input.items[0].priorSettlementEventId = id(15);
  assert.equal(estimateCards(input, terms)?.verifiedSettlement, true);
  assert.equal(estimateCards(input, terms)?.payoutEnabled, false);
});
