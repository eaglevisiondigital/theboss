import assert from "node:assert/strict";
import { test } from "node:test";
import webPush from "web-push";
import { expiryPushConfig, parseExpirySubscription, runExpiryPush } from "../src/lib/discounts/expiry-push";
import { BOSS_SUPABASE_PROJECT_REF, BOSS_SUPABASE_URL } from "../src/lib/env/validation";

const keys = webPush.generateVAPIDKeys();
const endpoint = "https://fcm.googleapis.com/synthetic-device";
const authSecret = "a".repeat(22);
const id = "10000000-0000-4000-8000-000000000001";
const lease = "10000000-0000-4000-8000-000000000002";
const token = (claims: Record<string, unknown> = {}) => "e30." + Buffer.from(JSON.stringify({
  iss: BOSS_SUPABASE_URL + "/auth/v1", role: "boss_discounts_push_worker", exp: Math.floor(Date.now() / 1000) + 600,
  ...claims,
})).toString("base64url") + ".c3ludGhldGlj";
const env = {
  BOSS_DISCOUNTS_EXPIRY_PUSH_ENABLED: "true",
  BOSS_DISCOUNTS_EXPIRY_SUPABASE_PROJECT_REF: BOSS_SUPABASE_PROJECT_REF,
  BOSS_DISCOUNTS_EXPIRY_VAPID_PUBLIC_KEY: keys.publicKey,
  BOSS_DISCOUNTS_EXPIRY_VAPID_PRIVATE_KEY: keys.privateKey,
  BOSS_DISCOUNTS_EXPIRY_WORKER_JWT: token(),
  NEXT_PUBLIC_SUPABASE_URL: BOSS_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_abcdefghijklmn0123456789",
};
const source = (overrides: Record<string, string | undefined> = {}) =>
  (name: string) => ({ ...env, ...overrides })[name];

test("disabled or incomplete expiry delivery makes no Supabase or Web Push call", async t => {
  const fetch = t.mock.method(globalThis, "fetch", () => { throw new Error("Unexpected network call"); });
  const push = t.mock.method(webPush, "sendNotification", () => { throw new Error("Unexpected network call"); });
  assert.equal(await runExpiryPush(source({ BOSS_DISCOUNTS_EXPIRY_PUSH_ENABLED: "false" })), null);
  assert.equal(await runExpiryPush(source({ BOSS_DISCOUNTS_EXPIRY_WORKER_JWT: undefined })), null);
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(push.mock.callCount(), 0);
});

test("expiry delivery accepts only an enabled worker bound to the configured issuer", () => {
  assert.equal(expiryPushConfig(source())?.vapid.publicKey, keys.publicKey);
  for (const claims of [{ role: "service_role" }, { iss: "https://elsewhere.invalid/auth/v1" }, { exp: 1 }]) {
    assert.equal(expiryPushConfig(source({ BOSS_DISCOUNTS_EXPIRY_WORKER_JWT: token(claims) })), null);
  }
  assert.equal(expiryPushConfig(source({ BOSS_DISCOUNTS_EXPIRY_SUPABASE_PROJECT_REF: "aaaaaaaaaaaaaaaaaaaa" })), null);
});

test("expiry subscription accepts scoped browser credentials and rejects an untrusted endpoint", () => {
  const input = { operation: "subscribe", endpoint, publicKey: keys.publicKey, authSecret };
  assert.deepEqual(parseExpirySubscription(input), { p_endpoint: endpoint, p_public_key: keys.publicKey, p_auth_secret: authSecret });
  assert.deepEqual(parseExpirySubscription({ operation: "remove", endpoint }), { p_endpoint: endpoint });
  assert.equal(parseExpirySubscription({ ...input, endpoint: "https://fcm.googleapis.com.synthetic.invalid/device" }), null);
  assert.equal(parseExpirySubscription({ ...input, authSecret: "incorrect" }), null);
});

test("worker sends only a generic leased expiry reminder and records its outcome", async t => {
  const calls: { path: string; body: unknown }[] = [];
  t.mock.method(globalThis, "fetch", async (input: string | URL, init: RequestInit) => {
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer " + env.BOSS_DISCOUNTS_EXPIRY_WORKER_JWT);
    const path = new URL(input).pathname;
    calls.push({ path, body: JSON.parse(String(init.body)) });
    if (path.endsWith("_claim")) return Response.json([{ id, lease_id: lease }]);
    if (path.endsWith("_authorize")) return Response.json({ endpoint, public_key: keys.publicKey, auth_secret: authSecret });
    if (path.endsWith("_finish")) return Response.json(true);
    assert.fail("Unexpected RPC " + path);
  });
  const push = t.mock.method(webPush, "sendNotification", async () => ({}));
  assert.equal(await runExpiryPush(source()), 1);
  assert.deepEqual(calls, [
    { path: "/rest/v1/rpc/boss_discounts_expiry_push_claim", body: { p_limit: 32 } },
    { path: "/rest/v1/rpc/boss_discounts_expiry_push_authorize", body: { p_id: id, p_lease: lease } },
    { path: "/rest/v1/rpc/boss_discounts_expiry_push_finish", body: { p_id: id, p_lease: lease, p_result: "sent" } },
  ]);
  assert.equal(push.mock.callCount(), 1);
  assert.equal(push.mock.calls[0].arguments[1], "Discounts membership expiry reminder");
});

test("a job whose authorization changes after claim never reaches the provider", async t => {
  t.mock.method(globalThis, "fetch", async (input: string | URL) => {
    const path = new URL(input).pathname;
    if (path.endsWith("_claim")) return Response.json([{ id, lease_id: lease }]);
    if (path.endsWith("_authorize")) return Response.json(null);
    assert.fail("Unexpected RPC " + path);
  });
  const push = t.mock.method(webPush, "sendNotification", () => { throw new Error("Unexpected push"); });
  assert.equal(await runExpiryPush(source()), 1);
  assert.equal(push.mock.callCount(), 0);
});

test("expiry delivery records transient, expired and permanent provider failures distinctly", async t => {
  const outcomes: unknown[] = [];
  t.mock.method(globalThis, "fetch", async (input: string | URL, init: RequestInit) => {
    const path = new URL(input).pathname;
    if (path.endsWith("_claim")) return Response.json([{ id, lease_id: lease }]);
    if (path.endsWith("_authorize")) return Response.json({ endpoint, public_key: keys.publicKey, auth_secret: authSecret });
    if (path.endsWith("_finish")) {
      outcomes.push(JSON.parse(String(init.body)).p_result);
      return Response.json(true);
    }
    assert.fail("Unexpected RPC " + path);
  });
  const failures = [429, 503, 404, 410, 400];
  const push = t.mock.method(webPush, "sendNotification", async () => {
    const status = failures.shift();
    if (status === undefined) throw new Error("Synthetic network failure");
    throw new webPush.WebPushError("Synthetic provider failure", status, {}, "", endpoint);
  });
  for (let attempt = 0; attempt < 6; attempt++) assert.equal(await runExpiryPush(source()), 1);
  assert.equal(push.mock.callCount(), 6);
  assert.deepEqual(outcomes, ["retry", "retry", "expired_subscription", "expired_subscription", "failed", "retry"]);
});

test("W1-L239 a mismatched VAPID key pair or future worker credential cannot claim work", async t => {
  const fetch = t.mock.method(globalThis, "fetch", () => assert.fail("Unexpected request"));
  const mismatched = webPush.generateVAPIDKeys();
  assert.equal(await runExpiryPush(source({ BOSS_DISCOUNTS_EXPIRY_VAPID_PUBLIC_KEY: mismatched.publicKey })), null);
  const future = token({ nbf: Math.floor(Date.now() / 1000) + 300 });
  assert.equal(await runExpiryPush(source({ BOSS_DISCOUNTS_EXPIRY_WORKER_JWT: future })), null);
  assert.equal(fetch.mock.callCount(), 0);
});

test("W1-L239 failed worker authentication, duplicate claims and oversized batches stop before delivery", async t => {
  const job = { id, lease_id: lease };
  const replies = [new Response(null, { status: 401 }), Response.json([job, job]), Response.json(Array(33).fill(job))];
  const fetch = t.mock.method(globalThis, "fetch", async () => replies.shift());
  const push = t.mock.method(webPush, "sendNotification", () => assert.fail("Unexpected push"));
  for (let i = 0; i < 3; i++) await assert.rejects(runExpiryPush(source()), /[Ee]xpiry push/);
  assert.equal(fetch.mock.callCount(), 3);
  assert.equal(push.mock.callCount(), 0);
});
