import { test } from "node:test";
import assert from "node:assert/strict";
import { productActivationChecklist } from "../src/lib/payments/product-activation";

const id = (n: number) => `50000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const scope = {
  organizationId: id(1), accountId: id(2), routeId: id(3), currency: "USD", method: "card", productRevisionId: id(4),
} as const;
const agreement = {
  ...scope, agreementRevisionId: id(5), signedAgreementId: id(6), ownerApprovalId: id(7),
  effectiveFromMs: 100, effectiveUntilMs: 200,
};
const renewal = {
  agreementRevisionId: id(5), termsRevisionId: id(8), ownerApprovalId: id(9), cancellationPolicyId: id(10),
  downgradePolicyId: id(11), mode: "recurring", nextProductRevisionId: id(12), nextPriceMinor: "1200",
  cadenceId: id(13), noticePolicyId: id(14), sellerCreditPolicyId: id(15),
} as const;
const release = {
  agreementRevisionId: id(5), termsRevisionId: id(8), productActivationId: id(16),
  recurringCertificationId: id(17), recurringPolicyId: id(18),
};
const certification = { ...scope, evidence: {
  providerAccount: id(19), providerSandbox: id(20), secureCollection: id(21), credentialResolver: id(22),
  privateWorker: id(23), operationalRail: id(24), acceptanceAuthorization: id(25),
} };
const packet = { agreement, renewal, release, certification };

test("W1-L224 paid products start with no configured approval, provider or renewal terms", () => {
  const result = productActivationChecklist(scope, 100);
  assert.equal(result.enabled, false);
  assert.deepEqual(result.missing, [
    "providerAccount", "providerSandbox", "secureCollection", "credentialResolver", "privateWorker",
    "operationalRail", "acceptanceAuthorization", "configuredAgreement", "renewalTerms", "productActivation",
  ]);
});

test("W1-L224 a different product, route or agreement window invalidates dependent terms and release", () => {
  for (const result of [
    productActivationChecklist(scope, 99, packet),
    productActivationChecklist(scope, 200, packet),
    productActivationChecklist({ ...scope, productRevisionId: id(50) }, 100, packet),
    productActivationChecklist({ ...scope, routeId: id(51) }, 100, packet),
  ]) {
    for (const key of ["configuredAgreement", "renewalTerms", "productActivation"]) assert.ok(result.missing.includes(key));
  }
});

test("W1-L224 renewal does not infer price, cancellation, downgrade, seller terms or recurring authority", () => {
  for (const change of [{ nextPriceMinor: "1.00" }, { cancellationPolicyId: "" }, { downgradePolicyId: "" },
    { sellerCreditPolicyId: "" }, { agreementRevisionId: id(99) }]) {
    const result = productActivationChecklist(scope, 100, { ...packet, renewal: { ...renewal, ...change } });
    assert.ok(result.missing.includes("renewalTerms"));
  }
  assert.deepEqual(productActivationChecklist(scope, 100, {
    ...packet, release: { ...release, recurringCertificationId: undefined, recurringPolicyId: undefined },
  }).missing, ["recurringCertification", "recurringPolicy"]);
  assert.ok(productActivationChecklist(scope, 100, {
    ...packet, release: { ...release, termsRevisionId: id(99) },
  }).missing.includes("productActivation"));
});

test("W1-L224 a complete product packet never switches on card, ACH or automatic renewal", () => {
  for (const method of ["card", "ach"] as const) {
    const result = productActivationChecklist({ ...scope, method }, 100, {
      ...packet, agreement: { ...agreement, method }, certification: { ...certification, method },
    });
    assert.deepEqual(result, { enabled: false, reason: "decision_34", missing: [] });
  }
});
