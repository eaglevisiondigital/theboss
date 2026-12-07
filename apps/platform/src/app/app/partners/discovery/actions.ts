"use server";

import { revalidatePath } from "next/cache";
import { verifiedCommunicationCaller } from "@/lib/communications/mutation";
import { createClient } from "@/lib/supabase/server";
import { projectPartnerLibrary, readPartnerSave } from "@/lib/partners/customer-library";

export async function savePartnerCategory(_state: string, form: FormData): Promise<string> {
  const preference = readPartnerSave(form);
  if (!preference) return "Review the selected favorite.";
  try {
    const client = await createClient();
    if (!await verifiedCommunicationCaller(client)) return "Sign in again to update your favorites.";
    const { data, error } = await client.rpc("boss_partners_mutate", {
      command: { action: "customer_library.set", ...preference },
    });
    if (error || !projectPartnerLibrary(data)) return "Your favorite could not be confirmed.";
    revalidatePath("/app/partners/discovery");
    return preference.saved ? "Favorite saved." : "Favorite removed.";
  } catch {
    return "Your favorite could not be confirmed.";
  }
}
