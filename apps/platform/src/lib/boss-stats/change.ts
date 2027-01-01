import { isSameOriginPost } from "../auth/request-security";
import { readBoundedJson } from "../communications/input";
import { type GuardedClient, verifiedCommunicationCaller } from "../communications/mutation";
import { isRecord, uuid } from "../coordination/input";
import { readDocumentBytes } from "../registration/documents";
import { reviewCommand, type StatsClient } from "./draft";
import { analyzeClip } from "./video";

const failure = (code?: string) => ({
  status: ({ PT401: 401, PT403: 403, PT409: 409, PT422: 422 } as Record<string, number>)[code ?? ""] ?? 503,
  clipId: null,
});

export async function changeStats(request: Request, game: string, client: StatsClient & GuardedClient, origin: string) {
  if (!uuid(game) || !isSameOriginPost(request, origin)) return failure("PT403");
  try {
    if (!await verifiedCommunicationCaller(client)) return failure("PT401");
    let command;
    if (request.headers.get("content-type") === "video/mp4") {
      // Verify the signed coach and the game before reading or decoding video.
      const allowed = await client.rpc("boss_stats_video", { p_game_id: game, p_command: { action: "read" } });
      if (allowed.error || !isRecord(allowed.data) || allowed.data.game_id !== game) return failure(allowed.error?.code);
      const bytes = await readDocumentBytes(request);
      command = bytes && await analyzeClip(bytes);
    } else {
      command = reviewCommand(await readBoundedJson(request, 2048));
    }
    if (!command) return failure("PT422");
    const { data, error } = await client.rpc("boss_stats_video", { p_game_id: game, p_command: command });
    if (error || !isRecord(data) || data.game_id !== game || !uuid(data.clip_id)) return failure(error?.code);
    return { status: 200, clipId: data.clip_id };
  } catch {
    return failure();
  }
}
