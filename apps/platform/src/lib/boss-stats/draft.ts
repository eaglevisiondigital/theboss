import { boundedText, collection, finiteKeys, integer, isRecord, uuid } from "../coordination/input";
import type { Json } from "../supabase/database.types";

export type StatsClient = {
  rpc(name: "boss_stats_video", args: { p_game_id: string; p_command: Json }):
    PromiseLike<{ data: unknown; error: { code?: string } | null }>;
};

export function reviewCommand(input: unknown) {
  if (!isRecord(input) || !finiteKeys(input, ["action", "clip_id", "at_ms", "points", "revision", "roster_id"]) ||
      input.action !== "review" || !uuid(input.clip_id) || !uuid(input.roster_id) ||
      !integer(input.at_ms, 1, 59999) || !integer(input.points, 0, 3) || !integer(input.revision, 0, 999999999)) return null;
  return {
    action: "review", clip_id: input.clip_id, at_ms: input.at_ms, roster_id: input.roster_id,
    points: input.points, revision: input.revision,
  };
}

export function projectStats(data: unknown, game: string) {
  if (!isRecord(data) || data.game_id !== game || !integer(data.primary_score) || !integer(data.opponent_score) ||
      !(data.clip_id === null || uuid(data.clip_id)) || !Array.isArray(data.shots) || !Array.isArray(data.lines) ||
      !Array.isArray(data.roster) || !Array.isArray(data.clips)) return null;
  const roster = collection(data.roster, row => uuid(row.id) && boundedText(row.name, 200) &&
    (row.jersey === null || boundedText(row.jersey, 30)) ? { id: row.id, name: row.name, jersey: row.jersey } : null, 500);
  const clips = collection(data.clips, row => uuid(row.id) && boundedText(row.created_at, 60) &&
    Number.isFinite(Date.parse(row.created_at)) ? { id: row.id, created: row.created_at } : null, 20);
  const known = (id: unknown): id is string => roster.some(r => r.id === id);
  const shots = collection(data.shots, row => known(row.roster_id) && integer(row.at_ms, 1, 59999) &&
    integer(row.revision) && boundedText(row.jersey, 2) && integer(row.observed_points, 1, 3) && integer(row.points, 0, 3)
    ? { rosterId: row.roster_id, at: row.at_ms, jersey: row.jersey, points: row.points,
      observed: row.observed_points, revision: row.revision } : null, 120);
  const lines = collection(data.lines, row => known(row.roster_id) && integer(row.points) &&
    integer(row.field_goals) && integer(row.threes) && integer(row.free_throws)
    ? { rosterId: row.roster_id, points: row.points, fieldGoals: row.field_goals,
      threes: row.threes, freeThrows: row.free_throws } : null, 120);
  if (roster.length !== data.roster.length || clips.length !== data.clips.length ||
      shots.length !== data.shots.length || lines.length !== data.lines.length ||
      (data.clip_id !== null) !== (lines.length > 0 && shots.length > 0)) return null;
  return { primary: data.primary_score, opponent: data.opponent_score, clipId: data.clip_id, clips, roster, shots, lines };
}

// Keep discovery separate from game loading. A missing, unavailable or
// unrelated draft must not link the current viewer to a coach screen.
export async function coachReviewPath(gameId: string, read: (signal: AbortSignal) =>
  PromiseLike<{ data: unknown; error: unknown }>) {
  try {
    const { data, error } = await read(AbortSignal.timeout(1500));
    return !error && projectStats(data, gameId) ? `/app/stats/${gameId}` : null;
  } catch {
    return null;
  }
}
