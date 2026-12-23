import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { validateGame } from './contracts.mjs'
import { family, game, scope, scorekeeper } from './fixture.mjs'
import { createPostGamePreviewHost, readVideoDuration } from './post-game.mjs'
import { renderSyntheticScoreboard } from './test-media-scoreboard.mjs'
import { postUpload, receiveUpload } from './upload.mjs'

const mimeType = 'video/mp4'

test('a scorekeeper uploads a recording over HTTP and the Stats resolver reads the stored bytes', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'boss-stats-http-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const path = join(directory, 'game.mp4')
  await renderSyntheticScoreboard(path)
  const bytes = await readFile(path)
  const initial = { ...game, sources: game.sources.filter(s => s.purpose === 'watch'), statsSourceId: null }
  const request = { ...scope, expectedGameRevision: game.gameRevision, ownerTeamId: game.homeTeamId,
    sourceId: 'post-game', qualifiedFixedView: true, segment: { startMs: 1000, endMs: 11000 },
    upload: { mimeType } }
  let requests = 0
  const host = createPostGamePreviewHost({
    game: initial, uploadDirectory: join(directory, 'recordings'),
    async getUploadBytes(upload) {
      requests++
      const received = await receiveUpload({ expectedMimeType: upload.mimeType,
        onReady: endpoint => postUpload(endpoint, { bytes, mimeType }) })
      return received.bytes
    },
  })
  await assert.rejects(host.ingest.attachVideo(family, request), { code: 'FORBIDDEN' })
  await assert.rejects(host.ingest.attachVideo(scorekeeper, { ...request, expectedGameRevision: 0 }),
    { code: 'STALE_GAME' })
  assert.equal(requests, 0)
  const saved = await host.ingest.attachVideo(scorekeeper, request)
  assert.equal(requests, 1)
  assert.deepEqual(host.getGame(scope), saved)
  assert.deepEqual(saved.sources[0], initial.sources[0])
  const source = validateGame(saved)
  assert.equal(source.provider, 'upload')
  assert.equal(source.sourceId, request.sourceId)
  assert.equal(source.digest, createHash('sha256').update(bytes).digest('hex'))
  const stored = await host.resolveMedia(source, scope)
  assert.deepEqual(await readFile(stored), bytes)
  assert.equal(await readVideoDuration(stored), 12000)
})

test('upload checks its token, size and declared type and accepts just one POST', async () => {
  const bytes = Buffer.of(1, 2, 3)
  const upload = await receiveUpload({
    maxBytes: bytes.length, expectedMimeType: mimeType,
    async onReady({ url, token }) {
      assert.equal(new URL(url).hostname, '127.0.0.1')
      async function send(body, type = mimeType, key = token) {
        return (await fetch(url, { method: 'POST', body,
          headers: { Authorization: `Bearer ${key}`, 'Content-Type': type } })).status
      }
      assert.equal(await send(bytes, mimeType, 'bad-key'), 403)
      assert.equal(await send(bytes, 'text/plain'), 415)
      assert.equal(await send(bytes, 'video/webm'), 415)
      assert.equal(await send(Buffer.alloc(0)), 411)
      assert.equal(await send(Buffer.alloc(4)), 413)
      const statuses = await Promise.all([send(bytes), send(bytes)])
      assert.deepEqual(statuses.sort(), [202, 409])
    },
  })
  assert.deepEqual(upload, { bytes, mimeType })
})

test('no sender causes a timeout and the loopback listener closes', async () => {
  let endpoint
  await assert.rejects(receiveUpload({ timeoutMs: 30, onReady(target) { endpoint = target } }),
    { code: 'UPLOAD_TIMEOUT' })
  await assert.rejects(fetch(endpoint.url), error => error.cause?.code === 'ECONNREFUSED')
})

test('a truncated HTTP body never becomes a recording', async () => {
  await assert.rejects(receiveUpload({
    timeoutMs: 3000,
    onReady({ url, token }) {
      const sender = request(url, { method: 'POST', headers: {
        Authorization: `Bearer ${token}`, 'Content-Type': mimeType, 'Content-Length': 100,
      } })
      sender.on('error', () => {})
      sender.write(Buffer.of(1), () => sender.destroy())
    },
  }), { code: 'INCOMPLETE_UPLOAD' })
})
