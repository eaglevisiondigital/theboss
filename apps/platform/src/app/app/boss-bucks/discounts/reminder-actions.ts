"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { discountReminderPreference } from "@/lib/discounts/reminders";
import { discountsPath } from "@/lib/discounts/discovery";

const account = discountsPath + "?surface=account";

export async function updateDiscountReminderPreference(form: FormData) {
  await requireSession(account);
  const enabled = form.get("enabled");
  if (enabled !== "yes" && enabled !== "no") return;

  const saved = await discountReminderPreference(enabled === "yes");
  redirect(account + (saved === null ? "&reminders=unavailable" : "&reminders=saved") + "#discount-reminders");
}
