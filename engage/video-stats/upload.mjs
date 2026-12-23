import { randomBytes, timingSafeEqual } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { requireCondition } from './contracts.mjs'

const uploadError = code => Object.assign(new Error(code), { code })
const supportedTypes = new Set(['video/mp4', 'video/quicktime', 'video/webm'])

// Call from the host's getUploadBytes after permission and revision checks.
// The sender supplies only the video. A 202 acknowledges receipt of bytes.
// The host still checks the recording, stores it and attaches it to the game.
export async function receiveUpload({ onReady, expectedMimeType, maxBytes = 256 * 1024 * 1024,
  timeoutMs = 120000 }) {
  requireCondition(typeof onReady === 'function' && Number.isSafeInteger(maxBytes) && maxBytes > 0 &&
    Number.isSafeInteger(timeoutMs) && timeoutMs > 0 && timeoutMs <= 2147483647 &&
    (expectedMimeType === undefined || supportedTypes.has(expectedMimeType)), 'INVALID_UPLOAD_CONFIG')
  const token = randomBytes(32).toString('base64url')
  const expected = Buffer.from(`Bearer ${token}`)
  const received = Promise.withResolvers()
  let used = false
  const server = createServer(async (req, res) => {
    const reply = status => res.writeHead(status, { Connection: 'close' }).end()
    if (req.method !== 'POST' || req.url !== '/upload') return reply(404)
    const auth = Buffer.from(req.headers.authorization ?? '')
    if (auth.length !== expected.length || !timingSafeEqual(auth, expected)) return reply(403)
    if (used) return reply(409)
    const mimeType = req.headers['content-type']
    if (!supportedTypes.has(mimeType) || (expectedMimeType && mimeType !== expectedMimeType) ||
      req.headers['content-encoding']) return reply(415)
    const length = Number(req.headers['content-length'])
    if (!Number.isSafeInteger(length) || length <= 0) return reply(411)
    if (length > maxBytes) return reply(413)

    // Claim the one upload before awaiting any bytes, including concurrent requests.
    used = true
    try {
      const bytes = Buffer.alloc(length)
      let offset = 0
      for await (const chunk of req) offset += chunk.copy(bytes, offset)
      requireCondition(req.complete && offset === length, 'INCOMPLETE_UPLOAD')
      res.once('finish', () => received.resolve({ bytes, mimeType }))
      reply(202)
    } catch {
      received.reject(uploadError('INCOMPLETE_UPLOAD'))
    }
  })
  server.maxConnections = 8
  server.listen(0, '127.0.0.1')
  let timer
  try {
    await once(server, 'listening')
    const url = `http://127.0.0.1:${server.address().port}/upload`
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => reject(uploadError('UPLOAD_TIMEOUT')), timeoutMs)
    })
    const [upload] = await Promise.race([Promise.all([received.promise, onReady({ url, token })]), deadline])
    return upload
  } finally {
    clearTimeout(timer)
    server.close()
    server.closeAllConnections()
  }
}

export async function postUpload({ url, token }, { bytes, mimeType }) {
  requireCondition(/^http:\/\/127\.0\.0\.1:\d+\/upload$/.test(url), 'INVALID_UPLOAD_URL')
  const response = await fetch(url, { method: 'POST', redirect: 'error', body: bytes,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': mimeType } })
  requireCondition(response.status === 202, 'UPLOAD_REJECTED')
}
