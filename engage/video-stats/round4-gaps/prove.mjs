import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { join } from 'node:path'
import { test } from 'node:test'
import { envelope } from '../contracts.mjs'
import { detectDraftShotsFromVideo } from '../shot-video.mjs'
import { syntheticShotVideoOptions } from '../shot-preview-fixture.mjs'
import { createLocalReviewHost } from '../review-host.mjs'

const [mediaPath, recordsPath] = process.argv.slice(2)
const load = async name => JSON.parse(await readFile(join(recordsPath, name + '.json'), 'utf8'))
const run = await load('run')
const draftBoxScore = await load('draft-box-score')
const { game, anchors, runId } = run
const scope = envelope(game)

await test('automatic fixed-view motion observations from the canonical synthetic bytes', async t => {
  const media = await readFile(mediaPath)
  const videoDigest = createHash('sha256').update(media).digest('hex')
  assert.equal(media.length, 79057)
  assert.equal(videoDigest, 'deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd')
  const { court, width, height, fps } = syntheticShotVideoOptions()
  const input = { game, runId, anchors, path: mediaPath, court, width, height, fps }
  const colorOnly = await detectDraftShotsFromVideo(input)
  const observations = []
  const motionEnabled = await detectDraftShotsFromVideo({ ...input,
    motionRegion: { x: 0, y: 80, width, height: height - 80 },
    onMotionObservation: observation => observations.push(observation),
  })
  const redactedArc = observations.filter(({ mediaMs }) => mediaMs >= 31000 && mediaMs < 31800)
  const recovered = motionEnabled.find(({ mediaMs }) => mediaMs >= 31000 && mediaMs < 31800)
  assert.ok(!colorOnly.some(({ mediaMs }) => mediaMs >= 31000 && mediaMs < 31800))
  assert.ok(redactedArc.length >= 5)
  assert.ok(recovered)
  assert.equal(recovered.playerId, null)
  assert.equal(recovered.side, null)
  t.diagnostic(JSON.stringify({ videoDigest, bytes: media.length, colorOnlyEvents: colorOnly.length,
    motionEnabledEvents: motionEnabled.length, fallbackObservations: observations.length,
    redactedArc, recovered }))
})

await test('connected review checks owning-team grants and publishes exact game-scoped certification', async t => {
  const principals = [
    ['editor', 'owning-team-editor', 'demo-org', 'demo-home', ['scorekeep', 'read-certified']],
    ['other-team', 'other-team-editor', 'demo-org', 'demo-away', ['scorekeep', 'read-certified']],
    ['foreign', 'foreign-editor', 'foreign-org', 'demo-home', ['scorekeep', 'read-certified']],
    ['family', 'authorized-reader', 'demo-org', 'demo-home', ['read-certified']],
    ['scorekeeper', 'review-only-editor', 'demo-org', 'demo-home', ['scorekeep']],
  ].map(([username, id, organizationId, teamId, permissions]) => ({
    username, password: 'synthetic-' + username,
    actor: { id, grants: [{ organizationId, teamId, permissions }] },
  }))
  await assert.rejects(createLocalReviewHost({
    run: { ...run, draftEvents: undefined }, draftBoxScore, mediaPath, principals,
  }), { code: 'INVALID_CONTRACT' })
  await assert.rejects(createLocalReviewHost({
    run, draftBoxScore: { ...draftBoxScore, gameId: 'different' }, mediaPath, principals,
  }), { code: 'DRAFT_BOX_SCORE_MISMATCH' })
  const { server, endpoint } = await createLocalReviewHost({ run, draftBoxScore, mediaPath, principals })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))

  const origin = 'http://127.0.0.1:' + server.address().port
  const call = (principal, suffix = '', command) => fetch(origin + endpoint + suffix, {
    method: command ? 'POST' : 'GET',
    headers: { ...(principal && { Authorization: 'Basic ' + Buffer.from(
      principal + ':synthetic-' + principal).toString('base64') }),
    ...(command && { 'Content-Type': 'application/json' }) },
    ...(command && { body: JSON.stringify(command) }),
  })
  const status = async (principal, suffix, command) => {
    const response = await call(principal, suffix, command)
    await response.arrayBuffer()
    return response.status
  }
  const unauthorized = await status(null)
  assert.equal(unauthorized, 401)
  const wrongTeam = await status('other-team')
  const wrongOrg = await status('foreign')
  const officialOnlyDraft = await status('family')
  assert.equal(wrongTeam, 403)
  assert.equal(wrongOrg, 403)
  assert.equal(officialOnlyDraft, 403)

  let state = await (await call('editor')).json()
  assert.deepEqual(state.draft.boxScore, draftBoxScore)
  assert.deepEqual(state.events, run.draftEvents)
  assert.equal(await (await call('family', '/official')).json(), null)
  const browserModule = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
  const { chromium } = browserModule.default ?? browserModule
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  t.after(() => browser.close())
  const page = await browser.newPage({
    httpCredentials: { username: 'editor', password: 'synthetic-editor' },
  })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(origin)
  const first = state.events[0]
  await page.locator(`[data-event-id="${first.eventId}"]`).click()
  await page.waitForFunction(time => Math.abs(document.querySelector('#video').currentTime * 1000 - time) <= 100,
    first.mediaMs)
  await page.locator('#exclude').click()
  await page.waitForFunction(() => /deleted/i.test(document.querySelector('#message').textContent))
  state = await (await call('editor')).json()
  assert.equal(state.events[0].status, 'excluded')
  const seekMs = await page.locator('#video').evaluate(video => Math.round(video.currentTime * 1000))
  const draftStats = state.draft.boxScore.rows.filter(row => row.kind === 'team')

  let revision = state.draft.boxScore.revision
  let sequence = 0
  const make = (action, fields) => ({
    ...scope, runId, action, commandId: 'host-proof-' + ++sequence,
    expectedRunRevision: revision, ...fields,
  })
  async function apply(command) {
    const response = await call('editor', '/commands', command)
    const output = await response.json()
    assert.equal(response.status, 200, JSON.stringify(output))
    revision = output.state.draft.boxScore.revision
    return output
  }
  const blockedCommand = make('certify', { patch: { coverageReviewed: true } })
  const wrongTeamCommand = await status('other-team', '/commands', blockedCommand)
  assert.equal(wrongTeamCommand, 403)
  assert.equal(await status('editor', '/commands', blockedCommand), 400)
  const excluded = state.events.filter(event => event.status !== 'excluded')
  for (const event of excluded) {
    const command = make('exclude', { eventId: event.eventId, expectedEventRevision: event.eventRevision })
    const firstResult = await apply(command)
    if (event === excluded[0]) {
      const replay = await apply(command)
      assert.deepEqual(replay.result, firstResult.result)
      assert.equal(replay.state.draft.boxScore.revision, firstResult.state.draft.boxScore.revision)
      const stale = { ...command, commandId: command.commandId + '-stale' }
      assert.equal(await status('editor', '/commands', stale), 409)
    }
  }
  for (const { eventId, mediaMs, period, clockRemainingMs, playerId, side, value, outcome } of
    (await load('truth')).humanEvents) {
    await apply(make('add', { eventId, patch: { mediaMs, period, clockRemainingMs, playerId, side,
      value, outcome, teamOnly: playerId === null }, reason: 'Synthetic review-host proof' }))
    await apply(make('confirm', { eventId, expectedEventRevision: 1 }))
  }
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#video').readyState >= 2)
  await page.locator('#coverage').check()
  await page.locator('#certify').click()
  await page.waitForFunction(() => /certified/.test(document.querySelector('#certification-status').textContent))
  const officialResponse = await call('family', '/official')
  assert.equal(officialResponse.status, 200)
  const official = await officialResponse.json()
  assert.equal(official.boxScore.gameId, scope.gameId)
  assert.equal(official.boxScore.certifiedBy, 'owning-team-editor')
  const certifiedTotals = official.boxScore.rows.filter(row => row.kind === 'team').map(row => row.points)
  assert.deepEqual(certifiedTotals, [16, 4])
  const reviewOnlyOfficial = await status('scorekeeper', '/official')
  assert.equal(reviewOnlyOfficial, 403)
  assert.deepEqual(errors, [])
  t.diagnostic(JSON.stringify({ scope, loadedDraft: draftBoxScore.rows.filter(row => row.kind === 'team'),
    firstEvent: first.eventId, requestedMs: first.mediaMs, seekMs, firstEditedDraft: draftStats,
    permissionsHttp: { unauthorized, wrongTeam, wrongOrg, officialOnlyDraft, wrongTeamCommand, reviewOnlyOfficial },
    certifiedTotals, officialRevision: official.boxScore.revision, highlights: official.highlights.length }))
})
