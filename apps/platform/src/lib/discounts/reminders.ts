import "server-only";
import { createClient } from "../supabase/server";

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
