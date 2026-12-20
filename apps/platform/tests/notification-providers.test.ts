import assert from "node:assert/strict";
import test from "node:test";
import {
  configuredProviders, deliverViaProvider, type ChannelProviders, type CurrentRecipient,
  type DeliveryScope, type ExternalChannel,
} from "../src/lib/notifications/providers";

const rendered = () => ({ email: { subject: "Update", preheader: "Update", text: "Update", html: "<p>Update</p>" }, sms: "Update" });

for (const channel of ["email", "sms"] as const) {
  const scope: DeliveryScope = { channel, requestId: "notice", recipientId: "guardian", category: "registration", organizationId: "org" };
  const recipient: CurrentRecipient = {
    ...scope, sourceAuthorized: true, preferenceEnabled: true, consent: "granted", consentPolicyId: "opt-in",
    verifiedDestination: channel === "email" ? "guardian@club.invalid" : "+12025550141",
  };
  const calls: ExternalChannel[] = [];
  function fixture<C extends ExternalChannel>(name: C) {
    const adapter = {
      supportsIdempotency: true,
      send: async () => {
        calls.push(name);
        return { accepted: true as const, providerReference: "local" };
      },
    };
    return {
      enabled: true, provider: { id: name, configurationId: "local", adapter },
      approval: { channel: name, providerId: name, configurationId: "local", policyId: "local", consentPolicyId: "opt-in", releaseId: "fixture" },
    };
  }
  const providers = { email: fixture("email"), sms: fixture("sms") };
  function deliver(slots: ChannelProviders, current: CurrentRecipient | null = recipient) {
    return deliverViaProvider(scope, "key", rendered, slots, async () => current);
  }

  test(`W1-L94 ${channel} stays off without each approval, its own adapter, configuration and switch`, async () => {
    calls.length = 0;
    const slot = providers[channel];
    for (const disabled of [
      { enabled: false }, { provider: null }, { approval: null },
      ...["channel", "providerId", "configurationId", "policyId", "consentPolicyId", "releaseId"].map(field =>
        ({ approval: { ...slot.approval, [field]: "" } })),
      { provider: { ...slot.provider, configurationId: "unreviewed" } },
      { provider: { ...slot.provider, id: "changed" } },
    ]) {
      assert.equal(await deliver({ ...providers, [channel]: { ...slot, ...disabled } }), "disabled");
    }
    assert.equal(await deliver(configuredProviders), "disabled");
    assert.equal(calls.length, 0);
  });

  test(`W1-L94 ${channel} needs exact current authority, verified address, preference and consent`, async () => {
    calls.length = 0;
    assert.equal(await deliver(providers, null), "suppressed");
    const denied: Partial<CurrentRecipient>[] = [
      { organizationId: "other" }, { recipientId: "sibling" }, { category: "fees" }, { requestId: "old" },
      { channel: channel === "sms" ? "email" : "sms" }, { sourceAuthorized: false }, { preferenceEnabled: false },
      { consent: "withdrawn" }, { consent: "unknown" }, { consentPolicyId: "previous" },
      { verifiedDestination: null }, { verifiedDestination: "unknown\nrecipient" },
    ];
    for (const change of denied) assert.equal(await deliver(providers, { ...recipient, ...change }), "suppressed");
    assert.equal(calls.length, 0);
    assert.equal(await deliver(providers), "sent");
    assert.deepEqual(calls, [channel]);
  });

  test(`W1-L94 ${channel} rechecks release after resolving consent`, async () => {
    calls.length = 0;
    const slots = { email: fixture("email"), sms: fixture("sms") };
    assert.equal(await deliverViaProvider(scope, "key", rendered, slots, async () => {
      slots[channel].enabled = false;
      return recipient;
    }), "disabled");
    assert.equal(calls.length, 0);
  });
}
