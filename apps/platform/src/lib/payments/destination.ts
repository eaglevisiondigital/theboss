import { paymentRecord, uuid } from "./input";
import { fundsHold } from "./readiness";

type SettlementScope = Readonly<{
  organizationId: string;
  accountId: string;
  currency: string;
  settlementMode: "direct_provider" | "platform_managed";
}>;

// These are internal references only. Bank details stay outside BOSS.
export type DestinationReference = Readonly<{
  organizationId: string;
  accountId: string;
  currency: string;
  railId: string;
  destinationRevisionId: string;
  payeeId: string;
  approvalId: string | null;
  revokedAtMs: number | null;
}>;

export function reviewDestination(scope: SettlementScope, value: unknown) {
  if (scope.settlementMode !== "platform_managed" || !paymentRecord(value)
    || !uuid(scope.organizationId) || !uuid(scope.accountId) || !/^[A-Z]{3}$/.test(scope.currency)
    || value.organizationId !== scope.organizationId || value.accountId !== scope.accountId
    || value.currency !== scope.currency || Object.keys(value).some(key => ![
      "organizationId", "accountId", "currency", "railId", "destinationRevisionId", "payeeId", "approvalId", "revokedAtMs",
    ].includes(key))) return null;
  const { railId, destinationRevisionId, payeeId, approvalId, revokedAtMs } = value;
  if (!uuid(railId) || !uuid(destinationRevisionId) || !uuid(payeeId)
    || (approvalId !== null && !uuid(approvalId))
    || (revokedAtMs !== null && (typeof revokedAtMs !== "number" || !Number.isSafeInteger(revokedAtMs)))) return null;

  const reference: DestinationReference = Object.freeze({
    organizationId: scope.organizationId, accountId: scope.accountId, currency: scope.currency,
    railId, destinationRevisionId, payeeId, approvalId, revokedAtMs,
  });
  const state = revokedAtMs !== null ? "revoked" : approvalId === null ? "approval_missing" : "review_required";
  return { ...fundsHold, reference, state } as const;
}
