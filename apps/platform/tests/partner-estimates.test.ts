import test from "node:test";
import assert from "node:assert/strict";
import { EstimateBook, type Rate } from "../src/lib/commerce/estimates";
import { estimatePartner, type PartnerTerms } from "../src/lib/partners/estimates";

const id = (n: number) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const source = {
  id: id(1), provider_id: id(2), policy_id: id(3), contract_id: id(4), snapshotId: id(5),
  synthetic: true, currency: "USD", eligible_minor: 10000, occurred_at: "2026-12-05T00:00:00Z",
};
const terms: PartnerTerms = {
  id: id(3), provider_id: id(2), contract_id: id(4), currency: "USD", ownerApprovalRef: "synthetic/partner",
  starts_at: "2026-12-01T00:00:00Z", ends_at: "2027-01-01T00:00:00Z",
  recognitionCondition: "fulfilled", recognition: { basis: "percentage", ratePpm: 120000 },
  compensation: { base: "recognition", repId: id(6), assignmentApprovalRef: "synthetic/rep",
    rate: { basis: "percentage", ratePpm: 250000 } },
  settlement: { base: "eligible", rate: { basis: "percentage", ratePpm: 90000 } },
};
const event = (number: number, kind: string, adjustment_minor = 0, corrects_event_id: string | null = null) => ({
  id: id(number), provider_id: source.provider_id, transaction_id: source.id, kind, adjustment_minor, corrects_event_id,
});
const life = [event(10, "requested"), event(11, "confirmed"), event(12, "fulfilled")];
const partial = [...life, event(13, "refund", 2500)];

test("W1-L282 no commercial rates ship and an absent slot cannot imply compensation", () => {
  assert.equal(estimatePartner(source, life), null);
  assert.equal(estimatePartner(source, life, { ...terms, ownerApprovalRef: " " }), null);
  assert.equal(estimatePartner(source, life, { ...terms, recognition: null }), null);
  const row = estimatePartner(source, life, { ...terms, compensation: null, settlement: null })!;
  assert.equal(row.repId, null);
  assert.equal(row.compensationMinor, null);
  assert.equal(row.settlementMinor, null);
  assert.equal(estimatePartner(source, life, { ...terms,
    compensation: { ...terms.compensation!, assignmentApprovalRef: "" } }), null);
});

test("W1-L282 percentage recognition, rep and settlement quotes use independent bases after partial refunds", () => {
  const book = new EstimateBook();
  const row = estimatePartner(source, partial, terms)!;
  assert.equal(row.eligibleMinor, 10000);
  assert.equal(row.confirmedRefundsMinor, 2500);
  assert.equal(row.recognitionMinor, 900);
  assert.equal(row.recognitionReductionMinor, 300);
  assert.equal(row.compensationMinor, 225);
  assert.equal(row.settlementMinor, 675);
  assert.equal(row.earnedRevenue || row.settlementExecuted || row.payoutEnabled || row.executed, false);
  assert.equal(row.walletValueIssuedMinor, 0);
  assert.equal(book.record(row).status, "unposted");
  assert.equal("pay" in book || "settle" in book, false);
});

test("W1-L282 clicks, gaps, duplicates and premature recognition cannot count", () => {
  for (const events of [[event(9, "referred")], life.slice(0, 2), life.slice(1), [life[0], life[2]],
    [life[0], life[1], event(13, "settled")], [...life, life[2]], [...life, event(22, "fulfilled")]]) {
    assert.equal(estimatePartner(source, events, terms), null);
  }
  const delayed = { ...terms, recognitionCondition: "settled" } as const;
  assert.equal(estimatePartner(source, life, delayed), null);
  assert.equal(estimatePartner(source, [...life, event(13, "settled")], delayed)?.recognitionMinor, 1200);
});

test("W1-L282 source scope, dates, synthetic evidence and contract revision must agree", () => {
  for (const change of [{ policy_id: id(22) }, { provider_id: id(24) }, { contract_id: id(25) },
    { occurred_at: terms.ends_at }, { occurred_at: "2026-11-30T23:59:59Z" }, { currency: "CAD" }, { synthetic: false }]) {
    assert.equal(estimatePartner({ ...source, ...change }, life, terms), null);
  }
  assert.equal(estimatePartner({ ...source, occurred_at: terms.starts_at }, life, terms)?.recognitionMinor, 1200);
});

test("W1-L282 fixed partial refunds require an explicit choice for each rate", () => {
  for (const [rule, amount] of [["retain", 1001], ["forfeit", 0], ["prorate", 750]] as const) {
    const recognition: Rate = { basis: "fixed", fixedMinor: 1001, partialRefund: rule };
    assert.equal(estimatePartner(source, partial, { ...terms, recognition })?.recognitionMinor, amount);
  }
  const unspecified = { basis: "fixed", fixedMinor: 1000 } as Rate;
  assert.equal(estimatePartner(source, partial, { ...terms, recognition: unspecified }), null);
});

test("W1-L282 a correction restores exactly one refund within the same transaction", () => {
  const corrected = [...partial, event(14, "refund", 1000), event(15, "correction", 0, id(13))];
  const row = estimatePartner(source, corrected, terms)!;
  assert.equal(row.confirmedRefundsMinor, 1000);
  assert.equal(row.recognitionMinor, 1080);
  for (const invalid of [event(16, "correction", 0, id(13)), event(17, "correction", 0, id(10)),
    event(18, "refund", 9001), event(19, "refund", -1), event(20, "refund", 1.5),
    { ...event(21, "refund", 5), transaction_id: id(22) }, { ...event(22, "refund", 5), provider_id: id(23) }]) {
    assert.equal(estimatePartner(source, [...corrected, invalid], terms), null);
  }
});

test("W1-L282 full refunds and cancellations leave zero even on retained flat fees", () => {
  for (const final of [event(14, "refund", 7500), event(14, "canceled")]) {
    const row = estimatePartner(source, [...partial, final], { ...terms, recognition: {
      basis: "fixed", fixedMinor: 1200, partialRefund: "retain",
    } })!;
    assert.equal(row.recognitionMinor, 0);
    assert.equal(row.compensationMinor, 0);
    assert.equal(row.settlementMinor, 0);
    assert.equal(row.confirmedRefundsMinor, final.kind === "refund" ? 10000 : 2500);
  }
});

test("W1-L282 refund IDs match corrections and deduplicate across UUID case", () => {
  const refund = { ...event(13, "refund", 500), id: "abcdef01-0000-4000-8000-000000000001" };
  const upper = refund.id.toUpperCase();
  assert.equal(estimatePartner(source, [...life, refund, { ...refund, id: upper }], terms), null);
  const corrected = estimatePartner(source, [...life, refund, event(14, "correction", 0, upper)], terms)!;
  assert.equal(corrected.confirmedRefundsMinor, 0);
});
