// Synthetic end-to-end check. Intake and draft run in separate processes.
import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { attachGameVideo, createOperatorHost, openLocalGameStore } from './attach-game-video.mjs'
import { envelope, validateGame } from './contracts.mjs'
import { game, scorekeeper } from './fixture.mjs'
import { createYouTubeVideoLookup } from './ingest-adapters.mjs'
import { generateAttachedDraft, readVideoDuration } from './post-game.mjs'
import { publishRtmpFixture } from './rtmp-fixture.mjs'
import { renderSyntheticShotVideo, syntheticShotVideoOptions } from './shot-preview-fixture.mjs'
import { renderSyntheticScoreboard, SCOREBOARD_REGIONS } from './test-media-scoreboard.mjs'
import { postUpload } from './upload.mjs'

const [action, scope, output] = process.argv.slice(2)
assert(['prepare', 'draft'].includes(action) && ['local', 'staging'].includes(scope) && output,
  'Usage: node intake-proof.mjs <prepare|draft> <local|staging> <directory>')
const directory = resolve(output)
const databasePath = join(directory, 'games.sqlite')
const uploadDirectory = join(directory, 'recordings')
const video = join(directory, 'basketball.mp4')
const videoId = 'abcDEF12345'
const channelId = 'synthetic-channel'
const mimeType = 'video/mp4'
const modes = {
  rtmp: { rtmp: true },
  upload: { upload: { mimeType } },
  youtube: { youtubeUrl: 'https://youtu.be/' + videoId },
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const save = (name, data) => writeFile(join(directory, name), data, { flag: 'wx', mode: 0o600 })
const json = (name, value) => save(name, JSON.stringify(value, null, 2) + '\n')
const load = async name => JSON.parse(await readFile(join(directory, name), 'utf8'))

function archive(record, path, digest) {
  return {
    youtubeConnections: [{ organizationId: record.organizationId, channelId }],
    youtubeExports: [{ ...envelope(record), channelId, videoId, path, digest }],
  }
}

// Preserve the exact link, game and video through a PostgreSQL large object.
// Only generated fixture bytes enter the SQL. No DDL, permanent rows or external URLs.
function stagingQuery(record, bytes) {
  const payload = Buffer.from(JSON.stringify({ game: record, media: bytes.toString('base64') }))
  return `BEGIN;
DO $proof$
BEGIN
  PERFORM set_config('boss.stats_object', lo_from_bytea(0, decode('${payload.toString('base64')}', 'base64'))::text, true);
END $proof$;
WITH stored AS MATERIALIZED (
  SELECT current_setting('boss.stats_object')::oid AS object_id
), loaded AS MATERIALIZED (
  SELECT object_id, convert_from(lo_get(object_id), 'UTF8')::jsonb AS payload FROM stored
)
SELECT json_build_object('attachment', payload, 'transactionId', pg_current_xact_id()::text,
  'objectId', object_id::int, 'readAt', clock_timestamp(),
  'digest', encode(sha256(decode(payload->>'media', 'base64')), 'hex'),
  'removed', lo_unlink(object_id) = 1) AS receipt FROM loaded;
ROLLBACK;
`
}

async function prepare() {
  await mkdir(directory, { mode: 0o700 })
  const court = join(directory, 'court.mp4')
  await renderSyntheticShotVideo(game, court)
  await renderSyntheticScoreboard(video, { inputVideoPath: court })
  const bytes = await readFile(video)
  const digest = sha(bytes)
  const proofId = randomUUID()
  const games = Object.keys(modes).map(mode => ({ ...game, gameId: [scope, mode, proofId].join('-'),
    statsSourceId: null, sources: game.sources.filter(item => item.purpose === 'watch') }))
  await json('input.json', { scope, games, digest })
  for (const [index, mode] of Object.keys(modes).entries()) {
    const initial = games[index]
    const getYouTubeVideo = createYouTubeVideoLookup({ apiKey: 'synthetic', fetchImpl: async url => {
      assert.equal(mode, 'youtube')
      assert.equal(url.searchParams.get('id'), videoId)
      return Response.json({ items: [{ id: videoId, snippet: { channelId, liveBroadcastContent: 'none' },
        contentDetails: { duration: 'PT12S' } }] })
    } })
    const record = await attachGameVideo({
      config: { databasePath, uploadDirectory, games, principals: [scorekeeper], ...archive(initial, video, digest) },
      job: { ...envelope(initial), actorId: scorekeeper.id, sourceId: 'stats-' + mode,
        ownerTeamId: initial.homeTeamId, expectedGameRevision: initial.gameRevision,
        segment: validateGame(game).segment, qualifiedFixedView: true, ...modes[mode] },
      getYouTubeVideo,
      onReady: (endpoint, signal) => mode === 'rtmp' ? publishRtmpFixture(endpoint.url, video, signal)
        : postUpload(endpoint, { bytes, mimeType }),
    })
    const source = validateGame(record)
    assert.equal(source.provider, mode)
    assert.deepEqual(record.sources[0], initial.sources[0])
    assert.equal(record.gameRevision, initial.gameRevision + 1)
    if (mode === 'youtube') assert.equal(source.locatorRef, videoId)
    const stored = mode === 'youtube' ? bytes : await readFile(join(uploadDirectory, source.locatorRef))
    assert.equal(sha(stored), source.digest)
    if (mode !== 'rtmp') assert.equal(source.digest, digest)
    if (scope === 'staging') await save(mode + '.sql', stagingQuery(record, stored))
    console.log(mode, record.gameId, stored.length, source.digest)
  }
}

async function draft() {
  const input = await load('input.json')
  assert.equal(input.scope, scope)
  const store = openLocalGameStore(databasePath)
  const results = []
  try {
    for (const [index, mode] of Object.keys(modes).entries()) {
      const initial = input.games[index]
      const key = envelope(initial)
      const saved = store.getGame(key)
      const source = validateGame(saved)
      assert.equal(source.sourceId, 'stats-' + mode)
      assert.equal(source.provider, mode)
      let workerStore = store
      let config = { uploadDirectory, ...archive(saved, video, input.digest) }
      let staging
      if (scope === 'staging') {
        const { attachment, ...receipt } = await load(mode + '.receipt.json')
        assert.deepEqual(attachment.game, saved)
        assert.equal(receipt.removed, true)
        assert.equal(receipt.digest, source.digest)
        assert(receipt.transactionId && receipt.objectId && receipt.readAt)
        const returned = Buffer.from(attachment.media, 'base64')
        assert.equal(sha(returned), source.digest)
        const target = join(directory, mode + '-readback')
        await mkdir(target, { mode: 0o700 })
        const path = join(target, source.locatorRef)
        await writeFile(path, returned, { flag: 'wx', mode: 0o600 })
        config = { uploadDirectory: target, ...archive(attachment.game, path, receipt.digest) }
        workerStore = { getGame: () => attachment.game }
        staging = receipt
      }
      const host = createOperatorHost({ config, store: workerStore })
      const path = await host.resolveMedia(source, key)
      const bytes = await readFile(path)
      assert.equal(sha(bytes), source.digest)
      const durationMs = await readVideoDuration(path)
      assert.equal(durationMs, 12000)
      const run = await generateAttachedDraft({ ...host, actor: scorekeeper, runId: initial.gameId,
        request: { ...key, expectedGameRevision: initial.gameRevision + 1, ownerTeamId: initial.homeTeamId,
          sourceId: source.sourceId }, expectedFinalScore: { home: 4, away: 1 },
        ocr: { regions: SCOREBOARD_REGIONS }, shots: syntheticShotVideoOptions() })
      assert.equal(run.anchors.length, 11)
      const pendingShotsMs = run.draftEvents.map(event => event.mediaMs)
      assert.deepEqual(pendingShotsMs, [3000, 5000, 7000, 9000])
      for (const item of [...run.anchors, ...run.draftEvents]) {
        assert.equal(item.sourceId, source.sourceId)
        assert.deepEqual(envelope(item), key)
      }
      assert(run.draftEvents.every(item => item.status === 'pending' && item.origin === 'model'))
      await json(mode + '.draft.json', run)
      results.push({ mode, scope, result: 'PASS', gameId: saved.gameId, gameRevision: saved.gameRevision,
        source, bytes: bytes.length, durationMs, staging, anchors: run.anchors.length, pendingShotsMs,
        ...(mode === 'youtube' && { providerCheck: 'Synthetic YouTube Data API response and matching export' }) })
      console.log(mode, 'PASS', run.anchors.length, run.draftEvents.length)
    }
    await json('results.json', results)
  } finally {
    store.close()
  }
}

if (action === 'prepare') await prepare()
else await draft()
