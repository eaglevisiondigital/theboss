import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { requireCondition } from './contracts.mjs'

const run = promisify(execFile)

// Publish the local H.264 fixture in real time to a one-use loopback listener.
export async function publishRtmpFixture(url, path, signal) {
  requireCondition(/^rtmp:\/\/127\.0\.0\.1:\d+\/boss-stats\/[0-9a-f]{48}$/.test(url), 'INVALID_RTMP_URL')
  await run('ffmpeg', ['-nostdin', '-v', 'error', '-re', '-protocol_whitelist', 'file', '-f', 'mov',
    '-i', path, '-map', '0:v:0', '-map_metadata', '-1', '-c:v', 'copy', '-f', 'flv', url],
    { signal, killSignal: 'SIGKILL', timeout: 120000 })
}
