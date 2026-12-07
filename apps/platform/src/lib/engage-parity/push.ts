import "server-only";
import { createClient } from "@supabase/supabase-js";
import webPush from "web-push";
import { isRecord, uuid } from "../communications/input";
import { getPublicEnvironment } from "../env/public";
import { allowedPushEndpoint, type EngageRpc } from "./contracts";

export function engagePushConfig() {
  const publicKey = process.env.BOSS_ENGAGE_VAPID_PUBLIC_KEY;
  const privateKey = process.env.BOSS_ENGAGE_VAPID_PRIVATE_KEY;
  const workerKey = process.env.BOSS_ENGAGE_PUSH_SUPABASE_KEY;
  if (!publicKey || !privateKey || !workerKey ||
    !/^[A-Za-z0-9_-]{87}$/.test(publicKey) || !/^[A-Za-z0-9_-]{43}$/.test(privateKey)) return null;
  return { publicKey, privateKey, workerKey, subject: "https://theboss.biz" };
}

export async function sendEngagePush() {
  const config = engagePushConfig();
  if (!config) return 0;
  try {
    const environment = getPublicEnvironment();
    const client = createClient(environment.supabaseUrl, config.workerKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }) as unknown as EngageRpc;
    const work = await client.rpc("boss_engage_push_claim", { p_limit: 32 });
    if (work.error || !Array.isArray(work.data)) return 0;
    const processed = await Promise.all(work.data.map(async row => {
      if (!isRecord(row) || !uuid(row.id) || !uuid(row.lease_id)) return false;
      let result = "failed";
      if (typeof row.endpoint === "string" && allowedPushEndpoint(row.endpoint) &&
        typeof row.public_key === "string" && typeof row.auth_secret === "string") {
        try {
          await webPush.sendNotification({
            endpoint: row.endpoint, keys: { p256dh: row.public_key, auth: row.auth_secret },
          }, "Team schedule updated", { vapidDetails: config, TTL: 300, urgency: "high", timeout: 5_000 });
          result = "sent";
        } catch (error) {
          const status = error instanceof webPush.WebPushError ? error.statusCode : 0;
          if (!status || status === 429 || status >= 500) result = "retry";
        }
      }
      const completion = await client.rpc("boss_engage_push_finish", {
        p_id: row.id, p_lease: row.lease_id, p_result: result,
      });
      return completion.data === true && !completion.error;
    }));
    return processed.filter(Boolean).length;
  } catch { return 0; }
}
