import "server-only";
import { uuidPattern } from "../admin/input";
import { createClient } from "../supabase/server";
import { parseWatchSource } from "./source";

type WatchRpcResult = PromiseLike<{ data: unknown; error: { code?: string } | null }>;
type WatchReadArgs = { p_team_id: string };
type WatchSetArgs = WatchReadArgs & { p_expected_revision: number; p_source_url: string | null };
export type WatchClient = {
  rpc(name: "boss_engage_team_video_read", args: WatchReadArgs): WatchRpcResult;
  rpc(name: "boss_engage_team_video_set", args: WatchSetArgs): WatchRpcResult;
};

export async function readTeamVideo(teamId: string) {
  if (!uuidPattern.test(teamId)) return null;
  const client = await createClient() as unknown as WatchClient;
  const { data, error } = await client.rpc("boss_engage_team_video_read", { p_team_id: teamId });
  if (error) {
    if (error.code === "PT401" || error.code === "PT403") return null;
    throw new Error("Team video is unavailable");
  }
  if (!data || typeof data !== "object") return null;
  const row = data as Record<string, unknown>;
  if (row.team_id !== teamId.toLowerCase() || typeof row.team_name !== "string" ||
    typeof row.organization_id !== "string" || !uuidPattern.test(row.organization_id) ||
    typeof row.revision !== "number" || !Number.isSafeInteger(row.revision) || row.revision < 0) return null;
  return {
    teamName: row.team_name,
    organizationId: row.organization_id,
    canManage: row.can_manage === true,
    revision: row.revision,
    source: typeof row.source_url === "string" ? parseWatchSource(row.source_url) : null,
  };
}
