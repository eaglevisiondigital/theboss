"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { discountReminderPreference, saveExpiryPushSubscription } from "@/lib/discounts/reminders";
import { discountsPath } from "@/lib/discounts/discovery";
import { expiryPushConfig } from "@/lib/discounts/expiry-push";

const account = discountsPath + "?surface=account";

export async function updateDiscountReminderPreference(form: FormData) {
  await requireSession(account);
  const enabled = form.get("enabled");
  if (enabled !== "yes" && enabled !== "no") return;

  const saved = await discountReminderPreference(enabled === "yes");
  redirect(account + (saved === null ? "&reminders=unavailable" : "&reminders=saved") + "#discount-reminders");
}

export async function updateExpiryPushSubscription(value: unknown) {
  await requireSession(account);
  return Boolean(expiryPushConfig()) && await saveExpiryPushSubscription(value);
}
