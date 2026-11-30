import { createHash, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { actor, scope, syntheticSession } from './synthetic-session.mjs'

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/review.css', ['../review-preview/review.css', 'text/css']],
  ['/scorekeeper.css', ['scorekeeper.css', 'text/css']],
  ['/scorekeeper-screen.mjs', ['scorekeeper-screen.mjs', 'text/javascript']],
])
const hash = value => createHash('sha256').update(value).digest()

function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(body))
}

async function parseCommand(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
    throw Object.assign(new Error('JSON_REQUIRED'), { code: 'JSON_REQUIRED' })
  }
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (Buffer.byteLength(body) > 8192) throw Object.assign(new Error('REQUEST_TOO_LARGE'), { code: 'REQUEST_TOO_LARGE' })
  }
  return JSON.parse(body)
}

export function createSyntheticScorekeeperHost() {
  // These names and credentials are for a local, loopback-only fixture.
  const users = new Map([
    [hash('Basic ' + Buffer.from('owner:synthetic-owner').toString('base64')), actor],
    [hash('Basic ' + Buffer.from('guest:synthetic-guest').toString('base64')), {
      id: 'synthetic-guest',
      grants: [{ organizationId: scope.organizationId, teamId: 'creek', permissions: ['scorekeep'] }],
    }],
  ])
  const service = syntheticSession()
  const server = createServer(async (request, response) => {
    const auth = hash(request.headers.authorization ?? '')
    const principal = [...users].find(([digest]) => timingSafeEqual(digest, auth))?.[1]
    if (!principal) {
      response.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Synthetic Boss Stats Game Center"' })
      response.end()
      return
    }
    try {
      const pathname = new URL(request.url, 'http://localhost').pathname
      if (pathname === '/state' && request.method === 'POST') {
        const data = await parseCommand(request)
        if (typeof data.commandId !== 'string') return json(response, 400, { error: 'COMMAND_ID_REQUIRED' })
        json(response, 200, service.command(principal, data.scope, data.action, data.commandId))
        return
      }
      if (pathname === '/state' && request.method === 'GET') {
        json(response, 200, service.read(principal, scope))
        return
      }
      const asset = assets.get(pathname)
      if (asset && request.method === 'GET') {
        service.read(principal, scope)
        const [name, type] = asset
        const content = await readFile(new URL(name, import.meta.url))
        response.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' })
        response.end(content)
        return
      }
      json(response, 404, { error: 'NOT_FOUND' })
    } catch (error) {
      json(response, error.code === 'FORBIDDEN' ? 403 : 400, { error: error.code ?? 'INVALID_COMMAND' })
    }
  })
  return { server, service }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { server } = createSyntheticScorekeeperHost()
  server.listen(Number(process.argv[2] ?? 8767), '127.0.0.1', () => {
    console.log('Boss Stats synthetic development preview at http://127.0.0.1:' + server.address().port)
  })
}
