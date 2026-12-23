import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { promisify } from 'node:util'
import { attachGameVideo, openLocalGameStore } from './attach-game-video.mjs'
import { family, game, scope, scorekeeper } from './fixture.mjs'

const exec = promisify(execFile)
const source = game.sources.find(source => source.sourceId === game.statsSourceId)
const initial = { ...game, statsSourceId: null, sources: game.sources.filter(item => item.purpose === 'watch') }

async function setup(t) {
  const directory = await mkdtemp(join(tmpdir(), 'boss-stats-attach-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const config = {
    databasePath: join(directory, 'preview.sqlite'),
    uploadDirectory: join(directory, 'uploads'),
    principals: [scorekeeper, family],
    games: [initial, { ...initial, organizationId: 'other-org' }],
    youtubeConnections: [{ organizationId: scope.organizationId, channelId: 'team-channel' }],
  }
  const job = {
    ...scope, actorId: scorekeeper.id, ownerTeamId: source.ownerTeamId,
    expectedGameRevision: game.gameRevision, sourceId: source.sourceId,
    segment: { startMs: 100, endMs: 1200 }, qualifiedFixedView: true,
  }
  return { directory, config, job }
}

test('attaches an inspected local video and preserves the scoped revision across host restarts', async t => {
  const { directory, config, job } = await setup(t)
  const uploadPath = join(directory, 'fixed-view.mp4')
  const upload = { ...job, uploadPath, uploadMimeType: 'video/mp4' }
  await assert.rejects(attachGameVideo({
    config, job: { ...upload, actorId: family.id, grants: scorekeeper.grants },
  }), { code: 'FORBIDDEN' })
  await exec('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=black:s=32x32:d=2',
    '-c:v', 'libx264', uploadPath])
  await assert.rejects(attachGameVideo({
    config, job: { ...upload, segment: { startMs: 100, endMs: 2500 } },
  }), { code: 'VIDEO_SEGMENT_OUT_OF_RANGE' })
  const attached = await attachGameVideo({ config, job: upload })
  assert.equal(attached.gameRevision, job.expectedGameRevision + 1)
  assert.equal(attached.statsSourceId, job.sourceId)
  assert.deepEqual(attached.sources[0], initial.sources[0])
  assert.match(attached.sources[1].digest, /^[a-f0-9]{64}$/)
  await assert.rejects(attachGameVideo({ config, job: upload }), { code: 'STALE_GAME' })
  const store = openLocalGameStore(config.databasePath)
  try {
    assert.deepEqual(store.getGame(scope), attached)
    assert.equal(store.getGame({ ...scope, organizationId: 'other-org' }).statsSourceId, null)
  } finally {
    store.close()
  }
})

test('a connected-channel completed YouTube link uses the same persistent compare-and-set', async t => {
  const { config, job, directory } = await setup(t)
  const linked = { ...job, youtubeUrl: 'https://youtu.be/abcDEF12345' }
  let channelId = 'unconnected'
  const getYouTubeVideo = async (videoId, requestScope) => {
    assert.equal(videoId, 'abcDEF12345')
    assert.deepEqual(requestScope, scope)
    return { channelId, durationMs: 4000, isPostGameVideo: true }
  }
  await assert.rejects(attachGameVideo({ config, job: linked, getYouTubeVideo }),
    { code: 'YOUTUBE_CHANNEL_MISMATCH' })
  channelId = 'team-channel'
  await assert.rejects(attachGameVideo({ config, job: linked, getYouTubeVideo }),
    { code: 'STATS_MEDIA_UNAVAILABLE' })
  const path = join(directory, 'export.mp4')
  await exec('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=black:s=32x32:d=4',
    '-c:v', 'libx264', path])
  const digest = createHash('sha256').update(await readFile(path)).digest('hex')
  config.youtubeExports = [{ ...scope, path, digest, channelId, videoId: 'abcDEF12345' }]
  const outcomes = await Promise.allSettled([
    attachGameVideo({ config, job: linked, getYouTubeVideo }),
    attachGameVideo({ config, job: { ...linked, sourceId: 'also-stats' }, getYouTubeVideo }),
  ])
  const attached = outcomes.find(result => result.status === 'fulfilled').value
  assert.equal(outcomes.find(result => result.status === 'rejected').reason.code, 'STALE_GAME')
  const stats = attached.sources.find(source => source.sourceId === attached.statsSourceId)
  assert.equal(stats.locatorRef, 'abcDEF12345')
  assert.equal(stats.provider, 'youtube')
  assert.equal(stats.digest, digest)
})
