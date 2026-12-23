import { createHash } from 'node:crypto'
import { constants, createReadStream } from 'node:fs'
import { mkdir, link, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { requireCondition } from './contracts.mjs'

// Content-addressed writes make retries safe when a game revision races or storage
// succeeds before the host's game update. The final filename appears atomically.
export function createLocalUploadStore(directory) {
  return async function storeUpload({ scope, bytes, digest, mimeType }) {
    const extension = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' }[mimeType]
    requireCondition(extension && /^[a-f0-9]{64}$/.test(digest), 'INVALID_UPLOAD')
    const scopeDigest = createHash('sha256')
      .update(JSON.stringify([scope.organizationId, scope.gameId])).digest('hex')
    const locatorRef = `${scopeDigest}_${digest}_${extension}`
    await mkdir(directory, { recursive: true, mode: 0o700 })
    const staging = await mkdtemp(join(directory, '.upload-'))
    try {
      const file = join(staging, 'video')
      await writeFile(file, bytes, { mode: 0o600 })
      try {
        await link(file, join(directory, locatorRef))
      } catch (error) {
        if (error.code !== 'EEXIST') throw error
        // A retry can reuse an earlier write only if the saved recording is still intact.
        const hash = createHash('sha256')
        const flags = constants.O_RDONLY | constants.O_NOFOLLOW
        for await (const chunk of createReadStream(join(directory, locatorRef), { flags })) hash.update(chunk)
        requireCondition(hash.digest('hex') === digest, 'STATS_MEDIA_DIGEST_MISMATCH')
      }
    } finally {
      await rm(staging, { recursive: true, force: true })
    }
    return { locatorRef }
  }
}

function durationMs(duration) {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/.exec(duration)
  if (!match) return null
  const [, hours = 0, minutes = 0, seconds = 0] = match
  const ms = Math.round((Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds)) * 1000)
  return Number.isSafeInteger(ms) && ms > 0 ? ms : null
}

// Access tokens come from the host's organization connection. An API key is
// sufficient for public recordings when provided in the server process.
export function createYouTubeVideoLookup({ apiKey, getAccessToken, fetchImpl = fetch }) {
  return async function getYouTubeVideo(videoId, scope) {
    requireCondition(/^[A-Za-z0-9_-]{11}$/.test(videoId), 'INVALID_YOUTUBE_URL')
    const token = await getAccessToken?.(scope)
    requireCondition(token || apiKey, 'YOUTUBE_LOOKUP_UNAVAILABLE')
    const url = new URL('https://www.googleapis.com/youtube/v3/videos')
    url.searchParams.set('part', 'snippet,contentDetails,liveStreamingDetails')
    url.searchParams.set('id', videoId)
    if (!token) url.searchParams.set('key', apiKey)
    const response = await fetchImpl(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      signal: AbortSignal.timeout(10000),
    })
    requireCondition(response.ok, 'YOUTUBE_LOOKUP_FAILED')
    const data = await response.json()
    const item = data.items?.find(item => item.id === videoId)
    if (!item) return null
    return {
      channelId: item.snippet?.channelId,
      durationMs: durationMs(item.contentDetails?.duration),
      isPostGameVideo: item.snippet?.liveBroadcastContent === 'none' &&
        (!item.liveStreamingDetails || Boolean(item.liveStreamingDetails.actualEndTime)),
    }
  }
}
