import { requireSeparateWatchSource } from './stats-source.mjs'
import { createHash } from 'node:crypto'
import { envelope, requireCondition, validateGame } from './contracts.mjs'

const videoIdPattern = /^[A-Za-z0-9_-]{11}$/
const mimeTypes = new Set(['video/mp4', 'video/webm', 'video/quicktime'])
const youtubeHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com'])

export function parseYouTubeVideoId(link) {
  let url
  try {
    url = new URL(link)
  } catch {
    requireCondition(false, 'INVALID_YOUTUBE_URL')
  }
  requireCondition(url.protocol === 'https:' && !url.username && !url.password && !url.port,
    'INVALID_YOUTUBE_URL')
  const shortId = url.hostname === 'youtu.be' && /^\/([^/]+)\/?$/.exec(url.pathname)?.[1]
  const watchId = youtubeHosts.has(url.hostname) && url.pathname === '/watch' &&
    url.searchParams.getAll('v').length === 1 && url.searchParams.get('v')
  const videoId = shortId || watchId
  requireCondition(videoId && videoIdPattern.test(videoId), 'INVALID_YOUTUBE_URL')
  return videoId
}

// The host supplies authenticated principals, organization connections, and a
// compare-and-set save keyed by the v1 envelope.
export function createVideoIngest({
  getGame, saveGame, canAttachVideo, storeUpload, getConnectedYouTubeChannel, getYouTubeVideo,
  getUploadBytes = upload => upload?.bytes, getRtmpBytes,
}) {
  return {
    async attachVideo(actor, input) {
      const request = structuredClone(input)
      const scope = envelope(request)
      const { expectedGameRevision, ownerTeamId, sourceId, segment, qualifiedFixedView } = request
      const hasUpload = request.upload !== undefined
      const hasYouTubeLink = request.youtubeUrl !== undefined
      const hasRtmp = request.rtmp !== undefined
      requireCondition(typeof sourceId === 'string' && sourceId.length > 0 &&
        Number(hasUpload) + Number(hasYouTubeLink) + Number(hasRtmp) === 1 &&
        (!hasRtmp || request.rtmp === true),
        'INVALID_VIDEO_SOURCE')
      requireCondition(typeof actor?.id === 'string' && actor.id.length > 0 &&
        await canAttachVideo(actor, { ...scope, teamId: ownerTeamId }) === true, 'FORBIDDEN')
      const game = await getGame(scope)
      requireCondition(game?.organizationId === scope.organizationId && game.gameId === scope.gameId &&
        game.schemaVersion === scope.schemaVersion, 'GAME_NOT_FOUND')
      requireCondition(Number.isSafeInteger(expectedGameRevision) && expectedGameRevision >= 0 &&
        expectedGameRevision < Number.MAX_SAFE_INTEGER && game.gameRevision === expectedGameRevision,
      'STALE_GAME')
      requireCondition(Array.isArray(game.sources))
      const previous = game.sources.find(source => source.sourceId === game.statsSourceId)
      if (previous && previous.ownerTeamId !== ownerTeamId) {
        requireCondition(await canAttachVideo(actor, { ...scope, teamId: previous.ownerTeamId }) === true,
          'FORBIDDEN')
      }
      requireCondition(!game.sources.some(source => source.sourceId === sourceId), 'SOURCE_EXISTS')

      const source = {
        sourceId, ownerTeamId, segment, qualifiedFixedView, purpose: 'stats',
        kind: hasRtmp ? 'rtmp_provider' : hasUpload ? 'uploaded_file' : 'external_playback',
        provider: hasRtmp ? 'rtmp' : hasUpload ? 'upload' : 'youtube',
        locatorRef: hasYouTubeLink ? parseYouTubeVideoId(request.youtubeUrl) : 'pending',
      }
      const updated = { ...game, sources: [...game.sources, source], statsSourceId: sourceId,
        gameRevision: expectedGameRevision + 1 }
      validateGame(updated)

      if (hasUpload || hasRtmp) {
        const mimeType = hasRtmp ? 'video/mp4' : request.upload?.mimeType
        requireCondition(mimeTypes.has(mimeType), 'INVALID_UPLOAD')
        requireCondition(!hasRtmp || typeof getRtmpBytes === 'function', 'RTMP_UNAVAILABLE')
        const bytes = hasRtmp ? await getRtmpBytes(scope) : await getUploadBytes(request.upload)
        requireCondition(bytes instanceof Uint8Array && bytes.byteLength > 0, 'INVALID_UPLOAD')
        const digest = createHash('sha256').update(bytes).digest('hex')
        source.digest = digest
        requireSeparateWatchSource(updated, source)
        const stored = await storeUpload({ scope, bytes, mimeType, digest, segment })
        requireCondition(typeof stored?.locatorRef === 'string', 'UPLOAD_STORAGE_FAILED')
        source.locatorRef = stored.locatorRef
        if (stored.durationMs !== undefined) {
          requireCondition(Number.isSafeInteger(stored.durationMs) && segment.endMs <= stored.durationMs,
            'VIDEO_SEGMENT_OUT_OF_RANGE')
        }
      } else {
        const channelId = await getConnectedYouTubeChannel({ organizationId: scope.organizationId })
        requireCondition(typeof channelId === 'string' && channelId.length > 0, 'YOUTUBE_CHANNEL_NOT_CONNECTED')
        const video = await getYouTubeVideo(source.locatorRef, scope)
        requireCondition(video?.channelId === channelId, 'YOUTUBE_CHANNEL_MISMATCH')
        requireCondition(video.isPostGameVideo === true && Number.isSafeInteger(video.durationMs) &&
          video.durationMs > 0, 'YOUTUBE_RECORDING_REQUIRED')
        requireCondition(segment.endMs <= video.durationMs, 'VIDEO_SEGMENT_OUT_OF_RANGE')
        if (video.digest !== undefined) {
          requireCondition(typeof video.digest === 'string' && /^[a-f0-9]{64}$/.test(video.digest),
            'STATS_MEDIA_DIGEST_MISMATCH')
          source.digest = video.digest
        }
      }

      requireSeparateWatchSource(updated, validateGame(updated))
      requireCondition(await saveGame(scope, updated, expectedGameRevision) === true, 'STALE_GAME')
      return structuredClone(updated)
    },
  }
}
