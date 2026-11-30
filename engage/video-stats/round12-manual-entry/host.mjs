import { createHash, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { aggregateSeason, confirmedVideoResult } from './season.mjs'
import { fixture, previewScope, syntheticSession } from './synthetic-session.mjs'

const hash = text => createHash('sha256').update(text).digest()
const render = new Map([
  ['/', ['index.html', 'text/html']],
  ['/screen.mjs', ['screen.mjs', 'text/javascript']],
  ['/manual-entry.css', ['manual-entry.css', 'text/css']],
])
const archived = name => JSON.parse(readFileSync(new URL('../round11-e2e/' + name + '.json', import.meta.url), 'utf8'))
const video = confirmedVideoResult(archived('run').game, archived('confirmed-box-score').boxScore, 'AI-confirmed')

function send(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(body))
}

async function parseCommand(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
    throw Object.assign(new Error('JSON_REQUIRED'), { code: 'JSON_REQUIRED' })
  }
  const chunks = []
  let bytes = 0
  for await (const chunk of request) {
    bytes += chunk.length
    if (bytes > 65536) throw Object.assign(new Error('REQUEST_TOO_LARGE'), { code: 'REQUEST_TOO_LARGE' })
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

export function createSyntheticManualHost(options = {}) {
  // Fixture accounts and passwords are intended for this loopback-only process.
  const users = Object.keys(fixture.roleAssignments).map(id =>
    [id, hash('Basic ' + Buffer.from(id + ':synthetic-' + id).toString('base64'))])
  const service = syntheticSession(options)
  function withSeason(state) {
    const results = state.record ? [video, state.record] : [video]
    return {
      ...state, evidence: fixture.evidence, productDirection: fixture.productDirection,
      season: aggregateSeason({ organizationId: previewScope.organizationId, seasonId: 'synthetic-2026', results }),
    }
  }

  return createServer(async (request, response) => {
    const auth = hash(request.headers.authorization ?? '')
    const principal = users.find(([, digest]) => timingSafeEqual(digest, auth))?.[0]
    if (!principal) {
      response.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Synthetic Boss Stats Manual Entry"' })
      response.end()
      return
    }
    try {
      const url = new URL(request.url, 'http://localhost')
      const scope = { ...previewScope, gameId: url.searchParams.get('game') ?? previewScope.gameId }
      if (url.pathname === '/state' && request.method === 'GET') {
        send(response, 200, withSeason(service.read(principal, scope)))
        return
      }
      if (url.pathname === '/state' && request.method === 'POST') {
        send(response, 200, withSeason(service.write(principal, scope, await parseCommand(request))))
        return
      }
      const asset = render.get(url.pathname)
      if (asset && request.method === 'GET') {
        if (url.pathname === '/') service.read(principal, scope)
        const [name, type] = asset
        const content = await readFile(new URL(name, import.meta.url))
        response.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' })
        response.end(content)
        return
      }
      send(response, 404, { error: 'NOT_FOUND' })
    } catch (error) {
      const status = error.code?.startsWith('FORBIDDEN') ? 403
        : error.code?.startsWith('STALE') ? 409 : 400
      send(response, status, { error: error.code ?? 'INVALID_COMMAND' })
    }
  })
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const options = {}
  if (process.argv[3]) {
    const { openFileJournal } = await import('./file-journal.mjs')
    options.journal = openFileJournal(process.argv[3])
  }
  const server = createSyntheticManualHost(options)
  server.listen(Number(process.argv[2] ?? 8768), '127.0.0.1', () => {
    console.log('Boss Stats SYNTHETIC development preview at http://127.0.0.1:' + server.address().port)
  })
}
