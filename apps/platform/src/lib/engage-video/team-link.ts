import { youtubeVideoId } from "./youtube-archive";

export function teamVideoLabel(
  video: { canManage: boolean; source: unknown } | null,
  archive: { games: readonly { videoId: string | null }[] } | null,
) {
  if (!video) return null;
  if (video.source) return "Watch Live";
  if (video.canManage) return "Team video";
  return archive?.games.some(game => youtubeVideoId(game.videoId)) ? "Game archives" : null;
}
