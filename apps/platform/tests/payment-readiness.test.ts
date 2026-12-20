import { test } from "node:test";
import assert from "node:assert/strict";
import { certificationChecklist, inspectPrivatePaymentWork } from "../src/lib/payments/readiness";
import type { ProviderAccountContext } from "../src/lib/payments/providers/contracts";

const id = (n: number) => `50000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const scope = { organizationId: id(1), accountId: id(2), routeId: id(3), currency: "USD", method: "card" } as const;
const account: ProviderAccountContext = {
  id: scope.accountId, organizationId: scope.organizationId, currency: "USD", provider: "nmi",
  merchantReference: "synthetic", environment: "sandbox", verified: true, country: "US", capabilities: ["card_sale"],
};
const work = { ...scope, checkoutId: id(4) };
const packet = { ...scope, evidence: {
  providerAccount: id(5), providerSandbox: id(6), secureCollection: id(7), credentialResolver: id(8),
  privateWorker: id(9), operationalRail: id(10), acceptanceAuthorization: id(11),
} };

test("W1-L295 requires seven separate records for the exact rail", () => {
  const required = Object.keys(packet.evidence);
  assert.deepEqual(certificationChecklist(scope).missing, required);
  for (const key of required) {
    const incomplete = { ...packet, evidence: { ...packet.evidence, [key]: "yes" } };
    assert.deepEqual(certificationChecklist(scope, incomplete).missing, [key]);
  }
  for (const change of [{ organizationId: id(20) }, { accountId: id(21) }, { routeId: id(22) },
    { currency: "CAD" }, { method: "ach" as const }]) {
    assert.deepEqual(certificationChecklist({ ...scope, ...change }, packet).missing, required);
  }
});

test("W1-L295 private work rejects instrument data, invalid identities and unsupported methods", () => {
  for (const change of [{ organizationId: id(2) }, { checkoutId: "" }, { accountId: id(1) },
    { method: "ach" as const }, { currency: "EUR" }, { token: "private" }, { enabled: true }]) {
    assert.equal(inspectPrivatePaymentWork(account, { ...work, ...change }, packet), null);
  }
  assert.equal(inspectPrivatePaymentWork({ ...account, verified: false }, work, packet), null);
});

test("W1-L295 even complete card and ACH packets stop before a claim or provider call", () => {
  for (const method of ["card", "ach"] as const) {
    const result = inspectPrivatePaymentWork({ ...account, capabilities: ["ach", "card_sale"] },
      { ...work, method }, { ...packet, method });
    assert.deepEqual(result, {
      enabled: false, reason: "decision_34", missing: [], checkoutId: id(4), state: "blocked",
    });
  }
});
