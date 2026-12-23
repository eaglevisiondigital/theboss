import test from "node:test";
import assert from "node:assert/strict";
import { EstimateBook } from "../src/lib/commerce/estimates";
import { estimateFamily, type FamilyTerms } from "../src/lib/fundraising-allocation/estimates";
import { rehearseFamilyLedger, type FamilyScenario } from "../src/lib/fundraising-allocation/family-rehearsal";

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

const scope = {
  agreementId: terms.agreementId, organizationId: terms.organizationId, campaignId: terms.campaignId, currency: terms.currency,
};
const scenario: FamilyScenario = {
  ...scope, mode: "synthetic", postingTrigger: "fixture/reviewed", reversalActorId: id(91), fanView: "campaign_net",
};
const pending = { state: "pending" as const, snapshotId: id(70), checkoutId: checkout.checkout_id };
const confirmed = { ...evidence, state: "confirmed" as const, link, confirmedRefundsMinor: 0 };
const account = { ...scope, householdId: link.householdId, verified: true, eligible: true };
const instruction = {
  ...scope, verified: true, checkoutId: checkout.checkout_id, householdId: link.householdId, snapshotId: confirmed.snapshotId,
};
const credit = { ...instruction, id: id(80), kind: "credit" as const, actorId: id(90), trigger: "fixture/reviewed" };
const reversal = {
  ...instruction, id: id(81), kind: "reversal" as const, actorId: id(91), creditId: credit.id, snapshotId: id(71),
};

test("W1-L208 rehearsal separates pending proceeds, allocation, credit and cumulative reversals without issuing value", () => {
  const ledger = rehearseFamilyLedger(terms, scenario);
  const hold = ledger.record(checkout, pending)!;
  assert.equal(hold.proceeds.pendingMinor, 13000);
  assert.equal(hold.allocation, null);
  assert.equal(ledger.simulate({ ...credit, snapshotId: pending.snapshotId }), null);
  assert.equal(ledger.fanPreview(scope)?.netEligibleMinor, 0);
  const receipt = ledger.record(checkout, confirmed)!;
  assert.equal(receipt.proceeds.pendingMinor, 0);
  assert.equal(receipt.allocation?.retainedAllocationMinor, 3750);
  assert.equal(ledger.account(account)?.simulatedAvailableMinor, 0);
  const posted = ledger.simulate(credit)!;
  assert.equal(posted.amountMinor, 3750);
  assert.equal(ledger.simulate(credit), posted);
  assert.equal(ledger.simulate({ ...credit, id: id(82) }), null);
  assert.equal(ledger.account(account)?.simulatedAvailableMinor, 3750);

  const correction = { ...confirmed, snapshotId: reversal.snapshotId, confirmedRefundsMinor: 2500 };
  const adjusted = ledger.record(checkout, correction)!;
  assert.equal(ledger.record(checkout, correction), adjusted);
  assert.equal(ledger.simulate({ ...reversal, actorId: credit.actorId }), null);
  assert.equal(ledger.simulate({ ...reversal, creditId: id(42) }), null);
  assert.equal(ledger.simulate({ ...reversal, id: credit.id }), null);
  assert.deepEqual(ledger.account(account), {
    simulatedPostedMinor: 3750, simulatedAvailableMinor: 2812, walletValueIssuedMinor: 0, availableFamilyValueMinor: 0,
  });
  const reversed = ledger.simulate(reversal)!;
  assert.equal(reversed.amountMinor, -938);
  assert.equal(ledger.simulate(reversal), reversed);
  assert.equal(ledger.simulate({ ...reversal, id: id(82) }), null);
  assert.equal(ledger.account(account)?.simulatedPostedMinor, 2812);
  assert.deepEqual(ledger.fanPreview(scope), { currency: "USD", netEligibleMinor: 7501 });

  ledger.record(checkout, { ...confirmed, snapshotId: id(72), confirmedRefundsMinor: 10001 });
  assert.equal(ledger.simulate({ ...reversal, id: id(82), snapshotId: id(72) })?.amountMinor, -2812);
  assert.equal(ledger.record(checkout, confirmed), receipt);
  assert.equal(ledger.simulate(credit), posted);
  assert.equal(ledger.account(account)?.simulatedPostedMinor, 0);
  assert.equal(ledger.fanPreview(scope)?.netEligibleMinor, 0);
  const { snapshots, journal } = ledger.history();
  assert.equal(snapshots.length, 4);
  assert.deepEqual(journal.map(entry => entry.amountMinor), [3750, -938, -2812]);
  assert.ok(journal.every(entry => !entry.executed && entry.creditId === credit.id && Object.isFrozen(entry)));
});

test("W1-L208 mechanics stay closed without explicit synthetic rules and scoped verified evidence", () => {
  for (const rules of [null, { ...scenario, agreementId: id(50) }, { ...scenario, postingTrigger: null, fanView: null }]) {
    const ledger = rehearseFamilyLedger(terms, rules);
    assert.ok(ledger.record(checkout, confirmed)?.allocation);
    assert.equal(ledger.simulate(credit), null);
    assert.equal(ledger.fanPreview(scope), null);
  }
  const rules = { ...scenario, fanView: "hidden" as const, reversalActorId: null };
  const ledger = rehearseFamilyLedger(terms, rules);
  ledger.record(checkout, confirmed);
  for (const change of [{ organizationId: id(9) }, { campaignId: id(9) }, { agreementId: id(9) }, { currency: "CAD" }]) {
    assert.equal(ledger.simulate({ ...credit, ...change }), null);
    assert.equal(ledger.account({ ...account, ...change }), null);
    assert.equal(rehearseFamilyLedger(terms, scenario).fanPreview({ ...scope, ...change }), null);
  }
  for (const change of [{ householdId: id(9) }, { verified: false }, { checkoutId: id(11) }, { trigger: "other" }]) {
    assert.equal(ledger.simulate({ ...credit, ...change }), null);
  }
  assert.equal(ledger.history().journal.length, 0);
  assert.ok(ledger.simulate(credit));
  ledger.record(checkout, { ...confirmed, snapshotId: reversal.snapshotId, confirmedRefundsMinor: 2500 });
  assert.equal(ledger.simulate(reversal), null);
  assert.equal(ledger.account({ ...account, eligible: false }), null);
  assert.equal(ledger.account({ ...account, verified: false }), null);
  assert.equal(ledger.account({ ...account, householdId: id(9) })?.simulatedPostedMinor, 0);
  assert.equal(ledger.fanPreview(scope), null);
});

test("W1-L208 later snapshots cannot redirect a source, reprice it, or revive a stale authorization", () => {
  const ledger = rehearseFamilyLedger(terms, scenario);
  assert.equal(ledger.record({ ...checkout, organization_id: id(10) }, pending), null);
  assert.equal(ledger.record(checkout, { ...confirmed, eligible: false }), null);
  assert.ok(ledger.record(checkout, confirmed));
  assert.equal(ledger.record(checkout, { ...confirmed, confirmedRefundsMinor: 2500 }), null);
  const next = { ...confirmed, snapshotId: id(71), confirmedRefundsMinor: 2500 };
  assert.equal(ledger.record(checkout, { ...next, link: { ...link, householdId: id(42) } }), null);
  assert.equal(ledger.record(checkout, { ...next, eligibleProceedsMinor: 12000 }), null);
  assert.equal(ledger.record({ ...checkout, principal_minor: 15000 }, next), null);
  assert.ok(ledger.record(checkout, next));
  assert.equal(ledger.record(checkout, pending), null);
  assert.equal(ledger.record(checkout, { ...confirmed, snapshotId: id(72) }), null);
  assert.equal(ledger.simulate(credit), null);
  assert.equal(ledger.simulate({ ...credit, snapshotId: id(71) })?.amountMinor, 2812);
  assert.equal(ledger.history().snapshots.length, 2);
});

test("W1-L208 two households keep separate credits and expose only the campaign total in the synthetic fan view", () => {
  const fixture = { ...scenario };
  const allocation = { basis: "percentage" as const, ratePpm: 375000 };
  const ledger = rehearseFamilyLedger({ ...terms, allocation }, fixture);
  fixture.postingTrigger = "changed after setup";
  allocation.ratePpm = 1000000;
  ledger.record(checkout, confirmed);
  assert.ok(ledger.simulate(credit));
  const second = { checkoutId: id(12), householdId: id(13) };
  const other = { ...checkout, checkout_id: second.checkoutId, participant_id: id(14) };
  const secondLink = { ...link, ...second, id: id(15), participantId: other.participant_id };
  const receipt = { ...confirmed, checkoutId: second.checkoutId, link: secondLink, eligibleProceedsMinor: 2000 };
  assert.equal(ledger.record(other, receipt), null);
  assert.equal(ledger.record(other, { ...receipt, snapshotId: id(16), link: { ...secondLink, id: link.id } }), null);
  assert.equal(ledger.history().snapshots.length, 1);
  assert.ok(ledger.record(other, { ...receipt, snapshotId: id(16) }));
  assert.equal(ledger.simulate({ ...credit, ...second, snapshotId: id(16) }), null);
  assert.ok(ledger.simulate({ ...credit, ...second, snapshotId: id(16), id: id(17) }));
  assert.equal(ledger.account(account)?.simulatedPostedMinor, 3750);
  assert.equal(ledger.account({ ...account, householdId: second.householdId })?.simulatedPostedMinor, 750);
  assert.deepEqual(ledger.fanPreview(scope), { currency: "USD", netEligibleMinor: 12001 });
});
