import { createECDH } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import webPush from "web-push";
import { isRecord, uuid } from "../communications/input";
import { allowedPushEndpoint, type EngageRpc } from "../engage-parity/contracts";
import { parsePublicEnvironment } from "../env/validation";
import type { Json } from "../supabase/database.types";

const publicKeyFormat = /^[A-Za-z0-9_-]{87}$/;
const privateKeyFormat = /^[A-Za-z0-9_-]{43}$/;
const authSecretFormat = /^[A-Za-z0-9_-]{22}$/;

type Environment = (name: string) => string | undefined;

export function expiryPushConfig(read: Environment = name => process.env[name]) {
  if (read("BOSS_DISCOUNTS_EXPIRY_PUSH_ENABLED") !== "true") return null;
  const publicKey = read("BOSS_DISCOUNTS_EXPIRY_VAPID_PUBLIC_KEY");
  const privateKey = read("BOSS_DISCOUNTS_EXPIRY_VAPID_PRIVATE_KEY");
  const token = read("BOSS_DISCOUNTS_EXPIRY_WORKER_JWT");
  if (!publicKey || !publicKeyFormat.test(publicKey) || !privateKey || !privateKeyFormat.test(privateKey) ||
    !token || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) return null;
  try {
    // Reject a rotated or mistyped key pair before claiming any work.
    const signingKey = createECDH("prime256v1");
    signingKey.setPrivateKey(Buffer.from(privateKey, "base64url"));
    if (signingKey.getPublicKey().toString("base64url") !== publicKey) return null;
    const environment = parsePublicEnvironment({
      NEXT_PUBLIC_SUPABASE_URL: read("NEXT_PUBLIC_SUPABASE_URL"),
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: read("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
      NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: read("NEXT_PUBLIC_BOSS_PREVIEW_SURFACE"),
      NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: read("NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF"),
    });
    const projectRef = read("BOSS_DISCOUNTS_EXPIRY_SUPABASE_PROJECT_REF");
    if (environment.supabaseUrl !== `https://${projectRef}.supabase.co`) return null;
    // Local scope and time checks are a preflight. The RPC server authenticates
    // the signature and grants only claim, authorize and finish to this worker.
    const now = Date.now() / 1000;
    const claims: unknown = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    if (!isRecord(claims) || claims.role !== "boss_discounts_push_worker" ||
      claims.iss !== environment.supabaseUrl + "/auth/v1" ||
      typeof claims.exp !== "number" || !Number.isSafeInteger(claims.exp) || claims.exp <= now ||
      (claims.nbf !== undefined && (typeof claims.nbf !== "number" || !Number.isSafeInteger(claims.nbf) || claims.nbf > now))) return null;
    return { environment, token, vapid: { publicKey, privateKey, subject: "https://theboss.biz" } };
  } catch {
    return null;
  }
}

export function parseExpirySubscription(value: unknown): Record<string, Json> | null {
  if (!isRecord(value) || typeof value.endpoint !== "string" || !allowedPushEndpoint(value.endpoint)) return null;
  if (value.operation === "remove") return { p_endpoint: value.endpoint };
  if (value.operation !== "subscribe" || typeof value.publicKey !== "string" || !publicKeyFormat.test(value.publicKey) ||
    typeof value.authSecret !== "string" || !authSecretFormat.test(value.authSecret)) return null;
  return { p_endpoint: value.endpoint, p_public_key: value.publicKey, p_auth_secret: value.authSecret };
}

export async function runExpiryPush(read: Environment = name => process.env[name]) {
  const config = expiryPushConfig(read);
  if (!config) return null;
  const client = createClient(config.environment.supabaseUrl, config.environment.supabasePublishableKey, {
    accessToken: async () => config.token,
    global: { fetch: (input, init) => fetch(input, { ...init, redirect: "error", signal: AbortSignal.timeout(5_000) }) },
  }) as unknown as EngageRpc;
  const claim = await client.rpc("boss_discounts_expiry_push_claim", { p_limit: 32 });
  if (claim.error || !Array.isArray(claim.data) || claim.data.length > 32) throw new Error("Expiry push work could not be claimed.");
  // A malformed batch must never fan out duplicate notifications.
  const ids = new Set<string>();
  const jobs = claim.data.map((job: unknown) => {
    if (!isRecord(job) || !uuid(job.id) || !uuid(job.lease_id) || ids.has(job.id.toLowerCase())) {
      throw new Error("Invalid expiry push lease.");
    }
    ids.add(job.id.toLowerCase());
    return { id: job.id, lease_id: job.lease_id };
  });
  const results = await Promise.all(jobs.map(async job => {
    const lease = { p_id: job.id, p_lease: job.lease_id };
    const authorization = await client.rpc("boss_discounts_expiry_push_authorize", lease);
    if (authorization.error) return false;
    if (authorization.data === null) return true;
    const subscription = authorization.data;
    let result = "failed";
    if (isRecord(subscription) && typeof subscription.endpoint === "string" && allowedPushEndpoint(subscription.endpoint) &&
      typeof subscription.public_key === "string" && publicKeyFormat.test(subscription.public_key) &&
      typeof subscription.auth_secret === "string" && authSecretFormat.test(subscription.auth_secret)) {
      try {
        await webPush.sendNotification({
          endpoint: subscription.endpoint, keys: { p256dh: subscription.public_key, auth: subscription.auth_secret },
        }, "Discounts membership expiry reminder", {
          vapidDetails: config.vapid, TTL: 300, timeout: 5_000, topic: job.id.replaceAll("-", ""),
        });
        result = "sent";
      } catch (error) {
        const status = error instanceof webPush.WebPushError ? error.statusCode : 0;
        if (status === 410 || status === 404) result = "expired_subscription";
        else if (!status || status === 429 || status >= 500) result = "retry";
      }
    }
    const finish = await client.rpc("boss_discounts_expiry_push_finish", {
      ...lease, p_result: result,
    });
    return !finish.error && finish.data === true;
  }));
  if (results.some(result => !result)) throw new Error("Expiry push deliveries could not all be recorded.");
  return results.length;
}
