import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { game, scope, scorekeeper, setup } from './fixture.mjs'
import { createLocalUploadStore } from './ingest-adapters.mjs'
import { createLocalReviewHost } from './review-host.mjs'
import { isStoredRecording } from './stats-source.mjs'
import { renderSyntheticScoreboard } from './test-media-scoreboard.mjs'

test('review replays a saved RTMP recording and checks its digest at startup and on every read', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'boss-stats-review-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const path = join(directory, 'captured.mp4')
  await renderSyntheticScoreboard(path)
  const bytes = await readFile(path)
  const digest = createHash('sha256').update(bytes).digest('hex')
  const { locatorRef } = await createLocalUploadStore(directory)({ scope, bytes, digest, mimeType: 'video/mp4' })
  const capture = structuredClone(game)
  const source = capture.sources.find(item => item.sourceId === capture.statsSourceId)
  Object.assign(source, { provider: 'rtmp', kind: 'rtmp_provider', locatorRef, digest })
  for (const change of [{ provider: 'other' }, { locatorRef: 'stream' }, { digest: undefined },
    { digest: '0'.repeat(64) }, { locatorRef: locatorRef.replace(/mp4$/, 'webm') }]) {
    assert.equal(isStoredRecording({ ...source, ...change }), false)
  }

  const { runId, page, draft } = setup()
  const { anchors, boxScore } = draft()
  const config = {
    run: { game: capture, runId, expectedFinalScore: { home: 4, away: 1 }, anchors, draftEvents: page().events },
    draftBoxScore: boxScore, mediaPath: join(directory, locatorRef),
    principals: [{ username: 'local', password: 'fixture', actor: scorekeeper }],
  }
  const { server, endpoint } = await createLocalReviewHost(config)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const get = path => fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    headers: { Authorization: 'Basic ' + Buffer.from('local:fixture').toString('base64') },
  })
  const { media } = await (await get(endpoint)).json()
  assert.equal(media, endpoint + '/media')
  const response = await get(media)
  assert.equal(response.headers.get('content-type'), 'video/mp4')
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes)
  await writeFile(config.mediaPath, 'changed')
  assert.deepEqual(await (await get(media)).json(), { code: 'STATS_MEDIA_DIGEST_MISMATCH' })
  await assert.rejects(createLocalReviewHost(config), { code: 'STATS_MEDIA_DIGEST_MISMATCH' })
})
