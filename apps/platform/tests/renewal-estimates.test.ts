import test from "node:test";
import assert from "node:assert/strict";
import { EstimateBook } from "../src/lib/commerce/estimates";
import { estimateRenewal, type RenewalTerms } from "../src/lib/fundraising-allocation/estimates";

const id = (n: number) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const seller = { itemId: id(1), organizationId: id(2), teamId: id(3), verified: true };
const renewal = {
  snapshotId: id(4), agreementId: id(6), renewalId: id(5), originalItemId: id(1), currency: "USD", verified: true,
  eligible: true, eligibleProceedsMinor: 2500, confirmedRefundsMinor: 500,
};
const terms: RenewalTerms = {
  agreementId: id(6), organizationId: id(2), teamId: id(3), currency: "USD", ownerApprovalRef: "synthetic/renewal",
  sellerCredit: { basis: "percentage", ratePpm: 400000 }, disbursement: null,
};

test("W1-L238 D04 follows the original seller without an active fundraiser and creates no withdrawal", () => {
  const book = new EstimateBook();
  const row = estimateRenewal(seller, renewal, terms)!;
  assert.equal(row.organizationId, seller.organizationId);
  assert.equal(row.teamId, seller.teamId);
  assert.equal(row.originalItemId, seller.itemId);
  assert.equal(row.sellerCreditMinor, 800);
  assert.equal(row.reversalMinor, 200);
  assert.equal(row.disbursementMinor, null);
  assert.equal(row.withdrawalEnabled, false);
  assert.equal(book.record(row).status, "unposted");
  assert.equal("withdraw" in book, false);
});

test("W1-L238 original organization can be the seller with no team", () => {
  const row = estimateRenewal({ ...seller, teamId: null }, renewal, { ...terms, teamId: null })!;
  assert.equal(row.organizationId, seller.organizationId);
  assert.equal(row.teamId, null);
});

test("W1-L238 refuses reassignment, unverified sales, currency drift and missing terms", () => {
  assert.equal(estimateRenewal(seller, renewal), null);
  for (const change of [{ verified: false }, { itemId: id(99) }, { teamId: id(10) }, { organizationId: id(22) }]) {
    assert.equal(estimateRenewal({ ...seller, ...change }, renewal, terms), null);
  }
  for (const change of [{ verified: false }, { eligible: false }, { agreementId: id(10) }, { originalItemId: id(12) }, { currency: "CAD" }]) {
    assert.equal(estimateRenewal(seller, { ...renewal, ...change }, terms), null);
  }
});

test("W1-L297 renewal disbursement uses its own terms on the seller credit after refunds", () => {
  const rates = { ...terms, disbursement: { basis: "percentage", ratePpm: 750000 } } as const;
  const book = new EstimateBook();
  const row = estimateRenewal(seller, renewal, rates)!;
  assert.equal(row.disbursementMinor, 600);
  assert.equal(row.withdrawalEnabled, false);
  assert.equal(book.record(row).executed, false);
  const full = estimateRenewal(seller, { ...renewal, confirmedRefundsMinor: 2500 }, rates)!;
  assert.equal(full.sellerCreditMinor, 0);
  assert.equal(full.disbursementMinor, 0);
});

test("W1-L297 rejects renewal disbursements larger than the retained seller credit", () => {
  assert.equal(estimateRenewal(seller, renewal, {
    ...terms, disbursement: { basis: "fixed", fixedMinor: 900, partialRefund: "retain" },
  }), null);
});
