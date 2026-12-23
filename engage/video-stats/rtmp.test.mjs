import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { promisify } from 'node:util'
import { readVideoDuration } from './post-game.mjs'
import { captureRtmp } from './rtmp.mjs'
import { publishRtmpFixture } from './rtmp-fixture.mjs'

const run = promisify(execFile)

async function decodedHash(path) {
  const { stdout } = await run('ffmpeg', ['-nostdin', '-v', 'error', '-i', path,
    '-map', '0:v:0', '-f', 'hash', '-hash', 'sha256', 'pipe:1'])
  return stdout
}

test('live RTMP preserves every video frame and rejects a different stream or too many bytes', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'boss-rtmp-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const input = join(directory, 'fixture.mp4')
  const output = join(directory, 'recording.mp4')
  await run('ffmpeg', ['-nostdin', '-v', 'error', '-f', 'lavfi', '-i',
    'testsrc2=size=160x90:rate=10:duration=0.6', '-c:v', 'libx264', '-threads', '1', input])
  const onListen = (url, signal) => publishRtmpFixture(url, input, signal)
  const bytes = await captureRtmp({ timeoutMs: 10000, onListen })
  await writeFile(output, bytes)
  assert.equal(await readVideoDuration(output, 'mov'), 600)
  assert.equal(await decodedHash(output), await decodedHash(input))

  await assert.rejects(captureRtmp({
    timeoutMs: 10000,
    onListen: (url, signal) => onListen(url.replace(/.$/, last => last === 'a' ? 'b' : 'a'), signal),
  }), { code: 'RTMP_STREAM_MISMATCH' })
  await assert.rejects(captureRtmp({ timeoutMs: 10000, maxBytes: 1024, onListen }), { code: 'RTMP_TOO_LARGE' })
})

test('RTMP rejects invalid settings, missing publishers, remote destinations and failed sends', async () => {
  await assert.rejects(captureRtmp({ port: 65536, onListen() {} }), { code: 'INVALID_RTMP_CONFIG' })
  await assert.rejects(captureRtmp({ timeoutMs: 200, onListen() {} }), { code: 'RTMP_TIMEOUT' })
  await assert.rejects(publishRtmpFixture('rtmp://example.org/stats', 'unused'), { code: 'INVALID_RTMP_URL' })
  await assert.rejects(captureRtmp({
    timeoutMs: 10000,
    onListen(url) { throw new Error(url) },
  }), { code: 'RTMP_CAPTURE_FAILED', message: 'RTMP_CAPTURE_FAILED' })
})
