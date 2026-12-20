import test from "node:test";
import assert from "node:assert/strict";
import { planAccountDeletion } from "../src/lib/account/deletion-plan";
import type { RetentionPolicy } from "../src/lib/privacy/retention";

const authUserId = "00000000-0000-4000-8100-000000000101";
const request = {
  id: "00000000-0000-4000-8100-000000000103", authUserId,
  requested_at: "2028-01-01T12:00:00Z", status: "requested" as const,
};
const record = {
  id: "a", recordClass: "account" as const, authUserId, retentionStartsOn: "2028-01-01",
  deletionConditionsMet: true, legalHold: false, openHolds: [],
};
const on = "2028-02-01";
const policy: RetentionPolicy = {
  ownerReview: "test", legalReview: "test", holdCriteria: { pending: { reviewAfterDays: 2 } },
  rules: { account: { disposition: "expire", days: 1 }, membership: { disposition: "retain" } },
};

test("D07 requires a current request and never selects another account's records", () => {
  for (const input of [null, { ...request, status: "withdrawn" as const }, { ...request, requested_at: "2030-01-01" }]) {
    assert.equal(planAccountDeletion(input, [record], on, policy), null);
  }
  const prior = { ...record, authUserId: "00000000-0000-4000-8100-000000000102", id: "b" };
  const plan = planAccountDeletion(request, [prior, record], on);
  assert.deepEqual(plan?.records, [{ id: "a", recordClass: "account", outcome: "unconfigured" }]);
});

test("D07 plans for both apps preserve retained classes and unresolved holds even after review is due", () => {
  const inventory = [
    record, { ...record, id: "b", recordClass: "membership" as const },
    { ...record, id: "c", openHolds: [{ criterion: "pending", since: "2028-01-01" }] },
  ];
  const forged = { ...policy, mode: "execute", destructiveProcessing: true };
  const plan = planAccountDeletion(request, inventory, on, forged);
  assert.equal(plan?.mode, "dry-run");
  assert.equal(plan?.destructiveProcessing, false);
  assert.deepEqual(plan?.records.map(entry => entry.outcome), ["would_remove", "retained", "held"]);
  assert.equal(plan?.records[2].reviewOn, "2028-01-03");
  assert.equal(inventory.length, 3);
});
