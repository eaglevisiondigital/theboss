import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { validateGame } from './contracts.mjs'
import { family, game, scope, scorekeeper } from './fixture.mjs'
import { createYouTubeVideoLookup } from './ingest-adapters.mjs'
import { createPostGamePreviewHost, processPostGame } from './post-game.mjs'
import { renderSyntheticShotVideo, syntheticShotVideoOptions } from './shot-preview-fixture.mjs'
import { renderSyntheticScoreboard, SCOREBOARD_REGIONS } from './test-media-scoreboard.mjs'
import { createYouTubeArchive } from './youtube-archive.mjs'

const videoId = 'abcDEF12345'
const channelId = 'synthetic-channel'
const request = { ...scope, sourceId: 'archive-link', expectedGameRevision: game.gameRevision,
  ownerTeamId: game.homeTeamId, qualifiedFixedView: true, segment: validateGame(game).segment,
  youtubeUrl: 'https://www.youtube.com/watch?v=' + videoId }
const initial = { ...game, statsSourceId: null, sources: game.sources.filter(item => item.purpose === 'watch') }

function hostFor(youtubeExports, options = {}, seed = initial) {
  const archive = createYouTubeArchive({
    youtubeConnections: [{ organizationId: scope.organizationId, channelId }],
    youtubeExports,
    getYouTubeVideo: createYouTubeVideoLookup({
      apiKey: 'synthetic',
      async fetchImpl(url) {
        assert.equal(url.searchParams.get('id'), videoId)
        return Response.json({ items: [{ id: videoId, snippet: { channelId, liveBroadcastContent: 'none' },
          contentDetails: { duration: 'PT12S' } }] })
      },
    }),
    ...options,
  })
  return createPostGamePreviewHost({ game: seed, ...archive })
}

async function fixture(t, withScoreboard = false) {
  const directory = await mkdtemp(join(tmpdir(), 'boss-stats-youtube-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const court = join(directory, 'court.mp4')
  await renderSyntheticShotVideo(game, court)
  const path = withScoreboard ? join(directory, 'video.mp4') : court
  if (withScoreboard) await renderSyntheticScoreboard(path, { inputVideoPath: court })
  const digest = createHash('sha256').update(await readFile(path)).digest('hex')
  return { ...scope, channelId, videoId, path, digest }
}

test('YouTube link with synthetic provider metadata decodes the bound export into pending shots', async t => {
  const record = await fixture(t, true)
  const host = hostFor([record])
  const run = await processPostGame({ ...host, request, actor: scorekeeper, runId: 'youtube-synthetic',
    expectedFinalScore: { home: 4, away: 1 }, ocr: { regions: SCOREBOARD_REGIONS, sampleMs: 2000 },
    shots: syntheticShotVideoOptions() })
  const source = validateGame(host.getGame(scope))
  assert.equal(source.provider, 'youtube')
  assert.equal(source.locatorRef, videoId)
  assert.equal(source.digest, record.digest)
  assert.equal('path' in source, false)
  await assert.rejects(host.resolveMedia({ ...source, digest: '0'.repeat(64) }, scope),
    { code: 'STATS_MEDIA_DIGEST_MISMATCH' })
  await assert.rejects(host.resolveMedia(source, { ...scope, gameId: 'other' }), { code: 'STATS_MEDIA_UNAVAILABLE' })
  assert.ok(run.anchors.length > 0)
  assert.equal(run.draftEvents.length, 4)
  assert.ok(run.draftEvents.every(event => event.sourceId === source.sourceId && event.status === 'pending'))
})

test('YouTube exports need the exact game, channel and video, and a single regular file', async t => {
  const record = await fixture(t)
  const link = record.path + '.link'
  await symlink(record.path, link)
  for (const exports of [[], [record, record], [{ ...record, organizationId: 'other' }],
    [{ ...record, gameId: 'other' }], [{ ...record, channelId: 'other' }], [{ ...record, videoId: 'xxxxxxxxxxx' }],
    [{ ...record, path: link }], [{ ...record, path: 'relative.mp4' }]]) {
    const host = hostFor(exports)
    await assert.rejects(host.ingest.attachVideo(scorekeeper, request), { code: 'STATS_MEDIA_UNAVAILABLE' })
    assert.deepEqual(host.getGame(scope), initial)
  }
  const tooLong = hostFor([record], {
    getYouTubeVideo: () => ({ channelId, isPostGameVideo: true, durationMs: 18000 }),
  })
  await assert.rejects(tooLong.ingest.attachVideo(scorekeeper, request), { code: 'YOUTUBE_DURATION_MISMATCH' })
  const collision = hostFor([record], {}, { ...initial, sources: [{ ...initial.sources[0], digest: record.digest }] })
  await assert.rejects(collision.ingest.attachVideo(scorekeeper, request), { code: 'WATCH_STATS_SOURCE_COLLISION' })
  await writeFile(record.path, 'different file')
  const tampered = hostFor([record])
  await assert.rejects(tampered.ingest.attachVideo(scorekeeper, request), { code: 'STATS_MEDIA_DIGEST_MISMATCH' })
  assert.deepEqual(tampered.getGame(scope), initial)
})

test('YouTube draft rejects a replaced file after the attachment was saved', async t => {
  const record = await fixture(t)
  const host = hostFor([record])
  await assert.rejects(processPostGame({
    ...host, request, actor: scorekeeper, runId: 'youtube-tamper', expectedFinalScore: { home: 4, away: 1 },
    async resolveMedia(source, scope) {
      await writeFile(record.path, 'tampered')
      return host.resolveMedia(source, scope)
    },
  }), { code: 'STATS_MEDIA_DIGEST_MISMATCH' })
  assert.equal(validateGame(host.getGame(scope)).digest, record.digest)
})

test('YouTube attachment checks grants, connection and completed recording before opening exports', async () => {
  const forbidden = hostFor([], { getYouTubeVideo: () => assert.fail('unexpected provider call') })
  await assert.rejects(forbidden.ingest.attachVideo(family, request), { code: 'FORBIDDEN' })
  for (const [options, code] of [
    [{ youtubeConnections: [] }, 'YOUTUBE_CHANNEL_NOT_CONNECTED'],
    [{ getYouTubeVideo: undefined }, 'YOUTUBE_LOOKUP_UNAVAILABLE'],
    [{ getYouTubeVideo: () => ({ channelId: 'other' }) }, 'YOUTUBE_CHANNEL_MISMATCH'],
    [{ getYouTubeVideo: () => ({ channelId, isPostGameVideo: false }) }, 'YOUTUBE_RECORDING_REQUIRED'],
  ]) {
    const host = hostFor([], options)
    await assert.rejects(host.ingest.attachVideo(scorekeeper, request), { code })
    assert.deepEqual(host.getGame(scope), initial)
  }
})
