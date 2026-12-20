import assert from "node:assert/strict";
import test from "node:test";
import { gearWalletTender, hasCurrentGearReview, type GearAuthorityReview } from "../src/lib/engage-family/gear-authority";

const scope = {
  adultId: crypto.randomUUID(),
  householdId: crypto.randomUUID(),
  participantId: crypto.randomUUID(),
  teamId: crypto.randomUUID(),
};
const review: GearAuthorityReview = {
  ...scope, reviewerId: crypto.randomUUID(), evidenceRef: crypto.randomUUID(), relationshipId: crypto.randomUUID(),
  authority: "guardian", decision: "verified", reviewedAt: 100, expiresAt: 200, revokedAt: null,
};

test("Decision 34 blocks gear tender for both independently verified roles and all viewers", () => {
  for (const authority of ["caretaker", "guardian"] as const) {
    const withRequestFlags = { ...review, authority, enabled: true, fundsApproved: true };
    assert.deepEqual(gearWalletTender(scope, withRequestFlags, 100), {
      authorityVerified: true, allowed: false, blockedBy: "Decision 34",
    });
  }
  assert.equal(gearWalletTender(scope, null, 150).allowed, false);
  assert.equal(hasCurrentGearReview(scope, { ...review, authority: "grandparent" } as unknown as GearAuthorityReview, 150), false);
});

test("a family review cannot follow a different adult, household, participant or team", () => {
  for (const key of Object.keys(scope)) {
    assert.equal(hasCurrentGearReview({ ...scope, [key]: crypto.randomUUID() }, review, 150), false);
  }
});

test("self review, missing evidence, denial, expiry and revocation fail closed", () => {
  for (const failure of [
    { reviewerId: scope.adultId }, { reviewerId: scope.participantId }, { evidenceRef: "" },
    { decision: "denied" as const }, { revokedAt: 130 }, { expiresAt: Infinity },
  ]) {
    assert.equal(hasCurrentGearReview(scope, { ...review, ...failure }, 150), false);
  }
  assert.equal(hasCurrentGearReview(scope, review, 99), false);
  assert.equal(hasCurrentGearReview(scope, review, 200), false);
});
