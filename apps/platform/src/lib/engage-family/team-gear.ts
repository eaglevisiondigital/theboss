import "server-only";
import { isRecord } from "@/lib/communications/input";
import { createClient } from "@/lib/supabase/server";
import type { FamilyAccessRpc } from "./contracts";

export async function loadTeamGearName(teamId: string) {
  const client = await createClient() as unknown as FamilyAccessRpc;
  const result = await client.rpc("boss_engage_team_follow", { p_action: "gear", p_team: teamId });
  return !result.error && isRecord(result.data) && typeof result.data.team === "string" ? result.data.team : null;
}
