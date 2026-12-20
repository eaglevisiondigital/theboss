import assert from "node:assert/strict";
import test from "node:test";
import type { EmailRequest } from "../src/lib/notifications/email";
import {
  dispatchOperational, operationalDispatcher, type OperationalConfig, type OperationalMessage,
} from "../src/lib/notifications/operational";
import type { SmsRequest } from "../src/lib/notifications/providers";

const organizationId = "10000000-0000-4000-8000-000000000001";
const sourceId = "10000000-0000-4000-8000-000000000002";
const base = { requestId: "notice-01", recipientId: "guardian", organizationId };
const message = { ...base, template: "registration-document", dueOn: "2027-01-31", channel: "email" } as const;

function local() {
  const calls: (EmailRequest | SmsRequest)[] = [];
  const adapter = {
    supportsIdempotency: true,
    send: async (input: EmailRequest | SmsRequest) => {
      calls.push(input);
      return { accepted: true as const, providerReference: "private-acceptance" };
    },
  };
  const provider = { id: "synthetic", configurationId: "local", adapter };
  const approval = { providerId: provider.id, configurationId: "local", policyId: "test", releaseId: "fixture", consentPolicyId: "consent" };
  const config: OperationalConfig = {
    enabled: { email: true, sms: true },
    providers: {
      email: { enabled: true, provider, approval: { ...approval, channel: "email" } },
      sms: { enabled: true, provider, approval: { ...approval, channel: "sms" } },
    },
    platformOrigin: "https://club.invalid",
    resolve: async scope => ({
      ...scope, sourceAuthorized: true, preferenceEnabled: true, consent: "granted", consentPolicyId: "consent",
      verifiedDestination: scope.channel === "sms" ? "+12025550141" : "guardian@club.invalid",
    }),
  };
  return { config, calls };
}

test("W1-L139 default and disabled dispatch send nothing on either channel, even with adapters present", async () => {
  const { calls, config } = local();
  const queue = operationalDispatcher({ ...config, enabled: { email: false, sms: false } });
  for (const channel of ["email", "sms"] as const) {
    assert.equal((await dispatchOperational({ ...message, channel })).status, "disabled");
    assert.equal((await queue.dispatch({ ...message, channel })).status, "disabled");
  }
  assert.deepEqual(queue.history().map(item => item.status), ["disabled", "disabled"]);
  assert.deepEqual(calls, []);
});

test("W1-L139 one operational switch cannot enable the other channel", async () => {
  for (const email of [true, false]) {
    const { calls, config } = local();
    const queue = operationalDispatcher({ ...config, enabled: { email, sms: !email } });
    assert.equal((await queue.dispatch(message)).status, email ? "sent" : "disabled");
    assert.equal((await queue.dispatch({ ...message, channel: "sms" })).status, email ? "disabled" : "sent");
    assert.equal(calls.length, 1);
    assert.equal("template" in calls[0], email);
  }
});

test("W1-L139 renders fixed operational templates, deduplicates retries and keeps the log private", async () => {
  const { calls, config } = local();
  const queue = operationalDispatcher(config);
  const messages: OperationalMessage[] = [
    message, { ...base, template: "registration-decision", channel: "sms" },
    { ...base, template: "schedule-change", eventId: sourceId, channel: "email" },
    { ...base, template: "team-message", threadId: sourceId, channel: "sms" },
  ];
  for (const notice of messages) {
    const [first, second] = await Promise.all([queue.dispatch(notice), queue.dispatch(notice)]);
    assert.equal(first.status, "sent");
    assert.equal(first.key, second.key);
  }
  assert.equal(calls.length, 4);
  assert.ok("template" in calls[0] && calls[0].template.text.includes("2027-01-31"));
  assert.ok("text" in calls[1] && calls[1].text.includes("decision"));
  assert.ok("template" in calls[2] && calls[2].template.html.includes("/app/calendar?org="));
  assert.ok("text" in calls[3] && !calls[3].text.includes(sourceId));
  assert.equal(queue.history().length, 4);
  assert.doesNotMatch(JSON.stringify(queue.history()), /guardian|club\.invalid|1202555|2027-01-31|private-acceptance/);
});

test("W1-L139 bad deadlines and unsafe links never reach an adapter", async () => {
  const { calls, config } = local();
  const queue = operationalDispatcher(config);
  assert.equal((await queue.dispatch({ ...message, dueOn: "2027-02-29" })).status, "failed");
  assert.equal((await queue.dispatch({ ...base, channel: "sms", template: "team-message", threadId: "external" })).status, "failed");
  assert.equal(calls.length, 0);
});

test("W1-L139 a failed consent lookup and revoked consent produce separate safe receipts", async () => {
  const { calls, config } = local();
  const queue = operationalDispatcher({ ...config, resolve: async scope => {
    if (scope.channel === "sms") throw new Error("private detail");
    return null;
  } });
  await queue.dispatch(message);
  await queue.dispatch({ ...message, channel: "sms" });
  assert.deepEqual(queue.history().map(item => item.status), ["suppressed", "failed"]);
  assert.doesNotMatch(JSON.stringify(queue.history()), /private/);
  assert.equal(calls.length, 0);
});
