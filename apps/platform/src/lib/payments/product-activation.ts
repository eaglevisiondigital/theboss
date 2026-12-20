import { uuid } from "./input";
import { decimalAmount } from "./providers/contracts";
import { certificationChecklist, sameScope, validScope, type CertificationPacket, type RailScope } from "./readiness";

type ProductScope = RailScope & Readonly<{ productRevisionId: string }>;

export type ProductAgreement = ProductScope & Readonly<{
  agreementRevisionId: string;
  signedAgreementId: string;
  ownerApprovalId: string;
  effectiveFromMs: number;
  effectiveUntilMs: number;
}>;

export type RenewalTerms = Readonly<{
  agreementRevisionId: string;
  termsRevisionId: string;
  ownerApprovalId: string;
  cancellationPolicyId: string;
  downgradePolicyId: string;
}> & (
  | Readonly<{ mode: "no_renewal" }>
  | Readonly<{
      mode: "manual" | "recurring";
      nextProductRevisionId: string;
      nextPriceMinor: string;
      cadenceId: string;
      noticePolicyId: string;
      sellerCreditPolicyId: string;
    }>
);

type ProductPacket = Readonly<{
  certification?: CertificationPacket;
  agreement?: ProductAgreement;
  renewal?: RenewalTerms;
  release?: Readonly<{
    agreementRevisionId: string;
    termsRevisionId: string;
    productActivationId: string;
    recurringCertificationId?: string;
    recurringPolicyId?: string;
  }>;
}>;

function validTerms(terms: RenewalTerms, agreement: ProductAgreement) {
  if (terms.agreementRevisionId !== agreement.agreementRevisionId ||
      ![terms.termsRevisionId, terms.ownerApprovalId, terms.cancellationPolicyId, terms.downgradePolicyId].every(uuid)) return false;
  if (terms.mode === "no_renewal") return true;
  return (terms.mode === "manual" || terms.mode === "recurring")
    && [terms.nextProductRevisionId, terms.cadenceId, terms.noticePolicyId, terms.sellerCreditPolicyId].every(uuid)
    && typeof terms.nextPriceMinor === "string" && decimalAmount(terms.nextPriceMinor) !== null;
}

/** For review of an exact product revision. No defaults for price, renewal, downgrade or release. */
export function productActivationChecklist(scope: ProductScope, atMs: number, packet: ProductPacket = {}) {
  const rail = certificationChecklist(scope, packet.certification);
  const missing: string[] = [...rail.missing];
  const { agreement, renewal, release } = packet;
  const current = agreement && validScope(scope) && sameScope(scope, agreement)
    && [scope.productRevisionId, agreement.agreementRevisionId, agreement.signedAgreementId, agreement.ownerApprovalId].every(uuid)
    && scope.productRevisionId === agreement.productRevisionId
    && [atMs, agreement.effectiveFromMs, agreement.effectiveUntilMs].every(Number.isSafeInteger)
    && agreement.effectiveFromMs <= atMs && atMs < agreement.effectiveUntilMs;
  if (!current) missing.push("configuredAgreement");
  const terms = current && renewal && validTerms(renewal, agreement);
  if (!terms) missing.push("renewalTerms");
  const exactRelease = terms && release && release.agreementRevisionId === agreement.agreementRevisionId
    && release.termsRevisionId === renewal.termsRevisionId;
  if (!exactRelease || !uuid(release.productActivationId)) missing.push("productActivation");
  if (renewal?.mode === "recurring") {
    if (!exactRelease || !uuid(release.recurringCertificationId)) missing.push("recurringCertification");
    if (!exactRelease || !uuid(release.recurringPolicyId)) missing.push("recurringPolicy");
  }
  return { ...rail, missing };
}
