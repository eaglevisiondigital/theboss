import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { envelope } from './contracts.mjs'
import { family, game, scorekeeper } from './fixture.mjs'
import { createPostGamePreviewHost, generateAttachedDraft, processPostGame } from './post-game.mjs'

test('preview host rejects bad upload before publishing an attachment and checks ownership', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'boss-stats-test-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const source = game.sources.find(source => source.sourceId === game.statsSourceId)
  const initial = { ...game, statsSourceId: null, sources: game.sources.filter(item => item.purpose === 'watch') }
  const host = createPostGamePreviewHost({ game: initial, uploadDirectory: directory })
  const request = { ...envelope(game), sourceId: source.sourceId, ownerTeamId: source.ownerTeamId,
    segment: source.segment, qualifiedFixedView: true, expectedGameRevision: game.gameRevision,
    upload: { mimeType: 'video/mp4', bytes: new Uint8Array([1, 2, 3]) } }
  await assert.rejects(host.ingest.attachVideo(family, request), { code: 'FORBIDDEN' })
  await assert.rejects(host.ingest.attachVideo(scorekeeper, request), { code: 'UNREADABLE_STATS_VIDEO' })
  assert.deepEqual(host.getGame(request), initial)
})

test('pipeline refuses a mismatched resolver before analysis', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'boss-stats-test-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const path = join(directory, 'other-video')
  await writeFile(path, 'mismatching content')
  const sources = game.sources.map(source => source.sourceId === game.statsSourceId
    ? { ...source, digest: '0'.repeat(64) } : source)
  const request = { ...envelope(game), sourceId: game.statsSourceId, ownerTeamId: game.homeTeamId }
  await assert.rejects(processPostGame({
    ingest: { attachVideo: async () => ({ ...game, sources }) }, request, actor: scorekeeper,
    resolveMedia: async () => path, runId: 'bound-source', expectedFinalScore: { home: 4, away: 1 },
  }), { code: 'STATS_MEDIA_DIGEST_MISMATCH' })
})

test('a new draft worker checks the saved revision, owner, digest and grant before resolving video', async () => {
  const saved = structuredClone(game)
  const source = saved.sources.find(item => item.sourceId === saved.statsSourceId)
  source.digest = 'a'.repeat(64)
  const request = { ...envelope(saved), sourceId: saved.statsSourceId,
    expectedGameRevision: saved.gameRevision, ownerTeamId: saved.homeTeamId }
  const options = { actor: scorekeeper, request, runId: 'resumed', expectedFinalScore: { home: 4, away: 1 },
    getGame: () => saved, resolveMedia: () => assert.fail('unexpected media read') }
  await assert.rejects(generateAttachedDraft({ ...options, actor: family }), { code: 'FORBIDDEN' })
  await assert.rejects(generateAttachedDraft({ ...options, request: { ...request, expectedGameRevision: 0 } }),
    { code: 'STALE_GAME' })
  await assert.rejects(generateAttachedDraft({ ...options, request: { ...request, sourceId: 'watch-1' } }),
    { code: 'STATS_SOURCE_MISMATCH' })
  await assert.rejects(generateAttachedDraft({ ...options, getGame: () => game }),
    { code: 'STATS_MEDIA_DIGEST_MISMATCH' })
  source.ownerTeamId = saved.awayTeamId
  const pending = generateAttachedDraft(options)
  request.ownerTeamId = saved.awayTeamId
  await assert.rejects(pending, { code: 'STATS_SOURCE_MISMATCH' })
})
