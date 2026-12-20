import test from "node:test";
import assert from "node:assert/strict";
import { documentReminder, planDocumentCleanup, runDocumentReminder } from "../src/lib/registration/document-jobs";

const organizationId = "00000000-0000-4000-8100-000000000001";
const participantId = "00000000-0000-4000-8100-000000000002";
const recipientId = "00000000-0000-4000-8100-000000000003";
const id = "00000000-0000-4000-8100-000000000004";
const source = {
  id, organizationId, participantId, registrationActive: true, classification: "standard" as const,
  status: "missing" as const, dueOn: "2028-03-01",
};
const authority = {
  organizationId, participantId, recipientId, current: true, canViewDocuments: true, canReceiveCommunications: true,
};
const policy = {
  approval: "fixture-only", clinicalApproval: null, categories: ["standard", "medical"], daysBeforeDue: [1],
} as const;
const today = "2028-02-29";

test("reminders require reviewed scope, the current recipient and an exact active registration", () => {
  assert.equal(documentReminder(source, authority, today, "email"), null);
  for (const stale of [{ organizationId: id }, { participantId: id }, { current: false }, { canViewDocuments: false },
    { canReceiveCommunications: false }, { recipientId: "" }]) {
    assert.equal(documentReminder(source, { ...authority, ...stale }, today, "email", policy), null);
  }
  for (const mismatch of [{ registrationActive: false }, { classification: "identity" }, { status: "submitted" },
    { status: "upload_pending" }, { status: "waived" }, { dueOn: null }, { dueOn: "2028-02-30" }] as const) {
    assert.equal(documentReminder({ ...source, ...mismatch }, authority, today, "email", policy), null);
  }
});

test("clinical reminders need an additional ruling and omit private details", () => {
  const medical = { ...source, classification: "medical" as const, title: "PRIVATE_FILE" };
  assert.equal(documentReminder(medical, authority, today, "sms", policy), null);
  const message = documentReminder(medical, authority, today, "sms", { ...policy, clinicalApproval: "fixture" });
  assert.equal(message?.template, "registration-document");
  assert.doesNotMatch(JSON.stringify(message), /medical|PRIVATE_FILE|participantId|title/);
});

test("eligible renewal reminders use the silent email and SMS provider slots on the scheduled day only", async () => {
  const approved = { ...source, status: "approved" as const };
  for (const channel of ["email", "sms"] as const) {
    const receipt = await runDocumentReminder(approved, authority, today, channel, policy);
    assert.equal(receipt?.status, "disabled");
    assert.equal(receipt?.channel, channel);
    assert.equal(receipt?.template, "registration-document");
    assert.equal(await runDocumentReminder(approved, authority, "2028-02-28", channel, policy), null);
    assert.equal(await runDocumentReminder(approved, authority, "2028-03-02", channel, policy), null);
  }
});

test("document cleanup uses the shared hold and dry-run rules and never selects other classes", () => {
  const record = {
    id, recordClass: "registration_document" as const, legalHold: false, deletionConditionsMet: true,
    retentionStartsOn: "2028-02-01", openHolds: [],
  };
  assert.equal(planDocumentCleanup([record], today).records[0].outcome, "unconfigured");
  const plan = planDocumentCleanup([record, { ...record, id: "held", legalHold: true },
    { ...record, id: "other", recordClass: "membership" }], today, {
    ownerReview: "test", legalReview: "test", holdCriteria: {},
    rules: { registration_document: { days: 1, disposition: "expire" } },
  });
  assert.deepEqual(plan.records.map(entry => entry.outcome), ["would_remove", "held"]);
  assert.equal(plan.destructiveProcessing, false);
});
