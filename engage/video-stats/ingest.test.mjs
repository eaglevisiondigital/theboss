import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { validateGame } from './contracts.mjs'
import { game, scope, scorekeeper } from './fixture.mjs'
import { createLocalUploadStore, createYouTubeVideoLookup } from './ingest-adapters.mjs'
import { createVideoIngest, parseYouTubeVideoId } from './ingest.mjs'

const input = { ...scope, expectedGameRevision: game.gameRevision, sourceId: 'recording-1',
  ownerTeamId: game.homeTeamId, qualifiedFixedView: true, segment: { startMs: 1000, endMs: 11000 } }
const youtubeUrl = 'https://www.youtube.com/watch?v=abcdefghijk'

function setup(adapters = {}) {
  let stored = { ...structuredClone(game), sources: game.sources.filter(s => s.purpose === 'watch'),
    statsSourceId: null }
  const service = createVideoIngest({
    getGame: key => {
      assert.deepEqual(key, scope)
      return structuredClone(stored)
    },
    saveGame: (key, next, revision) => {
      assert.deepEqual(key, scope)
      if (stored.gameRevision !== revision) return false
      stored = structuredClone(next)
      return true
    },
    canAttachVideo: (actor, owner) => actor.grants?.some(g =>
      g.organizationId === owner.organizationId && g.teamId === owner.teamId &&
      g.permissions.includes('scorekeep')),
    getConnectedYouTubeChannel: ({ organizationId }) => organizationId === scope.organizationId
      ? 'UCdemo' : null,
    getYouTubeVideo: async () => ({
      channelId: 'UCdemo', durationMs: 12000, isPostGameVideo: true,
    }),
    ...adapters,
  })
  return { attach: request => service.attachVideo(scorekeeper, { ...input, ...request }),
    readGame: () => stored }
}

test('upload stores bytes and attaches the validated source to the game', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'engage-video-stats-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const { attach, readGame } = setup({ storeUpload: createLocalUploadStore(directory) })
  const bytes = Uint8Array.of(3, 2, 1)
  const next = await attach({ upload: { bytes, mimeType: 'video/webm' } })
  const source = validateGame(next)
  assert.equal(next.gameRevision, input.expectedGameRevision + 1)
  assert.deepEqual(next, readGame())
  assert.equal(source.kind, 'uploaded_file')
  assert.equal(source.sourceId, input.sourceId)
  assert.match(source.digest, /^[a-f0-9]{64}$/)
  assert.deepEqual([...await readFile(join(directory, source.locatorRef))], [...bytes])
  assert.deepEqual(await readdir(directory), [source.locatorRef])
})

test('only accepts ready recordings under the connected YouTube channel', async () => {
  const service = setup()
  assert.equal(validateGame(await service.attach({ youtubeUrl })).locatorRef, 'abcdefghijk')
  await assert.rejects(service.attach({ youtubeUrl }), { code: 'STALE_GAME' })
  const wrongChannel = setup({ getYouTubeVideo: () => ({ channelId: 'another' }) })
  await assert.rejects(wrongChannel.attach({ youtubeUrl }), { code: 'YOUTUBE_CHANNEL_MISMATCH' })
  assert.equal(wrongChannel.readGame().statsSourceId, null)
  const disconnected = setup({ getConnectedYouTubeChannel: () => null })
  await assert.rejects(disconnected.attach({ youtubeUrl }), { code: 'YOUTUBE_CHANNEL_NOT_CONNECTED' })
  const active = setup({ getYouTubeVideo: () => ({ channelId: 'UCdemo', isPostGameVideo: false }) })
  await assert.rejects(active.attach({ youtubeUrl }), { code: 'YOUTUBE_RECORDING_REQUIRED' })
  await assert.rejects(setup().attach({ youtubeUrl, segment: { startMs: 0, endMs: 12001 } }),
    { code: 'VIDEO_SEGMENT_OUT_OF_RANGE' })
})

test('checks the team grant and fixed-view requirement before external I/O', async () => {
  const service = setup({ getConnectedYouTubeChannel: () => assert.fail('provider called') })
  await assert.rejects(service.attach({ youtubeUrl, ownerTeamId: game.awayTeamId }),
    { code: 'FORBIDDEN' })
  await assert.rejects(service.attach({ youtubeUrl, qualifiedFixedView: false }),
    { code: 'STATS_SOURCE_REQUIRED' })
})

test('uses compare-and-set to prevent simultaneous attachments from overwriting each other', async () => {
  const service = setup()
  const attempts = await Promise.allSettled([
    service.attach({ youtubeUrl }),
    service.attach({ youtubeUrl, sourceId: 'recording-2' }),
  ])
  assert.equal(attempts.filter(result => result.status === 'fulfilled').length, 1)
  assert.equal(attempts.find(result => result.status === 'rejected').reason.code, 'STALE_GAME')
  assert.equal(service.readGame().sources.length, 2)
})

test('parses supported YouTube links and rejects host lookalikes and ambiguous IDs', () => {
  assert.equal(parseYouTubeVideoId('https://youtu.be/abcdefghijk?si=share'), 'abcdefghijk')
  for (const url of [
    'https://www.youtube.com.example.org/watch?v=abcdefghijk',
    'https://www.youtube.com/watch?v=abcdefghijk&v=xxxxxxxxxxx',
    'https://youtube.com@malicious.example/watch?v=abcdefghijk',
    'http://youtu.be/abcdefghijk',
  ]) assert.throws(() => parseYouTubeVideoId(url), { code: 'INVALID_YOUTUBE_URL' })
})

test('YouTube lookup binds its metadata to the requested video and parses its duration', async () => {
  const lookup = createYouTubeVideoLookup({
    getAccessToken: connectionScope => {
      assert.deepEqual(connectionScope, scope)
      return 'test-token'
    },
    fetchImpl: async (url, options) => {
      assert.equal(url.hostname, 'www.googleapis.com')
      assert.equal(url.searchParams.get('id'), 'abcdefghijk')
      assert.equal(options.headers.Authorization, 'Bearer test-token')
      return { ok: true, json: async () => ({ items: [{
        id: 'abcdefghijk', snippet: { channelId: 'UCdemo', liveBroadcastContent: 'none' },
        contentDetails: { duration: 'PT1H5M2S' }, liveStreamingDetails: { actualEndTime: 'completed' },
      }] }) }
    },
  })
  assert.deepEqual(await lookup('abcdefghijk', scope), {
    channelId: 'UCdemo', durationMs: 3902000, isPostGameVideo: true,
  })
})
