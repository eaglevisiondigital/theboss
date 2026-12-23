import test from "node:test";
import assert from "node:assert/strict";
import { documentReminder, documentReminderQueue, planDocumentCleanup, runDocumentReminder } from "../src/lib/registration/document-jobs";
import type { EmailRequest } from "../src/lib/notifications/email";
import type { SmsRequest } from "../src/lib/notifications/providers";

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

test("W1-L88 each authorized reminder slot reaches only the local adapter once, including concurrent retries", async () => {
  const sends: (EmailRequest | SmsRequest)[] = [];
  const provider = {
    id: "fixture", configurationId: "local",
    adapter: {
      supportsIdempotency: true,
      async send(request: EmailRequest | SmsRequest) {
        sends.push(request);
        return { accepted: true as const, providerReference: "synthetic-private" };
      },
    },
  };
  const approval = {
    providerId: provider.id, configurationId: provider.configurationId,
    policyId: "fixture", releaseId: "fixture", consentPolicyId: "fixture",
  };
  let granted = true;
  const queue = documentReminderQueue({
    enabled: { email: true, sms: true },
    providers: {
      email: { enabled: true, provider, approval: { ...approval, channel: "email" } },
      sms: { enabled: true, provider, approval: { ...approval, channel: "sms" } },
    },
    platformOrigin: "https://club.invalid",
    resolve: async scope => ({
      ...scope, sourceAuthorized: true, preferenceEnabled: true,
      consent: granted ? "granted" : "withdrawn", consentPolicyId: approval.consentPolicyId,
      verifiedDestination: scope.channel === "sms" ? "+12025550141" : "guardian@club.invalid",
    }),
  });
  const renewal = {
    ...source, id: "ab000000-0000-4000-8100-000000000004", status: "approved" as const,
    classification: "medical" as const, title: "Private diagnosis",
  };
  const reviewed = { ...policy, clinicalApproval: "fixture", daysBeforeDue: [1, 0] };
  for (const channel of ["email", "sms"] as const) {
    const [first, replay] = await Promise.all([
      queue.run(renewal, authority, today, channel, reviewed),
      queue.run({ ...renewal, id: renewal.id.toUpperCase() }, authority, today, channel, reviewed),
    ]);
    assert.equal(first?.status, "sent");
    assert.equal(first, replay);
    assert.equal(await queue.run(renewal, { ...authority, current: false }, today, channel, reviewed), null);
  }
  granted = false;
  for (const channel of ["email", "sms"] as const) {
    assert.equal((await queue.run(renewal, authority, renewal.dueOn, channel, reviewed))?.status, "suppressed");
  }
  assert.equal(sends.length, 2);
  assert.ok("template" in sends[0] && sends[0].template.text.includes(renewal.dueOn));
  assert.ok("text" in sends[1] && sends[1].text.includes(renewal.dueOn));
  assert.doesNotMatch(JSON.stringify(sends), /Private diagnosis|medical|ab000000|8100-000000000002/);
  assert.deepEqual(queue.history().map(row => row.status), ["sent", "sent", "suppressed", "suppressed"]);
  assert.doesNotMatch(JSON.stringify(queue.history()), /guardian|club\.invalid|1202555|2028-|synthetic-private|8100-/);
});
