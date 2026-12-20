import test from "node:test";
import assert from "node:assert/strict";
import { EstimateBook } from "../src/lib/commerce/estimates";
import { estimateMerchantCommission, merchantDrafts, type CommercialTerms } from "../src/lib/merchants/commercial";

const id = (n: number) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const lead = { id: id(1), merchant_id: id(2), rep_id: id(3), market_id: id(4) };
const plan = { planId: id(5), currency: "USD", priceMinor: 12500 };
const slot = { slotId: id(6), startsAt: "2026-12-01T00:00:00Z", endsAt: "2027-01-01T00:00:00Z" };
const terms: CommercialTerms = {
  agreementId: id(7), ownerApprovalRef: "synthetic/merchants", merchantId: id(2), marketId: id(4),
  repId: id(3), leadId: id(1), currency: "USD", startsAt: slot.startsAt, endsAt: slot.endsAt,
  commission: { basis: "percentage", ratePpm: 100000 },
};
const source = {
  id: id(8), snapshotId: id(9), agreementId: id(7), merchantId: id(2), leadId: id(1), currency: "USD",
  occurredAt: slot.startsAt, eligibleMinor: 12500, confirmedRefundsMinor: 2500, verified: true,
};

test("W1-L270 billing, placement and CRM stay inert and exclude customer and lead details", () => {
  const extra = { guardian: "private", household_id: id(40), youth: true, note: "private", published: true,
    billingEnabled: true, externalSync: true, outboundEnabled: true };
  const drafts = merchantDrafts({ ...lead, ...extra }, { ...plan, ...extra }, { ...slot, ...extra })!;
  assert.deepEqual(drafts.billing, { ...plan, merchantId: lead.merchant_id, billingEnabled: false });
  assert.deepEqual(drafts.placement, { ...slot, merchantId: lead.merchant_id, marketId: lead.market_id, published: false });
  assert.deepEqual(drafts.crm, { merchantId: lead.merchant_id, marketId: lead.market_id, leadId: lead.id,
    repId: lead.rep_id, externalSync: false, outboundEnabled: false });
  assert.ok(Object.values(drafts).every(Object.isFrozen));
});

test("W1-L270 no placement or billing draft for a missing merchant, invalid price or date", () => {
  assert.equal(merchantDrafts({ ...lead, merchant_id: null }, plan, slot), null);
  assert.equal(merchantDrafts(lead, { ...plan, priceMinor: -1 }, slot), null);
  assert.equal(merchantDrafts(lead, plan, { ...slot, endsAt: slot.startsAt }), null);
});

test("W1-L270 lead attribution alone never awards a commission", () => {
  assert.equal(estimateMerchantCommission(lead, source), null);
  for (const change of [{ repId: id(50) }, { marketId: id(51) }, { merchantId: id(52) }, { leadId: id(53) },
    { ownerApprovalRef: "" }, { agreementId: id(54) }, { currency: "CAD" }]) {
    assert.equal(estimateMerchantCommission(lead, source, { ...terms, ...change }), null);
  }
  assert.equal(estimateMerchantCommission(lead, { ...source, verified: false }, terms), null);
});

test("W1-L270 rep estimate follows signed rates after refunds without billing or payout", () => {
  const row = estimateMerchantCommission(lead, source, terms)!;
  assert.equal(row.commissionMinor, 1000);
  assert.equal(row.commissionReductionMinor, 250);
  assert.equal(row.billingEnabled || row.outboundEnabled || row.executed, false);
  assert.equal(new EstimateBook().record(row).status, "unposted");
});
