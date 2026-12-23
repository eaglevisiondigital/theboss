import { createHash, timingSafeEqual } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, extname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { readAutonomyReviewPage } from './autonomy-review.mjs'
import { envelope, requireCondition, validateGame } from './contracts.mjs'
import { createReviewService } from './review.mjs'
import { isStoredRecording } from './stats-source.mjs'

const assets = new Map([
  ['/engage/video-stats/review-preview/', ['review-preview/index.html', 'text/html']],
  ['/engage/video-stats/review-preview/review.css', ['review-preview/review.css', 'text/css']],
  ...['review-preview/review-screen', 'review-preview/connected-review', 'box-score', 'contracts',
    'fixture', 'review', 'stats-source', 'synthetic', 'imported-events', 'autonomy-review']
    .map(name => ['/engage/video-stats/' + name + '.mjs', [name + '.mjs', 'text/javascript']]),
])
const entry = '/engage/video-stats/review-preview/'
const digest = value => createHash('sha256').update(value).digest()
const contractError = code => Object.assign(new Error(code), { code })

function permits(actor, owner, permission) {
  return actor?.grants?.some(grant => grant.organizationId === owner.organizationId &&
    grant.teamId === owner.teamId && grant.permissions.includes(permission)) === true
}

function send(response, code, value, type = 'application/json') {
  response.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff' })
  response.end(type === 'application/json' ? JSON.stringify(value) : value)
}

async function readCommand(request) {
  requireCondition(request.headers['content-type'] === 'application/json' &&
    ['same-origin', undefined].includes(request.headers['sec-fetch-site']), 'INVALID_CONTRACT')
  const chunks = []
  let bytes = 0
  for await (const chunk of request) {
    bytes += chunk.length
    if (bytes > 65536) {
      // Drain the stream so the caller can receive the contract error.
      chunks.length = 0
      continue
    }
    chunks.push(chunk)
  }
  requireCondition(bytes <= 65536, 'INVALID_CONTRACT')
  try {
    return JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    throw contractError('INVALID_CONTRACT')
  }
}

export async function createLocalReviewHost({ run, draftBoxScore, mediaPath, principals }) {
  const { game, runId, expectedFinalScore, anchors, autonomy } = run
  const draftEvents = autonomy ? autonomy.reviewEvents : run.draftEvents
  requireCondition(Array.isArray(anchors) && Array.isArray(draftEvents) &&
    (!autonomy || Array.isArray(autonomy.events)))
  const source = validateGame(game)
  const scope = envelope(game)
  const owner = { ...scope, teamId: source.ownerTeamId }
  requireCondition(Array.isArray(principals) && principals.length > 0)
  const users = new Map()
  for (const { username, password, actor } of principals) {
    requireCondition(typeof username === 'string' && username.length && !username.includes(':') &&
      typeof password === 'string' && password.length && !users.has(username) &&
      typeof actor?.id === 'string' && actor.id.length && Array.isArray(actor.grants) &&
      actor.grants.every(grant => Array.isArray(grant.permissions)))
    users.set(username, { passwordDigest: digest(password), actor: structuredClone(actor) })
  }
  const editor = [...users.values()].find(({ actor }) => permits(actor, owner, 'scorekeep'))?.actor
  requireCondition(editor, 'FORBIDDEN')
  const service = createReviewService({
    canScorekeep: actor => permits(actor, owner, 'scorekeep'),
    canReadCertified: actor => permits(actor, owner, 'read-certified'),
  })
  service.startRun(editor, game, runId, expectedFinalScore, anchors, draftEvents)
  requireCondition(isDeepStrictEqual(draftBoxScore, service.readDraft(editor, scope, runId).boxScore),
    'DRAFT_BOX_SCORE_MISMATCH')

  const stored = isStoredRecording(source)
  const mediaTypes = { mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' }
  const storedFormat = /^[a-f0-9]{64}_[a-f0-9]{64}_(mp4|mov|webm)$/.exec(source.locatorRef)?.[1]
  const mediaType = mediaPath && mediaTypes[storedFormat ?? extname(mediaPath).slice(1).toLowerCase()]
  if (stored) {
    requireCondition(mediaType && typeof source.digest === 'string', 'STATS_MEDIA_UNAVAILABLE')
    const hash = createHash('sha256')
    for await (const chunk of createReadStream(mediaPath)) hash.update(chunk)
    requireCondition(hash.digest('hex') === source.digest, 'STATS_MEDIA_DIGEST_MISMATCH')
  }

  const endpoint = '/api/review/' + encodeURIComponent(scope.organizationId) + '/' +
    encodeURIComponent(scope.gameId)
  function stateFor(actor) {
    const draft = service.readDraft(actor, scope, runId)
    const events = []
    let after = null
    do {
      const page = readAutonomyReviewPage({ review: service, actor, scope, runId, draft: autonomy,
        page: { after, limit: 100 } })
      events.push(...page.events)
      after = page.next
    } while (after)
    const official = permits(actor, owner, 'read-certified') ? service.readOfficial(actor, scope) : null
    return { game, runId, expectedFinalScore, draft, events, official,
      media: stored ? endpoint + '/media' : null }
  }

  const server = createServer(async (request, response) => {
    try {
      const { pathname } = new URL(request.url, 'http://127.0.0.1')
      const authorization = request.headers.authorization
      const encoded = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(authorization ?? '')?.[1]
      const [username, ...password] = encoded ? Buffer.from(encoded, 'base64').toString().split(':') : []
      const user = users.get(username)
      if (!user || !timingSafeEqual(user.passwordDigest, digest(password.join(':')))) {
        response.setHeader('WWW-Authenticate', 'Basic realm="Boss Stats preview", charset="UTF-8"')
        return send(response, 401, { code: 'AUTHENTICATION_REQUIRED' })
      }

      const { actor } = user
      if (request.method === 'GET' && pathname === endpoint + '/official') {
        return send(response, 200, service.readOfficial(actor, scope))
      }
      requireCondition(permits(actor, owner, 'scorekeep'), 'FORBIDDEN')
      if (request.method === 'GET' && pathname === '/') {
        response.writeHead(302, { Location: entry + '?connected=' + encodeURIComponent(endpoint) })
        return response.end()
      }
      if (request.method === 'GET' && assets.has(pathname)) {
        const [file, type] = assets.get(pathname)
        return send(response, 200, await readFile(new URL(file, import.meta.url)), type)
      }
      if (request.method === 'GET' && pathname === endpoint) {
        return send(response, 200, stateFor(actor))
      }
      if (request.method === 'GET' && pathname === endpoint + '/media' && stored) {
        // Send only the exact bytes bound to the run, even if an operator changed the file.
        const bytes = await readFile(mediaPath)
        requireCondition(digest(bytes).toString('hex') === source.digest, 'STATS_MEDIA_DIGEST_MISMATCH')
        return send(response, 200, bytes, mediaType)
      }
      if (request.method === 'POST' && pathname === endpoint + '/commands') {
        const command = await readCommand(request)
        requireCondition(isDeepStrictEqual(envelope(command), scope) && command.runId === runId)
        const result = service.command(actor, command)
        return send(response, 200, { result, state: stateFor(actor) })
      }
      return send(response, 404, { code: 'NOT_FOUND' })
    } catch (error) {
      const code = error.code ?? 'INTERNAL_ERROR'
      const status = code === 'FORBIDDEN' ? 403 :
        ['STALE_RUN', 'STALE_EVENT', 'COMMAND_ID_CONFLICT'].includes(code) ? 409 :
        code === 'INTERNAL_ERROR' ? 500 : 400
      send(response, status, { code: status === 500 ? 'INTERNAL_ERROR' : code })
    }
  })
  return { server, endpoint, entry }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const configPath = resolve(process.argv[2] ?? '')
  try {
    const config = JSON.parse(await readFile(configPath, 'utf8'))
    const here = dirname(configPath)
    const readJSON = async path => JSON.parse(await readFile(resolve(here, path), 'utf8'))
    const { server } = await createLocalReviewHost({
      run: await readJSON(config.runPath),
      draftBoxScore: await readJSON(config.draftBoxScorePath),
      mediaPath: config.mediaPath && resolve(here, config.mediaPath),
      principals: config.principals,
    })
    server.listen(config.port ?? 8765, '127.0.0.1', () => {
      console.log('Boss Stats development review preview at http://127.0.0.1:' + server.address().port)
    })
  } catch (error) {
    console.error('Could not open development review host:', error.code ?? error.message)
    process.exitCode = 1
  }
}
