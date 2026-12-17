import assert from "node:assert/strict";
import test from "node:test";
import { signInOptions } from "../src/lib/auth/preview";

test("only Platform preview accepts synthetic passwords and neither preview sends guardian email", () => {
  assert.deepEqual(signInOptions("platform"), { password: true, guardianEmail: false });
  for (const surface of ["bossplus", "", "unknown"]) {
    assert.deepEqual(signInOptions(surface), { password: false, guardianEmail: false });
  }
});

test("ordinary account options do not depend on the synthetic session policy", () => {
  assert.deepEqual(signInOptions(undefined), { password: true, guardianEmail: true });
});
