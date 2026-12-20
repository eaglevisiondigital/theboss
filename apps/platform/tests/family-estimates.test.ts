import test from "node:test";
import assert from "node:assert/strict";
import { EstimateBook } from "../src/lib/commerce/estimates";
import { estimateFamily, type FamilyTerms } from "../src/lib/fundraising-allocation/estimates";

const id = (n: number) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const checkout = {
  checkout_id: id(1), participant_id: id(2), organization_id: id(3), campaign_id: id(4),
  allocation_policy_id: id(25), currency: "USD", channel: "money_board", principal_minor: 13000,
};
const link = {
  id: id(6), householdId: id(7), participantId: id(2), organizationId: id(3),
  campaignId: id(4), checkoutId: id(1), verified: true,
};
const evidence = {
  snapshotId: id(8), agreementId: id(5), checkoutId: id(1), verified: true, eligible: true,
  eligibleProceedsMinor: 10001, confirmedRefundsMinor: 2500,
};
const terms: FamilyTerms = {
  agreementId: id(5), organizationId: id(3), campaignId: id(4), currency: "USD",
  ownerApprovalRef: "synthetic/terms", allocation: { basis: "percentage", ratePpm: 375000 },
};

test("W1-L208 family calculation uses eligible proceeds and the linked campaign agreement", () => {
  const row = estimateFamily(checkout, link, evidence, terms)!;
  assert.equal(row.allocationMinor, 3750);
  assert.equal(row.reversalMinor, 938);
  assert.equal(row.retainedAllocationMinor, 2812);
  assert.equal(row.householdId, link.householdId);
  assert.equal(row.designationPolicyId, checkout.allocation_policy_id);
  assert.equal(row.agreementId, evidence.agreementId);
  assert.equal(estimateFamily(checkout, link, evidence, { ...terms, agreementId: checkout.allocation_policy_id }), null);
  assert.equal(row.confirmedRefundsMinor, 2500);
  assert.equal(row.status, "unposted");
  assert.equal(row.executed, false);
  assert.equal(row.postedCreditMinor + row.walletValueIssuedMinor + row.availableFamilyValueMinor, 0);
  assert.equal(row.fanVisible, false);
});

test("W1-L208 missing agreement, pending proceeds and unlinked transactions produce no allocation", () => {
  assert.equal(estimateFamily(checkout, link, evidence), null);
  for (const changes of [{ ownerApprovalRef: "" }, { campaignId: id(10) }, { organizationId: id(9) },
    { currency: "CAD" }, { agreementId: id(9) }]) {
    assert.equal(estimateFamily(checkout, link, evidence, { ...terms, ...changes }), null);
  }
  for (const changes of [{ verified: false }, { eligible: false }, { checkoutId: id(99) }, { eligibleProceedsMinor: 13001 }]) {
    assert.equal(estimateFamily(checkout, link, { ...evidence, ...changes }, terms), null);
  }
  assert.equal(estimateFamily({ ...checkout, channel: "direct_support" }, link, evidence, terms), null);
});

test("W1-L208 matching names or homes never stand in for a verified household link", () => {
  const sameHome = { surname: "Example", address: "1 Example Lane" };
  for (const changes of [{ participantId: id(11) }, { checkoutId: id(12) }, { campaignId: id(13) },
    { organizationId: id(14) }, { householdId: "" }, { verified: false }]) {
    assert.equal(estimateFamily(checkout, { ...link, ...sameHome, ...changes }, evidence, terms), null);
  }
  const second = estimateFamily(checkout, { ...link, ...sameHome, id: id(16), householdId: id(15) }, evidence, terms)!;
  assert.equal(second.householdId, id(15));
  assert.doesNotMatch(JSON.stringify(second), /Example/);
});

test("W1-L208 cumulative corrections remain exact through a full refund", () => {
  for (let refund = 0; refund <= 10001; refund += 1) {
    const row = estimateFamily(checkout, link, { ...evidence, confirmedRefundsMinor: refund }, terms)!;
    assert.equal(row.retainedAllocationMinor, Math.floor((10001 - refund) * 3 / 8));
    assert.equal(row.allocationMinor, row.reversalMinor + row.retainedAllocationMinor);
  }
});

test("W1-L208 fractional cents, overflow and excessive reversals fail closed", () => {
  for (const refunded of [Number.NaN, -1, 50.5, Number.MAX_SAFE_INTEGER + 1, 10002]) {
    assert.equal(estimateFamily(checkout, link, { ...evidence, confirmedRefundsMinor: refunded }, terms), null);
  }
  for (const ratePpm of [-1, 0.5, 1000001]) {
    assert.equal(estimateFamily(checkout, link, evidence, { ...terms, allocation: { basis: "percentage", ratePpm } }), null);
  }
  const gross = Number.MAX_SAFE_INTEGER;
  const large = estimateFamily({ ...checkout, principal_minor: gross }, link,
    { ...evidence, eligibleProceedsMinor: gross, confirmedRefundsMinor: 0 }, terms)!;
  assert.equal(large.allocationMinor, Number(BigInt(gross) * 3n / 8n));
});

test("W1-L208 fixed agreements override percentage terms and cap the amount at eligible proceeds", () => {
  const fixed = { basis: "fixed", fixedMinor: 5000, partialRefund: "prorate" } as const;
  const row = estimateFamily(checkout, link, evidence, { ...terms, allocation: fixed })!;
  assert.equal(row.allocationMinor, 5000);
  assert.equal(row.retainedAllocationMinor, 3750);
  assert.equal(estimateFamily(checkout, link, evidence, { ...terms, allocation: { ...fixed, fixedMinor: 10002 } }), null);
});

test("W1-L208 unposted snapshots replay exactly, refuse conflicting rewrites and never post", () => {
  const book = new EstimateBook();
  const first = estimateFamily(checkout, link, evidence, terms)!;
  assert.ok(Object.isFrozen(first));
  assert.equal(book.record(first), book.record(estimateFamily(checkout, link, evidence, terms)!));
  assert.equal(book.history().length, 1);
  const adjusted = { ...evidence, confirmedRefundsMinor: 3000 };
  assert.throws(() => book.record(estimateFamily(checkout, link, adjusted, terms)!), /Conflicting/);
  book.record(estimateFamily(checkout, link, { ...adjusted, snapshotId: id(9) }, terms)!);
  assert.equal(book.history().length, 2);
  assert.ok(book.history().every(record => record.status === "unposted" && !record.executed));
  assert.equal("post" in book || "reverse" in book, false);
});

test("W1-L208 changing UUID case cannot create a second snapshot", () => {
  const book = new EstimateBook();
  const snapshotId = "abcdef01-0000-4000-8000-000000000001";
  book.record(estimateFamily(checkout, link, { ...evidence, snapshotId }, terms)!);
  const conflicting = estimateFamily(checkout, link, {
    ...evidence, snapshotId: snapshotId.toUpperCase(), confirmedRefundsMinor: 0,
  }, terms)!;
  assert.throws(() => book.record(conflicting), /Conflicting/);
  assert.equal(book.history().length, 1);
});
