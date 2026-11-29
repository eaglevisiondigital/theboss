import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { envelope, requireCondition } from './contracts.mjs'
import { createYouTubeVideoLookup } from './ingest-adapters.mjs'
import { createPostGameHost } from './post-game.mjs'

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

// The local operator controls the host config. The attachment job carries no grants or provider credentials.
export async function attachGameVideo({ config, job, getYouTubeVideo }) {
  const principal = config.principals.find(principal => principal.id === job.actorId)
  requireCondition(principal, 'FORBIDDEN')
  const { uploadPath, uploadMimeType, actorId, ...request } = job
  if (uploadPath !== undefined) {
    requireCondition(request.upload === undefined && request.youtubeUrl === undefined, 'INVALID_VIDEO_SOURCE')
    request.upload = { path: uploadPath, mimeType: uploadMimeType }
  }
  const store = openLocalGameStore(config.databasePath)
  try {
    for (const game of config.games) store.seed(game)
    const host = createPostGameHost({
      ...store,
      uploadDirectory: resolve(config.uploadDirectory),
      getUploadBytes: upload => readFile(upload.path),
      getConnectedYouTubeChannel: ({ organizationId }) =>
        config.youtubeConnections?.find(connection => connection.organizationId === organizationId)?.channelId,
      getYouTubeVideo,
    })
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
  const getYouTubeVideo = createYouTubeVideoLookup({ apiKey: process.env.YOUTUBE_DATA_API_KEY })
  console.log(JSON.stringify(await attachGameVideo({ config, job, getYouTubeVideo }), null, 2))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
