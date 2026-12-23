import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'
import { requireCondition } from './contracts.mjs'

const run = promisify(execFile)
const failure = code => Object.assign(new Error(code), { code })

async function availablePort(port) {
  const probe = createServer()
  probe.listen(port, '127.0.0.1')
  await once(probe, 'listening')
  const selected = probe.address().port
  probe.close()
  return selected
}

// A TCP connection probe would consume FFmpeg's one allowed publisher.
// Wait for the loopback port to be bound before passing it to the trusted sender.
async function announce(port, url, signal, onListen) {
  while (!signal.aborted) {
    await delay(50, undefined, { signal })
    try {
      await availablePort(port)
    } catch (error) {
      if (error.code !== 'EADDRINUSE') throw error
      return onListen(url, signal)
    }
  }
}

// The trusted host calls this after checking the game and scorekeeper. One
// loopback publisher sends a recording. The host still checks the MP4 and
// requested segment before it saves the recording or changes the game.
export async function captureRtmp({ port = 0, timeoutMs = 120000, maxBytes = 64 * 1024 * 1024, onListen }) {
  requireCondition(Number.isSafeInteger(port) && (port === 0 || (port >= 1024 && port <= 65535)) &&
    Number.isSafeInteger(timeoutMs) && timeoutMs > 0 && timeoutMs <= 2147483647 &&
    Number.isSafeInteger(maxBytes) && maxBytes > 0 && maxBytes <= 512 * 1024 * 1024 &&
    typeof onListen === 'function', 'INVALID_RTMP_CONFIG')
  const selected = await availablePort(port)
  const url = `rtmp://127.0.0.1:${selected}/boss-stats/${randomBytes(24).toString('hex')}`
  const controller = new AbortController()
  const { signal } = controller
  let timer
  try {
    // A fragmented MP4 lets us limit output bytes while the feed is running.
    // FFmpeg's -fs option alone can silently accept a shortened recording.
    const receiver = run('ffmpeg', ['-nostdin', '-v', 'warning', '-protocol_whitelist', 'rtmp,tcp',
      '-listen', '1', '-f', 'flv', '-i', url, '-map', '0:v:0', '-map_metadata', '-1', '-c:v', 'copy',
      '-movflags', '+frag_keyframe+empty_moov', '-frag_duration', '1000000', '-f', 'mp4', 'pipe:1'],
      { signal, encoding: 'buffer', maxBuffer: maxBytes, killSignal: 'SIGKILL',
        env: { PATH: process.env.PATH, AV_LOG_FORCE_NOCOLOR: '1' } })
    const publisher = announce(selected, url, signal, onListen)
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => reject(failure('RTMP_TIMEOUT')), timeoutMs)
    })
    const [{ stdout, stderr }] = await Promise.race([Promise.all([receiver, publisher]), deadline])
    // FFmpeg can exit successfully with a mismatched application or stream
    // key. Reject all RTMP warnings. The FLV demuxer also logs I/O on EOF.
    if (/\[rtmp @/i.test(stderr.toString())) throw failure('RTMP_STREAM_MISMATCH')
    if (!stdout.length) throw failure('RTMP_CAPTURE_FAILED')
    return stdout
  } catch (error) {
    // Native process errors include the private URL and possibly video bytes.
    if (error?.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') throw failure('RTMP_TOO_LARGE')
    if (['RTMP_STREAM_MISMATCH', 'RTMP_TIMEOUT'].includes(error?.code)) throw failure(error.code)
    throw failure('RTMP_CAPTURE_FAILED')
  } finally {
    clearTimeout(timer)
    controller.abort()
  }
}
