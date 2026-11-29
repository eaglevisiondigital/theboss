import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [pipeline, configPath, outputPath] = process.argv.slice(2)
if (!pipeline || !configPath || !outputPath) {
  throw new Error('Usage: node prepare-draft.mjs <pipeline-checkout> <operator-config.mjs> <run.json>')
}
const load = name => import(pathToFileURL(resolve(pipeline, 'engage/video-stats', name + '.mjs')))
const { processPostGame, createPostGameHost } = await load('post-game')
const { openLocalGameStore } = await load('attach-game-video')
const { createYouTubeVideoLookup } = await load('ingest-adapters')
const { createReviewService } = await load('review')
const { envelope } = await load('contracts')
const { default: config } = await import(pathToFileURL(resolve(configPath)))
const { actor, game, request, runId, expectedFinalScore, ocr, shots, databasePath,
  uploadDirectory, connectedYouTubeChannel, getYouTubeAccessToken, resolveYouTubeMedia } = config

const store = openLocalGameStore(resolve(databasePath))
try {
  store.seed(game)
  const host = createPostGameHost({
    ...store,
    uploadDirectory: resolve(uploadDirectory),
    getUploadBytes: upload => readFile(upload.path),
    getConnectedYouTubeChannel: scope => scope.organizationId === game.organizationId
      ? connectedYouTubeChannel : undefined,
    getYouTubeVideo: createYouTubeVideoLookup({
      apiKey: process.env.YOUTUBE_DATA_API_KEY, getAccessToken: getYouTubeAccessToken,
    }),
    resolveYouTubeMedia,
  })
  const run = await processPostGame({
    ...host, actor, runId, expectedFinalScore, ocr, shots,
    request: { ...request, ...envelope(game) },
  })
  const review = createReviewService({
    canScorekeep: (principal, owner) => principal.grants?.some(grant =>
      grant.organizationId === owner.organizationId && grant.teamId === owner.teamId &&
      grant.permissions?.includes('scorekeep')) === true,
  })
  review.startRun(actor, run.game, runId, expectedFinalScore, run.anchors, run.draftEvents)
  const draft = review.readDraft(actor, envelope(run.game), runId).boxScore
  const source = run.game.sources.find(item => item.sourceId === run.game.statsSourceId)
  const mediaPath = source.kind === 'uploaded_file'
    ? await host.resolveMedia(source, envelope(game)) : null
  const write = (path, value) => writeFile(path, JSON.stringify(value, null, 2) + '\n',
    { flag: 'wx', mode: 0o600 })
  await write(outputPath, run)
  await write(outputPath + '.draft.json', draft)
  await write(outputPath + '.media.json', { mediaPath, sourceId: source.sourceId, digest: source.digest })
  console.log(JSON.stringify({ runId, gameId: run.game.gameId, sourceId: source.sourceId,
    draftEvents: run.draftEvents.length, anchors: run.anchors.length }))
} finally {
  store.close()
}
