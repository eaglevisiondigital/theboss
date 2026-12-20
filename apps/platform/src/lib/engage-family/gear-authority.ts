import { uuid } from "../communications/input";

export type GearScope = Readonly<{
  adultId: string;
  householdId: string;
  participantId: string;
  teamId: string;
}>;

// Trusted reviews only. A viewer invitation, family relationship or shared address is insufficient.
export type GearAuthorityReview = GearScope & Readonly<{
  relationshipId: string;
  authority: "caretaker" | "guardian";
  evidenceRef: string;
  reviewerId: string;
  decision: "verified" | "denied";
  reviewedAt: number;
  expiresAt: number;
  revokedAt: number | null;
}>;

export function hasCurrentGearReview(scope: GearScope, review: GearAuthorityReview | null, now: number): boolean {
  return review !== null && review.decision === "verified" && review.revokedAt === null
    && (review.authority === "caretaker" || review.authority === "guardian")
    && [scope.adultId, scope.householdId, scope.participantId, scope.teamId,
      review.relationshipId, review.evidenceRef, review.reviewerId].every(uuid)
    && review.adultId === scope.adultId && review.householdId === scope.householdId
    && review.participantId === scope.participantId && review.teamId === scope.teamId
    && review.reviewerId !== scope.adultId && review.reviewerId !== scope.participantId
    && scope.adultId !== scope.participantId
    && [now, review.reviewedAt, review.expiresAt].every(Number.isSafeInteger)
    && review.reviewedAt <= now && now < review.expiresAt;
}

// Even independently verified authority cannot authorize a Wallet charge under Decision 34.
export function gearWalletTender(scope: GearScope, review: GearAuthorityReview | null, now: number) {
  return {
    allowed: false,
    blockedBy: "Decision 34",
    authorityVerified: hasCurrentGearReview(scope, review, now),
  } as const;
}
