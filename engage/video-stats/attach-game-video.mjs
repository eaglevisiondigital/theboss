import { readFile, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { envelope, requireCondition } from './contracts.mjs'
import { createYouTubeVideoLookup } from './ingest-adapters.mjs'
import { createPostGameHost } from './post-game.mjs'
import { captureRtmp } from './rtmp.mjs'
import { receiveUpload } from './upload.mjs'
import { createYouTubeArchive } from './youtube-archive.mjs'

export function openLocalGameStore(path) {
  const database = new DatabaseSync(path)
  database.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS preview_game (
      organization_id TEXT NOT NULL,
      game_id TEXT NOT NULL,
      revision INTEGER NOT NULL,
      record TEXT NOT NULL,
      PRIMARY KEY (organization_id, game_id)
    ) STRICT
  `)
  const seed = database.prepare(`
    INSERT INTO preview_game (organization_id, game_id, revision, record)
    VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING
  `)
  const read = database.prepare(`
    SELECT record FROM preview_game WHERE organization_id = ? AND game_id = ?
  `)
  const update = database.prepare(`
    UPDATE preview_game SET revision = ?, record = ?
    WHERE organization_id = ? AND game_id = ? AND revision = ?
  `)
  return {
    seed(game) {
      const scope = envelope(game)
      requireCondition(Number.isSafeInteger(game.gameRevision) && game.gameRevision >= 0)
      seed.run(scope.organizationId, scope.gameId, game.gameRevision, JSON.stringify(game))
    },
    getGame(scope) {
      const record = read.get(scope.organizationId, scope.gameId)
      return record ? JSON.parse(record.record) : null
    },
    saveGame(scope, game, revision) {
      const target = envelope(game)
      requireCondition(target.organizationId === scope.organizationId && target.gameId === scope.gameId &&
        game.gameRevision === revision + 1, 'STALE_GAME')
      return update.run(game.gameRevision, JSON.stringify(game), scope.organizationId, scope.gameId, revision).changes === 1
    },
    close() {
      database.close()
    },
  }
}

// Only trusted host code sees the one-use publishing address or upload token.
export function createOperatorHost({ config, store, getYouTubeVideo, onReady, uploadPath }) {
  const youtube = createYouTubeArchive({ ...config, getYouTubeVideo })
  return createPostGameHost({
    ...store, ...youtube, uploadDirectory: resolve(config.uploadDirectory),
    getRtmpBytes: () => {
      requireCondition(typeof onReady === 'function', 'RTMP_UNAVAILABLE')
      return captureRtmp({ ...config.rtmp, onListen: (url, signal) => onReady({ url }, signal) })
    },
    async getUploadBytes(upload) {
      if (uploadPath !== undefined) return readFile(uploadPath)
      const received = await receiveUpload({ ...config.upload, expectedMimeType: upload.mimeType, onReady })
      return received.bytes
    },
  })
}

// The local operator controls the host config. The attachment job carries no grants or provider credentials.
export async function attachGameVideo({ config, job, getYouTubeVideo, onReady }) {
  const principal = config.principals.find(principal => principal.id === job.actorId)
  requireCondition(principal, 'FORBIDDEN')
  const { uploadPath, uploadMimeType, actorId, ...request } = job
  requireCondition(request.upload?.path === undefined, 'INVALID_UPLOAD')
  if (uploadPath !== undefined) {
    requireCondition(request.upload === undefined && request.youtubeUrl === undefined, 'INVALID_VIDEO_SOURCE')
    request.upload = { mimeType: uploadMimeType }
  }
  const store = openLocalGameStore(config.databasePath)
  try {
    for (const game of config.games) store.seed(game)
    const host = createOperatorHost({ config, store, getYouTubeVideo, onReady, uploadPath })
    return await host.ingest.attachVideo(principal, request)
  } finally {
    store.close()
  }
}

async function main([configPath, jobPath]) {
  if (!configPath || !jobPath) {
    console.log('Usage: node engage/video-stats/attach-game-video.mjs <host-config.json> <attachment-job.json>')
    process.exitCode = configPath === '--help' ? 0 : 2
    return
  }
  const config = JSON.parse(await readFile(configPath, 'utf8'))
  const job = JSON.parse(await readFile(jobPath, 'utf8'))
  if (job.rtmp || job.upload) {
    requireCondition(typeof config.readyFile === 'string' && config.readyFile.length, 'READY_FILE_REQUIRED')
  }
  const getYouTubeVideo = createYouTubeVideoLookup({ apiKey: process.env.YOUTUBE_DATA_API_KEY })
  let created = false
  const onReady = async endpoint => {
    await writeFile(config.readyFile, JSON.stringify(endpoint), { flag: 'wx', mode: 0o600 })
    created = true
  }
  try {
    console.log(JSON.stringify(await attachGameVideo({ config, job, getYouTubeVideo, onReady }), null, 2))
  } finally {
    if (created) await unlink(config.readyFile)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
