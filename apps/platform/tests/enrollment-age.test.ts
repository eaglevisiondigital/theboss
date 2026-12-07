import assert from "node:assert/strict";
import test from "node:test";
import { enrollmentAgeYears } from "../src/lib/enrollment/age";
import { matchesConditions } from "../src/lib/registration/forms";

const date = new Date("2026-12-02T00:00:00.000Z");

test("enrollment applies age on the UTC birthday", () => {
  assert.equal(enrollmentAgeYears("2008-12-02", date), 18);
  assert.equal(enrollmentAgeYears("2008-12-03", date), 17);
  assert.equal(enrollmentAgeYears("2026-12-02", date), 0);
});

test("missing, malformed, impossible and future birth dates remain unknown", () => {
  for (const value of ["", "12/02/2008", "2008-02-30", "2007-02-29", "0000-12-02", "2026-12-03"]) {
    assert.equal(enrollmentAgeYears(value, date), undefined);
  }
});

test("an age-conditioned application field never treats unknown age as eligible", () => {
  const fieldRules = [{ source: "participant_age", op: "lt", value: 18 }] as const;
  assert.equal(matchesConditions([...fieldRules], {}, enrollmentAgeYears("", date), {}), false);
  assert.equal(matchesConditions([...fieldRules], {}, enrollmentAgeYears("2026-12-03", date), {}), false);
  assert.equal(matchesConditions([...fieldRules], {}, enrollmentAgeYears("2008-12-03", date), {}), true);
});
