import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewDestination } from "../src/lib/payments/destination";

const id = (n: number) => `50000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const scope = { organizationId: id(1), accountId: id(2), currency: "USD", settlementMode: "platform_managed" } as const;
const ref = {
  organizationId: id(1), accountId: id(2), currency: "USD", railId: id(3), destinationRevisionId: id(4),
  payeeId: id(5), approvalId: null, revokedAtMs: null,
};

test("W1-L296 managed references cannot cross account, organization, currency or duplicate a direct payout", () => {
  for (const change of [{ accountId: id(9) }, { organizationId: id(8) }, { currency: "CAD" },
    { settlementMode: "direct_provider" as const }]) {
    assert.equal(reviewDestination({ ...scope, ...change }, ref), null);
  }
});

test("W1-L296 a destination accepts internal IDs only", () => {
  for (const change of [{ bankAccount: "private" }, { routing: "private" }, { destinationRevisionId: "12345678" },
    { railId: "provider-secret" }, { paid: true }, { approvalId: true }]) {
    assert.equal(reviewDestination(scope, { ...ref, ...change }), null);
  }
});

test("W1-L296 pending, supplied and revoked references all leave payouts blocked", () => {
  assert.equal(reviewDestination(scope, ref)?.state, "approval_missing");
  const supplied = { ...ref, approvalId: id(7) };
  const result = reviewDestination(scope, supplied);
  assert.equal(result?.state, "review_required");
  assert.equal(result?.enabled, false);
  assert.equal(result?.reason, "decision_34");
  assert.ok(Object.isFrozen(result?.reference));
  const revoked = reviewDestination(scope, { ...supplied, revokedAtMs: 1 });
  assert.equal(revoked?.state, "revoked");
  assert.equal(revoked?.enabled, false);
});
