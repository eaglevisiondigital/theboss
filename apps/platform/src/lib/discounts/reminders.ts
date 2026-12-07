import "server-only";
import { createClient } from "../supabase/server";
import type { EngageRpc } from "../engage-parity/contracts";
import { parseExpirySubscription } from "./expiry-push";

type RemindersClient = {
  rpc(name: "boss_discounts_reminder_preference", args: { p_enabled?: boolean }):
    Promise<{ data: unknown; error: unknown }>;
};

export async function discountReminderPreference(enabled?: boolean) {
  try {
    const client = await createClient() as unknown as RemindersClient;
    const { data, error } = await client.rpc("boss_discounts_reminder_preference", { p_enabled: enabled });
    return error || typeof data !== "boolean" ? null : data;
  } catch {
    return null;
  }
}

export async function saveExpiryPushSubscription(value: unknown) {
  const args = parseExpirySubscription(value);
  if (!args) return false;
  try {
    const client = await createClient() as unknown as EngageRpc;
    const { data, error } = await client.rpc("boss_discounts_expiry_push_subscription", args);
    return !error && data === true;
  } catch {
    return false;
  }
}
