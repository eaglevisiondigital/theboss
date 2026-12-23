import { createHash } from 'node:crypto'
import { constants, createReadStream } from 'node:fs'
import { lstat } from 'node:fs/promises'
import { isAbsolute } from 'node:path'
import { envelope, requireCondition } from './contracts.mjs'
import { readVideoDuration } from './post-game.mjs'

// The host pins an authorized export to the game and the connected channel.
// The attachment request supplies only the YouTube link. No URL is passed to FFmpeg.
export function createYouTubeArchive({ youtubeConnections = [], youtubeExports = [], getYouTubeVideo }) {
  function getConnectedYouTubeChannel({ organizationId }) {
    const matches = youtubeConnections.filter(item => item.organizationId === organizationId)
    return matches.length === 1 ? matches[0].channelId : null
  }

  async function findExport(videoId, scope) {
    const { schemaVersion, organizationId, gameId } = envelope(scope)
    const channelId = getConnectedYouTubeChannel(scope)
    requireCondition(typeof channelId === 'string' && channelId.length, 'YOUTUBE_CHANNEL_NOT_CONNECTED')
    const matches = youtubeExports.filter(item => item.schemaVersion === schemaVersion &&
      item.organizationId === organizationId && item.gameId === gameId &&
      item.channelId === channelId && item.videoId === videoId)
    const [record] = matches
    requireCondition(matches.length === 1 && typeof record.path === 'string' && isAbsolute(record.path) &&
      typeof record.digest === 'string' && /^[a-f0-9]{64}$/.test(record.digest), 'STATS_MEDIA_UNAVAILABLE')
    const file = await lstat(record.path).catch(() => null)
    requireCondition(file?.isFile(), 'STATS_MEDIA_UNAVAILABLE')
    return record
  }

  return {
    getConnectedYouTubeChannel,
    async getYouTubeVideo(videoId, scope) {
      requireCondition(typeof getYouTubeVideo === 'function', 'YOUTUBE_LOOKUP_UNAVAILABLE')
      const video = await getYouTubeVideo(videoId, scope)
      // Let ingest reject provider failures before touching the media library.
      if (!video || video.channelId !== getConnectedYouTubeChannel(scope) || video.isPostGameVideo !== true ||
        !Number.isSafeInteger(video.durationMs) || video.durationMs <= 0) return video

      const { path, digest } = await findExport(videoId, scope)
      const hash = createHash('sha256')
      for await (const chunk of createReadStream(path, { flags: constants.O_RDONLY | constants.O_NOFOLLOW })) {
        hash.update(chunk)
      }
      requireCondition(hash.digest('hex') === digest, 'STATS_MEDIA_DIGEST_MISMATCH')
      const durationMs = await readVideoDuration(path)
      // The Data API reports whole seconds for many videos. Both timelines must cover the segment.
      requireCondition(Math.abs(durationMs - video.durationMs) < 1000, 'YOUTUBE_DURATION_MISMATCH')
      return { ...video, durationMs: Math.min(durationMs, video.durationMs), digest }
    },
    async resolveYouTubeMedia(videoId, scope, expectedDigest) {
      const record = await findExport(videoId, scope)
      requireCondition(record.digest === expectedDigest, 'STATS_MEDIA_DIGEST_MISMATCH')
      return record.path
    },
  }
}
