import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import test from "node:test";

test("the actual server configuration and webhook route fail closed before processing", () => {
  const output = execFileSync(process.execPath,["--conditions=react-server","--import","tsx","scripts/check-payment-gate.ts"],{encoding:"utf8"});
  assert.match(output,/External processing blocked/);
});
