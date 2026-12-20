"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { applyMediaControl, mediaControl, type MediaClient } from "@/lib/private-media/contracts";
import { createClient } from "@/lib/supabase/server";

export async function updatePrivateMedia(_prior: string, form: FormData): Promise<string> {
  await requireSession("/app/media");
  const command = mediaControl(form);
  if (!command) return "Check the media details and try again.";
  try {
    const client = await createClient() as unknown as MediaClient;
    if (await applyMediaControl(client, command)) {
      revalidatePath("/app/media");
      return command.p_action === "remove" ? "Removed from BOSS views." : "Media permissions updated.";
    }
  } catch {
    // The same message covers an unavailable backend or changed authority.
  }
  return "This media change is unavailable.";
}
