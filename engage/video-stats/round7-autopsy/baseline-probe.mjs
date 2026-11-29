import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { envelope, validateGame } from '../contracts.mjs'
import { family, game, scorekeeper } from '../fixture.mjs'
import { createLocalReviewHost } from '../review-host.mjs'
import { syncEventsToScoreboard } from '../scoreboard-ocr.mjs'
import { syntheticShotVideoOptions } from '../shot-preview-fixture.mjs'
import { detectDraftShotsFromVideo } from '../shot-video.mjs'
import { syntheticShots } from '../synthetic.mjs'
import { syntheticScoreboardTruth } from '../test-media-scoreboard.mjs'

const events = syntheticShots(game, validateGame(game), 'round5-verification')
const anchors = syntheticScoreboardTruth(game)
const unresolved = events.find(event => event.flags.includes('ambiguous_jersey'))
const [synced] = syncEventsToScoreboard(game, [unresolved], anchors)
assert.equal(synced.playerId, null)
assert.equal(synced.confidence.player, 0)
assert.deepEqual(synced.flags, ['ambiguous_jersey'])
console.log('OCR ambiguity:', JSON.stringify({ playerId: synced.playerId, playerConfidence: synced.confidence.player,
  flags: synced.flags, anchors: synced.anchorRefs }))

for (const event of [{ ...unresolved, debugNote: 'probe' },
  { ...unresolved, confidence: { ...unresolved.confidence, debugNote: 0 } }]) {
  assert.throws(() => syncEventsToScoreboard(game, [event], anchors), { code: 'INVALID_CONTRACT' })
}
console.log('OCR extra event keys: INVALID_CONTRACT; extra confidence keys: INVALID_CONTRACT')
const shortBracket = [2900, 3100].map((mediaMs, index) => ({
  ...anchors[index], mediaMs, clockRemainingMs: 450000 + index * 50,
}))
const [increasing] = syncEventsToScoreboard(game, [events[0]], shortBracket)
assert.equal(increasing.clockRemainingMs, null)
assert.deepEqual(increasing.anchorRefs, [])
console.log('OCR upward clock: 450000 -> null -> 450050; anchorRefs=[]')

const records = new URL('../r4-e2e/records/', import.meta.url)
const readRecord = async name => JSON.parse(await readFile(new URL(name + '.json', records), 'utf8'))
const [run, draftBoxScore] = await Promise.all([readRecord('run'), readRecord('draft-box-score')])
const mediaPath = process.argv[2]
const media = await readFile(mediaPath)
const digest = createHash('sha256').update(media).digest('hex')
assert.equal(digest, 'deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd')
assert.equal(digest, validateGame(run.game).digest)

const { width, height, fps, court } = syntheticShotVideoOptions()
const automaticShots = await detectDraftShotsFromVideo({ game: run.game, runId: run.runId, path: mediaPath,
  width, height, fps, court, motionRegion: { x: 0, y: 80, width: 640, height: 280 } })
assert.equal(automaticShots.length, 16)
assert.ok(automaticShots.every(event => event.playerId === null && event.confidence.player === 0))
const motionShot = automaticShots.find(event => event.mediaMs === 31000)
assert.equal(motionShot.outcome, 'made')
assert.equal(motionShot.side, null)
assert.ok(motionShot.flags.includes('unresolved_shooter'))
console.log('SYNTHETIC Shots without supplied identity:', JSON.stringify({
  arcs: automaticShots.length, namedShooters: 0, motionShot: [motionShot.mediaMs, motionShot.side,
    motionShot.playerId, motionShot.confidence.player, motionShot.outcome, motionShot.flags],
}))

const users = [
  ['editor', 'local-editor-fixture', scorekeeper],
  ['family', 'local-reader-fixture', family],
  ['away', 'local-away-fixture', { ...scorekeeper, grants: [{ ...scorekeeper.grants[0], teamId: run.game.awayTeamId }] }],
].map(([username, password, actor]) => ({ username, password, actor }))
async function withHost(check) {
  const { server, endpoint } = await createLocalReviewHost({ run, draftBoxScore, mediaPath, principals: users })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port + endpoint
  function request(path = '', user = null, command = null) {
    const headers = {}
    if (user) headers.Authorization = 'Basic ' + Buffer.from(user.username + ':' + user.password).toString('base64')
    if (command) headers['Content-Type'] = 'application/json'
    return fetch(base + path, { headers, method: command ? 'POST' : 'GET',
      body: command ? JSON.stringify(command) : undefined })
  }
  try {
    await check(request)
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  }
}

const [editor, reader, away] = users
await withHost(async request => {
  const denials = await Promise.all([request(), request('', reader), request('', away)])
  assert.deepEqual(denials.map(response => response.status), [401, 403, 403])
  for (const response of denials) await response.text()
  const readerAccess = await request('/official', reader)
  assert.equal(readerAccess.status, 200)
  assert.equal(await readerAccess.json(), null)
  const state = await (await request('', editor)).json()
  assert.equal(state.game.gameId, run.game.gameId)
  assert.deepEqual(state.draft.boxScore, draftBoxScore)
  const uploaded = await request('/media', editor)
  assert.equal(uploaded.status, 200)
  assert.equal(createHash('sha256').update(Buffer.from(await uploaded.arrayBuffer())).digest('hex'), digest)
  console.log('Review local HTTP permissions: unsigned=401 reader-draft=403 other-team=403 reader-official=200; bound media digest matches')

  const target = state.events.find(event => event.playerId && event.outcome !== 'unknown')
  const base = { ...envelope(run.game), runId: run.runId, expectedRunRevision: 1 }
  const command = { ...base, commandId: 'r5-confirm', action: 'confirm', eventId: target.eventId,
    expectedEventRevision: target.eventRevision }
  const first = await request('/commands', editor, command)
  const confirmed = await first.json()
  assert.equal(first.status, 200)
  assert.equal(confirmed.result.revision, 2)
  const replay = await request('/commands', editor, command)
  assert.equal(replay.status, 200)
  assert.deepEqual((await replay.json()).result, confirmed.result)
  const stale = await request('/commands', editor, { ...command, commandId: 'r5-stale' })
  assert.equal(stale.status, 409)
  assert.deepEqual(await stale.json(), { code: 'STALE_RUN' })
  const cert = { ...base, expectedRunRevision: 2, commandId: 'r5-certify', action: 'certify' }
  const noCoverage = await request('/commands', editor, cert)
  const pending = await request('/commands', editor, { ...cert, patch: { coverageReviewed: true } })
  assert.deepEqual(await noCoverage.json(), { code: 'COVERAGE_REVIEW_REQUIRED' })
  assert.deepEqual(await pending.json(), { code: 'REVIEW_REQUIRED' })
  console.log('Review local HTTP commands: confirmed revision=2 replay revision=2 stale=409/STALE_RUN; missing coverage=COVERAGE_REVIEW_REQUIRED; pending shots=REVIEW_REQUIRED')
})
await withHost(async request => {
  const state = await (await request('', editor)).json()
  assert.equal(state.draft.boxScore.revision, 1)
  assert.equal(state.draft.audit.length, 0)
  console.log('Review host recreated from same inputs: revision=1 auditEntries=0; the previous revision=2 was process-local')
})
