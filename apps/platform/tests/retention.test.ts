import test from "node:test";
import assert from "node:assert/strict";
import { planRetention, type RetentionRecord, type RetentionPolicy } from "../src/lib/privacy/retention";

// All durations and references below are synthetic.
const on = "2028-03-01";
const record: RetentionRecord = {
  id: "one", recordClass: "private_media", retentionStartsOn: "2028-02-28",
  deletionConditionsMet: true, legalHold: false, openHolds: [],
};
const policy: RetentionPolicy = {
  ownerReview: "fixture-only", legalReview: "fixture-only",
  rules: { private_media: { disposition: "expire", days: 2 }, audit: { disposition: "retain" } },
  holdCriteria: { review: { reviewAfterDays: 1 }, case: { reviewAfterDays: null } },
};

test("no class is scheduled by default, after a partial review, or for an omitted class", () => {
  assert.equal(planRetention([record], on).records[0].outcome, "unconfigured");
  for (const partial of [{ ownerReview: " " }, { legalReview: "" }, { rules: {} }]) {
    assert.equal(planRetention([record], on, { ...policy, ...partial }).records[0].outcome, "unconfigured");
  }
});

test("the dry run honors each class, deletion conditions and the exact calendar boundary", () => {
  const inventory = [record, { ...record, id: "two", recordClass: "audit" as const },
    { ...record, id: "three", deletionConditionsMet: false }];
  const plan = planRetention(inventory, on, policy);
  assert.deepEqual(plan.records.map(row => row.outcome), ["would_remove", "retained", "waiting"]);
  assert.equal(plan.records[0].dueOn, on);
  assert.equal(planRetention([record], "2028-02-29", policy).records[0].outcome, "waiting");
  assert.equal(plan.destructiveProcessing, false);
  assert.equal(plan.mode, "dry-run");
  assert.equal(inventory.length, 3);
});

test("impossible dates, clock errors and invalid periods cannot make records eligible", () => {
  for (const days of [0, -1, 1.2, Number.MAX_SAFE_INTEGER, Infinity]) {
    const invalid = { ...policy, rules: { private_media: { disposition: "expire" as const, days } } };
    assert.equal(planRetention([record], on, invalid).records[0].outcome, "unconfigured");
  }
  assert.equal(planRetention([record], "invalid", policy).records[0].outcome, "unconfigured");
  assert.equal(planRetention([{ ...record, retentionStartsOn: "2027-02-29" }], on, policy).records[0].outcome, "unconfigured");
});

test("legal flags and open holds override due dates, including unknown and overdue holds", () => {
  const hold = (criterion: string) => ({ ...record, openHolds: [{ criterion, since: "2028-02-28" }] });
  const rows = planRetention([{ ...record, legalHold: true }, hold("review"), hold("case"), hold("unknown")], on, policy).records;
  assert.ok(rows.every(row => row.outcome === "held"));
  assert.equal(rows[1].reviewOn, "2028-02-29");
  assert.equal(rows[2].reviewOn, undefined);
});
