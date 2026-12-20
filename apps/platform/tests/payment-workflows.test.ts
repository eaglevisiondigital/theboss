import { test } from "node:test";
import assert from "node:assert/strict";
import { advanceCorrectionCase, openCorrectionCase, type CorrectionCase } from "../src/lib/payments/correction-cases";
import {
  previewOperationalSchedule, recordRecurringConsent, revokeRecurringConsent, reviewRecurringConsent,
} from "../src/lib/payments/recurring";

const id = (n: number) => `50000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const context = {
  organizationId: id(1), personId: id(2), planId: id(3), termsRevisionId: id(4), active: true, chargeAuthorized: true,
  method: { id: id(5), personId: id(2), organizationId: id(1), revokedAtMs: null },
};
const start = Date.parse("2026-01-01T00:00:00Z");
const end = start + 3600000;
const input = {
  plan_id: id(3), method_id: id(5), starts_at: new Date(start).toISOString(),
  ends_at: new Date(end).toISOString(), accepted: true,
};
const create = { action: "consent.create", request_id: id(6), input };
const revoke = { action: "consent.revoke", request_id: id(7), input: { consent_id: id(8) } };
const record = () => {
  const consent = recordRecurringConsent(create, context, id(8), start - 100);
  assert.ok(consent);
  return consent;
};

test("W1-L298 recurring consent needs an explicit choice on the exact authorized plan and saved method", () => {
  for (const change of [{ accepted: false }, { method_id: id(2) }, { plan_id: id(5) }, { ends_at: input.starts_at },
    { enabled: true }, { profile_reference: "private" }, { chargeAuthorized: true }]) {
    assert.equal(recordRecurringConsent({ ...create, input: { ...input, ...change } }, context, id(8), start), null);
  }
  for (const change of [{ active: false }, { chargeAuthorized: false }, { organizationId: id(9) }, { personId: id(9) },
    { method: { ...context.method, revokedAtMs: start } }]) {
    assert.equal(recordRecurringConsent(create, { ...context, ...change }, id(8), start), null);
  }
  assert.equal(recordRecurringConsent(create, context, id(8), end), null);
});

test("W1-L298 consent records stay inactive across start, expiry, new terms and loss of authority", () => {
  const consent = record();
  assert.ok(Object.isFrozen(consent));
  assert.equal(consent.execution, "inactive");
  assert.equal(reviewRecurringConsent(consent, context, start - 1), "pending");
  assert.equal(reviewRecurringConsent(consent, context, start), "recorded");
  assert.equal(reviewRecurringConsent(consent, context, end), "expired");
  assert.equal(reviewRecurringConsent(consent, { ...context, termsRevisionId: id(11) }, start), "authority_missing");
  assert.equal(reviewRecurringConsent(consent, { ...context, chargeAuthorized: false }, start), "authority_missing");
  assert.equal(reviewRecurringConsent(consent, {
    ...context, method: { ...context.method, revokedAtMs: start },
  }, start), "revoked");
});

test("W1-L298 only the same person and consent can revoke, and replay preserves the original time", () => {
  const consent = record();
  assert.equal(revokeRecurringConsent(consent, revoke, id(1), start), null);
  assert.equal(revokeRecurringConsent(consent, { ...revoke, input: { consent_id: id(9) } }, id(2), start), null);
  const revoked = revokeRecurringConsent(consent, revoke, id(2), start);
  assert.ok(revoked);
  assert.equal(revokeRecurringConsent(revoked, revoke, id(2), end), revoked);
  assert.equal(reviewRecurringConsent(revoked, context, start), "revoked");
});

const schedule = {
  scheduleId: id(9), organizationId: id(1), firstAtMs: start, intervalMs: 1000,
  endsAtMs: end, lastReviewedAtMs: null,
};

test("W1-L298 a recurring review needs consent at the slot and at inspection and never collects", () => {
  const consent = record();
  const recurring = { ...schedule, task: "recurring", consent, context } as const;
  assert.deepEqual(previewOperationalSchedule(recurring, start + 9500), {
    enabled: false, reason: "decision_34", task: "recurring", scheduleId: id(9), reviewAtMs: start + 9000,
  });
  const revoked = revokeRecurringConsent(consent, revoke, id(2), start);
  assert.ok(revoked);
  for (const change of [{ consent: revoked }, { organizationId: id(6) }, { firstAtMs: start - 5 },
    { context: { ...context, active: false } }, { lastReviewedAtMs: start }]) {
    assert.equal(previewOperationalSchedule({ ...recurring, ...change }, start)?.reviewAtMs, null);
  }
  assert.equal(previewOperationalSchedule({ ...recurring, endsAtMs: end + 1 }, end)?.reviewAtMs, null);
});

test("W1-L298 manual previews never schedule a job, backfill or repeat a reviewed window", () => {
  for (const task of ["reconciliation", "refund_review", "dispute_review"] as const) {
    const plan = { ...schedule, task };
    assert.equal(previewOperationalSchedule(plan, start - 1)?.reviewAtMs, null);
    assert.equal(previewOperationalSchedule(plan, start)?.enabled, false);
    assert.equal(previewOperationalSchedule(plan, end)?.reviewAtMs, null);
    assert.equal(previewOperationalSchedule(plan, start + 3500)?.reviewAtMs, start + 3000);
    assert.equal(previewOperationalSchedule({ ...plan, lastReviewedAtMs: start + 3000 }, start + 3500)?.reviewAtMs, null);
    for (const change of [{ intervalMs: 0 }, { intervalMs: 0.5 }, { endsAtMs: start }, { lastReviewedAtMs: end }]) {
      assert.equal(previewOperationalSchedule({ ...plan, ...change }, start), null);
    }
  }
});

const leg = {
  organizationId: id(1), paymentId: id(10), allocationId: id(11), method: "card",
  currency: "USD", remainingMinor: 1200,
} as const;
const reviewer = { organizationId: id(1), actorId: id(12), permission: "refund" } as const;
const disputeReviewer = { ...reviewer, permission: "dispute" } as const;

test("W1-L298 case review requires an exact external leg, a bounded amount and current scope", () => {
  for (const amount of [-1, 0, 0.5, 1201, Infinity]) {
    assert.equal(openCorrectionCase(id(13), "refund", leg, amount, reviewer, start), null);
  }
  for (const change of [{ allocationId: "" }, { paymentId: "" }, { organizationId: id(2) }]) {
    assert.equal(openCorrectionCase(id(13), "refund", { ...leg, ...change }, 200, reviewer, start), null);
  }
  assert.equal(openCorrectionCase(id(13), "dispute", leg, 200, reviewer, start), null);
});

test("W1-L298 a partial refund stops at review with no provider success or Wallet entry", () => {
  const opened = openCorrectionCase(id(13), "refund", leg, 200, reviewer, start);
  assert.ok(opened);
  assert.equal(advanceCorrectionCase(opened, "provider_hold", reviewer, start), null);
  assert.equal(advanceCorrectionCase(opened, "reviewing", disputeReviewer, start), null);
  assert.equal(advanceCorrectionCase(opened, "reviewing", reviewer, start - 1), null);
  const review = advanceCorrectionCase(opened, "reviewing", reviewer, start);
  assert.ok(review);
  const held = advanceCorrectionCase(review, "provider_hold", reviewer, start + 1);
  assert.ok(held);
  assert.equal(held.amountMinor, 200);
  assert.equal(held.allocationId, leg.allocationId);
  assert.equal(held.paymentId, leg.paymentId);
  assert.equal(held.enabled, false);
  assert.equal(held.reason, "decision_34");
  assert.equal(advanceCorrectionCase(held, "refunded" as CorrectionCase["stage"], reviewer, end), null);
  assert.deepEqual(held.history.map(entry => entry.stage), ["opened", "reviewing", "provider_hold"]);
  assert.equal(opened.history.length, 1);
  assert.ok(Object.isFrozen(held.history));
});

test("W1-L298 dispute evidence is reference-only and cannot send a dispute or create a win", () => {
  const opened = openCorrectionCase(id(13), "dispute", { ...leg, method: "ach" }, 1200, disputeReviewer, start);
  assert.ok(opened);
  const review = advanceCorrectionCase(opened, "reviewing", disputeReviewer, start);
  assert.ok(review);
  assert.equal(advanceCorrectionCase(review, "provider_hold", disputeReviewer, start), null);
  assert.equal(advanceCorrectionCase(review, "evidence_attached", disputeReviewer, start, "details"), null);
  const evidence = advanceCorrectionCase(review, "evidence_attached", disputeReviewer, start, id(14));
  assert.ok(evidence);
  const held = advanceCorrectionCase(evidence, "provider_hold", disputeReviewer, start);
  assert.ok(held);
  assert.equal(held.enabled, false);
  assert.equal(advanceCorrectionCase(held, "won" as CorrectionCase["stage"], disputeReviewer, start), null);
});

test("W1-L298 declined and withdrawn cases are terminal", () => {
  const opened = openCorrectionCase(id(13), "refund", leg, 200, reviewer, start);
  assert.ok(opened);
  const review = advanceCorrectionCase(opened, "reviewing", reviewer, start);
  assert.ok(review);
  for (const stage of ["declined", "withdrawn"] as const) {
    const closed = advanceCorrectionCase(review, stage, reviewer, start);
    assert.ok(closed);
    assert.equal(advanceCorrectionCase(closed, "reviewing", reviewer, end), null);
  }
});
