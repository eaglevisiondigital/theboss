"use server";

import { requireSession } from "@/lib/auth/session";
import { invitationCommand, projectInvitationResult, type InvitationClient, type InvitationState } from "@/lib/invitations/contract";
import { createClient } from "@/lib/supabase/server";

export async function submitInvitation(_prior: InvitationState, form: FormData): Promise<InvitationState> {
  await requireSession("/app/invitations");
  const command = invitationCommand(form);
  if (!command) return { message: "Check the invitation details and try again." };
  try {
    const client = await createClient() as unknown as InvitationClient;
    const { data, error } = await client.rpc("boss_wave2_invitations", command);
    const state = error ? null : projectInvitationResult(command.p_action, data);
    return state ?? { message: "This invitation action is unavailable." };
  } catch {
    return { message: "This invitation action is unavailable." };
  }
}
