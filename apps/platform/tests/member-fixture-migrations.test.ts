import assert from "node:assert/strict";
import test from "node:test";
import { fixtureMigrations } from "../src/lib/member/deals-fixture";

const rpc = "20261229111340_merchant_discounts.sql";
const history = "20261230110000_merchant_intake_history.sql";
const consent = "20261230113000_discount_intake_consent.sql";
const files = [consent, "202601_base.sql", rpc, history, "20261231_other.sql", "notes.md"];
const identity = (file: string) => file;

test("standalone fixtures keep unrelated migrations without installing the optional feed", () => {
  assert.deepEqual(fixtureMigrations(files, undefined, identity), ["202601_base.sql", "20261231_other.sql"]);
});

test("reviewed merchant SQL installs once before intake with or without a checkout copy", () => {
  const expected = ["202601_base.sql", rpc, history, consent, "20261231_other.sql"];
  assert.deepEqual(fixtureMigrations(files, rpc, identity), expected);
  assert.deepEqual(fixtureMigrations(files.filter(f => f !== rpc), rpc, identity), expected);
  assert.throws(() => fixtureMigrations(files, "different", identity), /differs/);
});
