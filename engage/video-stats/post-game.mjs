import { requireSeparateWatchSource } from './stats-source.mjs'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { promisify } from 'node:util'
import { envelope, requireCondition, validateFinalScore, validateGame } from './contracts.mjs'
import { createVideoIngest } from './ingest.mjs'
import { createLocalUploadStore } from './ingest-adapters.mjs'
import { readScoreboardAnchors, syncEventsToScoreboard } from './scoreboard-ocr.mjs'
import { detectDraftShotsFromVideo } from './shot-video.mjs'

const exec = promisify(execFile)
const sameScope = (left, right) => left.schemaVersion === right.schemaVersion &&
  left.organizationId === right.organizationId && left.gameId === right.gameId

export async function readVideoDuration(path, inputFormat) {
  try {
    const { stdout } = await exec('ffprobe', ['-v', 'error', '-protocol_whitelist', 'file',
      '-select_streams', 'v:0', '-show_entries', 'stream=duration:format=duration',
      '-of', 'json', ...(inputFormat ? ['-f', inputFormat] : []), '-i', path], { timeout: 15000 })
    const { streams, format } = JSON.parse(stdout)
    const duration = Math.round(Number(streams?.[0]?.duration ?? format?.duration) * 1000)
    requireCondition(streams?.length === 1 && Number.isSafeInteger(duration) && duration > 0)
    return duration
  } catch {
    requireCondition(false, 'UNREADABLE_STATS_VIDEO')
  }
}

async function inspectUpload(path, segment, mimeType) {
  const inputFormat = mimeType === 'video/webm' ? 'matroska' : 'mov'
  const durationMs = await readVideoDuration(path, inputFormat)
  requireCondition(segment.endMs <= durationMs, 'VIDEO_SEGMENT_OUT_OF_RANGE')
  try {
    const { stdout } = await exec('ffmpeg', ['-v', 'error', '-xerror', '-nostdin',
      '-protocol_whitelist', 'file', '-ss', String(segment.startMs / 1000),
      '-f', inputFormat, '-i', path, '-map', '0:v:0', '-frames:v', '1', '-vf', 'scale=1:1',
      '-pix_fmt', 'gray', '-f', 'rawvideo', 'pipe:1'], { encoding: 'buffer', timeout: 15000 })
    requireCondition(stdout.length === 1)
  } catch {
    requireCondition(false, 'UNREADABLE_STATS_VIDEO')
  }
  return durationMs
}

function hasGrant(actor, owner) {
  return actor.grants?.some(grant => grant.organizationId === owner.organizationId &&
    grant.teamId === owner.teamId && grant.permissions?.includes('scorekeep')) === true
}

// Both development hosts use the same scoped ingest and media checks.
export function createPostGameHost({ getGame, saveGame, uploadDirectory, getConnectedYouTubeChannel,
  getYouTubeVideo, resolveYouTubeMedia, getUploadBytes }) {
  const store = createLocalUploadStore(uploadDirectory)
  const ingest = createVideoIngest({
    getGame,
    saveGame,
    canAttachVideo: hasGrant,
    getUploadBytes,
    async storeUpload(input) {
      const directory = await mkdtemp(join(tmpdir(), 'boss-stats-upload-'))
      try {
        const path = join(directory, 'video')
        await writeFile(path, input.bytes, { mode: 0o600 })
        const durationMs = await inspectUpload(path, input.segment, input.mimeType)
        return { ...await store(input), durationMs }
      } finally {
        await rm(directory, { recursive: true, force: true })
      }
    },
    getConnectedYouTubeChannel,
    getYouTubeVideo,
  })
  return {
    getGame, ingest,
    resolveMedia(source, scope) {
      if (source.kind === 'uploaded_file') return join(uploadDirectory, source.locatorRef)
      requireCondition(source.provider === 'youtube' && resolveYouTubeMedia, 'STATS_MEDIA_UNAVAILABLE')
      return resolveYouTubeMedia(source.locatorRef, scope)
    },
  }
}

export function createPostGamePreviewHost({ game, ...options }) {
  let record = structuredClone(game)
  return createPostGameHost({
    ...options,
    getGame: scope => sameScope(record, scope) ? structuredClone(record) : null,
    saveGame(scope, next, revision) {
      if (!sameScope(record, scope) || record.gameRevision !== revision) return false
      record = structuredClone(next)
      return true
    },
  })
}

// The caller supplies trusted host adapters. Only the attached stats source is passed to the decoders.
export async function processPostGame({ ingest, getGame, resolveMedia, actor, request,
  runId, expectedFinalScore, ocr, shots }) {
  validateFinalScore(expectedFinalScore)
  requireCondition(typeof runId === 'string' && runId.length > 0)
  const scope = envelope(request)
  const game = await ingest.attachVideo(actor, request)
  const source = validateGame(game)
  requireCondition(sameScope(game, scope) && source.sourceId === request.sourceId &&
    source.ownerTeamId === request.ownerTeamId, 'STATS_SOURCE_MISMATCH')
  requireSeparateWatchSource(game, source)
  const path = await resolveMedia(source, scope)
  requireCondition(typeof path === 'string' && isAbsolute(path), 'STATS_MEDIA_UNAVAILABLE')
  if (source.kind === 'uploaded_file') {
    const hash = createHash('sha256')
    for await (const chunk of createReadStream(path)) hash.update(chunk)
    requireCondition(hash.digest('hex') === source.digest, 'STATS_MEDIA_DIGEST_MISMATCH')
  }
  requireCondition(await readVideoDuration(path) >= source.segment.endMs, 'VIDEO_SEGMENT_OUT_OF_RANGE')
  const anchors = await readScoreboardAnchors(game, { ...ocr, videoPath: path })
  const shotsFound = await detectDraftShotsFromVideo({ ...shots, game, runId, path, anchors })
  const draftEvents = syncEventsToScoreboard(game, shotsFound, anchors)
  const current = await getGame(scope)
  requireCondition(current && sameScope(current, scope) && current.gameRevision === game.gameRevision &&
    current.statsSourceId === source.sourceId,
    'STALE_GAME')
  return { game, runId, expectedFinalScore, anchors, draftEvents }
}
