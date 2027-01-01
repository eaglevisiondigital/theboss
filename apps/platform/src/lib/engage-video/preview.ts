import { isSyntheticEngage } from "../engage-parity/synthetic";
import { fetchYouTubeFeedVideoIds, readYouTubeFeedVideoIds } from "./youtube-archive";

const syntheticChannel = "UCR4SyntheticChannel0001";
const syntheticFeed = `<feed><yt:channelId>${syntheticChannel}</yt:channelId>
<entry><yt:channelId>${syntheticChannel}</yt:channelId><yt:videoId>R4Archive01</yt:videoId></entry>
<entry><yt:channelId>UCR4SyntheticChannel0002</yt:channelId><yt:videoId>R4Outside01</yt:videoId></entry>
</feed>`;

// Reuse the provider parser and never fetch a provider feed in a protected preview.
export async function archiveCandidates(channelId: string) {
  if (!process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE) return fetchYouTubeFeedVideoIds(channelId);
  if (!isSyntheticEngage() || channelId !== syntheticChannel) return null;
  return readYouTubeFeedVideoIds(syntheticFeed, channelId);
}

// The signed team RPC authorizes the view. Only these two synthetic IDs are
// suitable for display in preview, never an arbitrary third-party locator.
export function previewFeedId(sourceUrl?: string) {
  if (!isSyntheticEngage()) return null;
  return /^https:\/\/www\.youtube\.com\/watch\?v=(R4Team0000[12])$/.exec(sourceUrl ?? "")?.[1] ?? null;
}
