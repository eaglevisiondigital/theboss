import assert from "node:assert/strict";
import test from "node:test";
import {
  completeGuardianEmail, guardianEmailCode, guardianEmailVerified, parseGuardianConsentRequest, parseGuardianEmailRequest,
  readGuardianConsentChoices, startGuardianEmail,
} from "../src/lib/auth/guardian-email";

const requestId = "12345678-1234-4123-8123-123456789012";

test("guardian email accepts only the two explicit self-service purposes", () => {
  assert.deepEqual(parseGuardianEmailRequest(new URLSearchParams({
    email: " guardian@example.invalid ", purpose: "enroll",
  })), { email: "guardian@example.invalid", purpose: "enroll" });
  for (const input of [
    "email=guardian%40example.invalid&purpose=recover&purpose=enroll",
    "email=guardian%40example.invalid&purpose=phone", "email=guardian&purpose=recover",
    "email=guardian%40example.invalid&purpose=enroll&contact_source=import",
    "email=guardian%40example.invalid&purpose=enroll&next=https%3A%2F%2Fexample.invalid",
  ]) assert.equal(parseGuardianEmailRequest(new URLSearchParams(input)), null);
});

test("guardian enrollment may create an Auth identity, while recovery is for existing accounts", async () => {
  const calls: unknown[] = [];
  const auth = { signInWithOtp: async (input: unknown) => {
    calls.push(input);
    return { error: null };
  } };
  const email = "guardian@example.invalid";
  const origin = "https://platform.boss.invalid";
  await startGuardianEmail(auth, { email, purpose: "enroll" }, origin);
  await startGuardianEmail(auth, { email, purpose: "recover" }, origin);
  const emailRedirectTo = `${origin}/auth/guardian-email/callback`;
  assert.deepEqual(calls, [
    { email, options: { shouldCreateUser: true, emailRedirectTo } },
    { email, options: { shouldCreateUser: false, emailRedirectTo } },
  ]);
});

test("the verification callback only accepts one bounded provider code", () => {
  assert.equal(guardianEmailCode(new URLSearchParams({ code: requestId })), requestId);
  for (const input of ["code=a", "code=https://example.invalid", `code=${requestId}&code=${requestId}`]) {
    assert.equal(guardianEmailCode(new URLSearchParams(input)), null);
  }
});

test("consent categories are explicit and unset categories default to false", () => {
  assert.deepEqual(parseGuardianConsentRequest(new URLSearchParams({
    request_id: requestId, marketing: "yes",
  })), {
    requestId,
    choices: { enrollment: false, fundraising: false, marketing: true, sms: false },
  });
  for (const input of [
    `request_id=${requestId}&enrollment=yes&enrollment=yes`,
    `request_id=${requestId}&sms=true`,
    `request_id=${requestId}&guardian_person_id=${requestId}`,
    "request_id=invalid&marketing=yes",
  ]) assert.equal(parseGuardianConsentRequest(new URLSearchParams(input)), null);
});

test("guardian consent renders only verified sessions and finite choice values", () => {
  const choices = { enrollment: true, fundraising: false, marketing: false, sms: false };
  assert.deepEqual(readGuardianConsentChoices({ verified: true, choices: { ...choices, email: "private" } }), choices);
  assert.equal(readGuardianConsentChoices({ verified: false, choices }), null);
  assert.equal(readGuardianConsentChoices({ verified: true, choices: { ...choices, sms: "true" } }), null);
  assert.equal(guardianEmailVerified({ email_confirmed: true }), false);
});

test("email exchange only completes after recording verified provenance", async () => {
  let proofCalls = 0;
  let signOuts = 0;
  const auth = {
    exchangeCodeForSession: async (code: string) => {
      assert.equal(code, requestId);
      return { data: { user: { email_confirmed_at: "2026-12-02T00:00:00Z" } }, error: null };
    },
    signOut: async (options: { scope: "local" }) => {
      assert.deepEqual(options, { scope: "local" });
      signOuts += 1;
      return { error: new Error("Session revocation unavailable") };
    },
  };
  const rpc = { rpc: async (name: string, args: unknown) => {
    assert.equal(name, "boss_guardian_email");
    assert.deepEqual(args, { p_action: "verify" });
    proofCalls += 1;
    return { data: { verified: proofCalls === 1 }, error: null };
  } };
  assert.equal(await completeGuardianEmail(auth, rpc, requestId), true);
  assert.equal(signOuts, 0);
  assert.equal(await completeGuardianEmail(auth, rpc, requestId), false);
  assert.equal(signOuts, 1);
});

test("an unconfirmed email session is cleared without recording consent or verification", async () => {
  let signOuts = 0;
  const auth = {
    exchangeCodeForSession: async () => ({ data: { user: {} }, error: null }),
    signOut: async () => { signOuts += 1; },
  };
  const rpc = { rpc: async () => { throw new Error("Unconfirmed session cannot call the RPC"); } };
  assert.equal(await completeGuardianEmail(auth, rpc, requestId), false);
  assert.equal(signOuts, 1);
});
