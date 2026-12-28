import assert from "node:assert/strict";
import test from "node:test";
import { calculate, parseFees, type Agreement, type Receipt } from "../src/lib/back-office/board-payout";

const scope = { organizationId: "district", campaignId: "drive" };
const plan: Agreement = { ...scope, reference: "TEST-01", ...parseFees("10", "3.5") };
function receipt(grossCents: number, evidenceId = "A"): Receipt {
  return { ...scope, evidenceId, grossCents, refundCents: 0, verified: true, settled: true, reconciled: true };
}

test("campaign fees come from each agreement and preserve hundredths of a percent", () => {
  assert.deepEqual(parseFees("10", "3.5"), { platformBps: 1000, processingBps: 350 });
  assert.deepEqual(parseFees("0", "0.01"), { platformBps: 0, processingBps: 1 });
  const first = calculate(plan, [receipt(25000)]);
  assert.deepEqual([first.platformCents, first.processingCents, first.organizationCents], [2500, 875, 21625]);
  const other = { ...plan, campaignId: "other", reference: "TEST-02", ...parseFees("12.34", "2.66") };
  const second = calculate(other, [{ ...receipt(25000), campaignId: other.campaignId }]);
  assert.deepEqual([second.platformCents, second.processingCents, second.organizationCents], [3085, 665, 21250]);
  assert.equal(first.agreement.platformBps, 1000);
});

test("campaign terms require both complete percentages and safe, nonnegative rates totaling at most 100%", () => {
  for (const input of ["", " ", "-1", "1e2", "1,2", "8%", "12.345", "100.01", "0x10", "NaN"]) {
    assert.throws(() => parseFees(input, "0"));
    assert.throws(() => parseFees("0", input));
  }
  assert.throws(() => parseFees("99.99", "0.02"));
  for (const rate of [-1, 1.5, NaN, Infinity, 10000, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => calculate({ ...plan, platformBps: rate }, [receipt(1)]));
  }
  const { processingBps, ...incomplete } = plan;
  assert.ok(processingBps);
  assert.throws(() => calculate(incomplete as Agreement, [receipt(1)]));
});

test("largest remainders allocate cents per receipt with stable organization, processing and platform ties", () => {
  const half = { ...plan, ...parseFees("50", "0") };
  const single = calculate(half, [receipt(2)]);
  const separate = calculate(half, [receipt(1), receipt(1, "B")]);
  assert.equal(single.organizationCents, 1);
  assert.equal(separate.organizationCents, 2);
  const twoCents = calculate({ ...plan, ...parseFees("33.33", "33.33") }, [receipt(2)]);
  assert.deepEqual([twoCents.organizationCents, twoCents.processingCents, twoCents.platformCents], [1, 1, 0]);
  const large = calculate(half, [receipt(Number.MAX_SAFE_INTEGER)]);
  assert.equal(large.organizationCents, 4503599627370496);
  assert.equal(large.platformCents, 4503599627370495);
  assert.equal(large.varianceCents, 0);
});

test("every line conserves exact cents after refunds and stays within one cent of its exact quota", () => {
  const rows = Array.from({ length: 401 }, (_, i) => ({ ...receipt(500, "row-" + i), refundCents: 500 - i }));
  for (const [platformBps, processingBps] of [[0, 0], [1, 1], [1234, 3210], [3333, 3333], [5000, 5000]]) {
    const result = calculate({ ...plan, platformBps, processingBps }, rows);
    assert.equal(result.varianceCents, 0);
    for (const line of result.lines) {
      const net = line.grossCents - line.refundCents;
      assert.equal(line.organizationCents + line.platformCents + line.processingCents, net);
      for (const [cents, bps] of [[line.platformCents, platformBps], [line.processingCents, processingBps],
        [line.organizationCents, 10000 - platformBps - processingBps]]) {
        assert.ok(Number.isSafeInteger(cents) && cents >= 0 && Math.abs(cents * 10000 - net * bps) < 10000);
      }
    }
  }
});
