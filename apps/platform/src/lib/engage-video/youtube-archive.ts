import { uuidPattern } from "../admin/input";

const channelIdPattern = /^UC[A-Za-z0-9_-]{22}$/;
const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;
const maxFeedBytes = 512 * 1024;

export function youtubeChannelId(value: unknown): value is string {
  return typeof value === "string" && channelIdPattern.test(value);
}

export function youtubeVideoId(value: unknown): value is string {
  return typeof value === "string" && videoIdPattern.test(value);
}

export function parseYouTubeChannel(value: string): string | null {
  if (youtubeChannelId(value)) return value;
  const match = /^https:\/\/(?:www\.)?youtube\.com\/channel\/(UC[A-Za-z0-9_-]{22})\/?$/.exec(value);
  return match?.[1] ?? null;
}

export function parseYouTubeArchiveChange(form: URLSearchParams) {
  const action = form.get("action");
  const revision = form.get("revision");
  if (!revision || !/^(?:0|[1-9][0-9]{0,9})$/.test(revision) || Number(revision) > 2_147_483_647) return null;
  const keys = [...form.keys()];
  if (new Set(keys).size !== keys.length) return null;
  if (action === "channel" && keys.length === 3 && form.has("channel")) {
    const value = form.get("channel")?.trim() ?? "";
    const channel = parseYouTubeChannel(value);
    return !value || channel ? { action, revision: Number(revision), value: channel, gameId: null } : null;
  }
  if ((action === "confirm" || action === "withdraw") && keys.length === 2) {
    return { action, revision: Number(revision), value: null, gameId: null };
  }
  const gameId = form.get("game");
  const value = form.get("video");
  if (!gameId || !uuidPattern.test(gameId)) return null;
  if (action === "archive" && keys.length === 4 && youtubeVideoId(value)) {
    return { action, revision: Number(revision), value, gameId };
  }
  return action === "remove" && keys.length === 3 ? { action, revision: Number(revision), value: null, gameId } : null;
}

export function readYouTubeFeedVideoIds(feed: string, channelId: string): string[] | null {
  if (!youtubeChannelId(channelId) || feed.length > maxFeedBytes || /<!DOCTYPE|<!ENTITY/i.test(feed)) return null;
  const header = feed.split("<entry>", 1)[0];
  if (!header.includes("<feed") || !feed.trimEnd().endsWith("</feed>") ||
      !header.includes(`<yt:channelId>${channelId}</yt:channelId>`)) return null;

  const videoIds = new Set<string>();
  for (const entry of feed.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const owningChannel = /<yt:channelId>([^<]*)<\/yt:channelId>/.exec(entry[1])?.[1];
    const video = /<yt:videoId>([^<]*)<\/yt:videoId>/.exec(entry[1])?.[1];
    if (owningChannel === channelId && youtubeVideoId(video)) videoIds.add(video);
    if (videoIds.size === 40) break;
  }
  return [...videoIds];
}

export async function fetchYouTubeFeedVideoIds(channelId: string, fetchFeed: typeof fetch = fetch): Promise<string[] | null> {
  if (!youtubeChannelId(channelId)) return null;
  const url = new URL("https://www.youtube.com/feeds/videos.xml");
  url.searchParams.set("channel_id", channelId);
  try {
    const response = await fetchFeed(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(4500) });
    if (!response.ok || !response.body || !/\b(?:atom\+xml|xml)\b/i.test(response.headers.get("content-type") ?? "")) return null;
    const reader = response.body.getReader();
    try {
      const decoder = new TextDecoder("utf-8", { fatal: true });
      let size = 0;
      let feed = "";
      for (;;) {
        const part = await reader.read();
        if (part.done) return readYouTubeFeedVideoIds(feed + decoder.decode(), channelId);
        size += part.value.byteLength;
        if (size > maxFeedBytes) {
          await reader.cancel();
          return null;
        }
        feed += decoder.decode(part.value, { stream: true });
      }
    } finally {
      reader.releaseLock();
    }
  } catch {
    return null;
  }
}
