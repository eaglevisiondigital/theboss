import { uuid } from "./input";
import { providerKeys, type ExternalMethod, type ProviderAccountContext } from "./providers/contracts";

// Evidence references describe a review packet. No combination of them authorizes execution.
export const fundsHold = Object.freeze({ enabled: false, reason: "decision_34" } as const);

export type RailScope = Readonly<{
  organizationId: string;
  accountId: string;
  routeId: string;
  currency: string;
  method: ExternalMethod;
}>;

export function validScope(scope: RailScope) {
  return [scope.organizationId, scope.accountId, scope.routeId].every(uuid)
    && /^[A-Z]{3}$/.test(scope.currency) && (scope.method === "card" || scope.method === "ach");
}

export function sameScope(a: RailScope, b: RailScope) {
  return a.organizationId === b.organizationId && a.accountId === b.accountId
    && a.routeId === b.routeId && a.currency === b.currency && a.method === b.method;
}

const certificationChecks = [
  "providerAccount", "providerSandbox", "secureCollection", "credentialResolver",
  "privateWorker", "operationalRail", "acceptanceAuthorization",
] as const;

export type CertificationPacket = RailScope & Readonly<{
  evidence: Partial<Record<typeof certificationChecks[number], string>>;
}>;

export function certificationChecklist(scope: RailScope, packet?: CertificationPacket) {
  const references = packet && validScope(scope) && sameScope(scope, packet) ? packet.evidence : null;
  const missing = certificationChecks.filter(key => !uuid(references?.[key]));
  return { ...fundsHold, missing };
}

type PrivateWork = RailScope & Readonly<{ checkoutId: string }>;

// Private review only. There is no queue consumer, operation claim or access to a resolver here.
export function inspectPrivatePaymentWork(
  account: ProviderAccountContext,
  work: PrivateWork,
  packet?: CertificationPacket,
) {
  if (!validScope(work) || !uuid(work.checkoutId)
    || Object.keys(work).some(k => !["checkoutId", "organizationId", "accountId", "routeId", "currency", "method"].includes(k))
    || !providerKeys.includes(account.provider) || !account.verified
    || account.id !== work.accountId || account.organizationId !== work.organizationId
    || account.currency !== work.currency
    || !account.capabilities.includes(work.method === "card" ? "card_sale" : "ach")) return null;

  return {
    ...certificationChecklist(work, packet),
    checkoutId: work.checkoutId,
    state: "blocked",
  } as const;
}
