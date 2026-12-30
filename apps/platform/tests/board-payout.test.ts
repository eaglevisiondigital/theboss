import assert from "node:assert/strict";
import test from "node:test";
import { calculate, parseFees, runPayout, type Agreement, type Receipt } from "../src/lib/back-office/board-payout";

const scope = { organizationId: "missions", campaignId: "trip" };
const terms = { ...scope, reference: "TEST-TRIP", ...parseFees("10", "3.5") };
const verified: Receipt = {
  ...scope, evidenceId: "A", verified: true, settled: true, reconciled: true, grossCents: 12345, refundCents: 2345,
};
const receipts = [
  verified,
  { ...verified, evidenceId: "B", grossCents: 1200, refundCents: 200 },
  { ...verified, evidenceId: "C", grossCents: 99, refundCents: 99 },
];

test("an approved missions trip TEST run has zero variance and only the designated organization as payee", t => {
  const network = t.mock.method(globalThis, "fetch", () => { throw Error("Unexpected payment request"); });
  const approved = calculate(terms, receipts);
  // Stored JSONB may reorder object keys, and a query can return evidence in a different order.
  const stored = JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(approved).reverse())));
  const run = runPayout(terms, receipts.toReversed(), stored, "reviewer");
  assert.equal(run.mode, "TEST");
  assert.equal(run.approver, "reviewer");
  assert.equal(run.payeeOrganizationId, scope.organizationId);
  assert.equal(run.personalCents, 0);
  assert.deepEqual([run.grossCents, run.refundCents, run.platformCents, run.processingCents,
    run.organizationCents, run.varianceCents], [13644, 2644, 1100, 385, 9515, 0]);
  assert.equal(run.grossCents - run.refundCents - run.platformCents - run.processingCents - run.organizationCents, 0);
  assert.deepEqual(run.lines[2], {
    evidenceId: "C", grossCents: 99, refundCents: 99, platformCents: 0, processingCents: 0, organizationCents: 0,
  });
  assert.equal(network.mock.callCount(), 0);
});

test("contract, evidence scope, verification, settlement, reconciliation and approval are independent gates", () => {
  const approved = calculate(terms, [verified]);
  assert.throws(() => calculate(null as unknown as Agreement, [verified]));
  assert.throws(() => calculate({ ...terms, reference: " " }, [verified]));
  assert.throws(() => calculate(terms, []));
  assert.throws(() => calculate(terms, [verified, { ...verified }]));
  for (const change of [{ evidenceId: "" }, { campaignId: "other" }, { organizationId: "other" },
    { verified: false }, { settled: false }, { reconciled: false }]) {
    const rows = [{ ...verified, ...change }];
    assert.throws(() => calculate(terms, rows));
    assert.throws(() => runPayout(terms, rows, approved, "reviewer"));
  }
  assert.throws(() => runPayout(terms, [verified], null, "reviewer"));
  assert.throws(() => runPayout(terms, [verified], approved, " "));
});

test("approval cannot carry over to corrections, replacements, changed fees, or tampered calculations", () => {
  const agreement = { ...terms };
  const row = { ...verified };
  const approved = calculate(agreement, [row]);
  assert.ok([approved, approved.lines, approved.lines[0], approved.agreement].every(Object.isFrozen));
  row.refundCents++;
  assert.equal(approved.refundCents, verified.refundCents);
  assert.throws(() => runPayout(agreement, [row], approved, "reviewer"));
  agreement.platformBps++;
  assert.equal(approved.agreement.platformBps, terms.platformBps);
  assert.throws(() => runPayout(agreement, [verified], approved, "reviewer"));
  assert.throws(() => runPayout(terms, [{ ...verified, evidenceId: "other" }], approved, "reviewer"));
  assert.throws(() => runPayout({ ...terms, reference: "another" }, [verified], approved, "reviewer"));
  for (const changes of [{ varianceCents: 1 }, { organizationCents: approved.organizationCents + 1 },
    { platformCents: approved.platformCents - 1, processingCents: approved.processingCents + 1 },
    { lines: [] }, { personalCents: 1 }]) {
    assert.throws(() => runPayout(terms, [verified], { ...approved, ...changes }, "reviewer"));
  }
});

test("negative, unsafe, fractional and excessive corrections fail closed and full reversals leave no payout", () => {
  for (const value of [-1, 0.1, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => calculate(terms, [{ ...verified, refundCents: value }]));
    assert.throws(() => calculate(terms, [{ ...verified, grossCents: value }]));
  }
  assert.throws(() => calculate(terms, [{ ...verified, grossCents: 0, refundCents: 0 }]));
  assert.throws(() => calculate(terms, [{ ...verified, refundCents: verified.grossCents + 1 }]));
  assert.throws(() => calculate(terms, [{ ...verified, grossCents: Number.MAX_SAFE_INTEGER }, receipts[1]]));
  const reversed = [receipts[2]];
  const empty = calculate(terms, reversed);
  assert.equal(empty.varianceCents, 0);
  assert.throws(() => runPayout(terms, reversed, empty, "reviewer"));
});
