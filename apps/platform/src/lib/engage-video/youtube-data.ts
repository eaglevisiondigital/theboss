import "server-only";
import { uuidPattern } from "../admin/input";
import { createClient } from "../supabase/server";
import { youtubeChannelId, youtubeVideoId } from "./youtube-archive";

type Result = PromiseLike<{ data: unknown; error: { code?: string } | null }>;
export type YoutubeClient = {
  rpc(name: "boss_engage_youtube_settings", args: { p_organization_id: string }): Result;
  rpc(name: "boss_engage_youtube_team_archives", args: { p_team_id: string }): Result;
  rpc(name: "boss_engage_youtube_change", args: {
    p_organization_id: string; p_revision: number; p_action: string; p_value: string | null; p_game_id: string | null;
  }): Result;
};

function row(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function games(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 40).flatMap(item => {
    const { id, title, video_id: videoId } = row(item);
    if (typeof title !== "string" || !title || title.length > 200) return [];
    return [{ id: typeof id === "string" && uuidPattern.test(id) ? id : null, title, videoId: youtubeVideoId(videoId) ? videoId : null }];
  });
}

export async function readYouTubeSettings(organizationId: string, client?: YoutubeClient) {
  const caller = client ?? await createClient() as unknown as YoutubeClient;
  const { data, error } = await caller.rpc("boss_engage_youtube_settings", { p_organization_id: organizationId });
  const entry = row(data);
  const { channel_id: channelId, rights_status: rights, revision } = entry;
  if (error || entry.organization_id !== organizationId.toLowerCase() || typeof revision !== "number" ||
    !Number.isSafeInteger(revision) || revision < 0 ||
    (rights !== "pending" && rights !== "confirmed" && rights !== "withdrawn")) return null;
  return { revision, rights, channelId: youtubeChannelId(channelId) ? channelId : null, games: games(entry.games) };
}

export async function readTeamYouTubeArchive(teamId: string) {
  const client = await createClient() as unknown as YoutubeClient;
  const { data, error } = await client.rpc("boss_engage_youtube_team_archives", { p_team_id: teamId });
  const entry = row(data);
  if (error || !youtubeChannelId(entry.channel_id)) return null;
  return { channelId: entry.channel_id, games: games(entry.games) };
}
