import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createReviewService } from '../review.mjs'
import { createSyntheticScorekeeperHost } from '../round11-scorekeeper/host.mjs'
import { gradeScorekeeperLabels } from '../round11-scorekeeper/scorekeeper-accuracy.mjs'
import { attributePlayer } from '../round11-scorekeeper/scorekeeper.mjs'
import { actor, fixture, scope } from '../round11-scorekeeper/synthetic-session.mjs'

const extension = JSON.parse(await readFile(new URL('synthetic-scorekeeper-extension.json', import.meta.url)))
const fixtureBytes = await readFile(new URL('../round11-scorekeeper/synthetic-game.json', import.meta.url))
assert.equal(createHash('sha256').update(fixtureBytes).digest('hex'), extension.sourceFixtureSha256)
assert.equal(extension.gameId, scope.gameId)
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium', args: ['--no-sandbox'] })
const { server } = createSyntheticScorekeeperHost()
const actions = [...fixture.actions.filter(action => action.type !== 'foul'), ...extension.actions]

try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 },
    httpCredentials: { username: 'owner', password: 'synthetic-owner' } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const url = new URL('http://127.0.0.1:' + server.address().port)
  await page.goto(url.href)
  const states = []

  for (const action of actions) {
    let button
    if (action.type === 'setup') {
      for (const [side, name] of [['home', 'Home'], ['guest', 'Guest']]) {
        await page.getByLabel(name + ' team').selectOption(action[side].teamId)
        await page.getByLabel(name + ' jersey').fill(action[side].color.toLowerCase())
      }
      button = page.getByRole('button', { name: 'Save team setup' })
    } else {
      await page.getByLabel('Video time (ms)').fill(String(action.mediaMs))
      const original = states.at(-1).effectiveScores.find(score => score.eventId === action.targetEventId)
      const teamId = action.teamId ?? original.teamId
      const position = teamId === fixture.game.homeTeamId ? 'Home' : 'Guest'
      const panel = page.getByRole('region', { name: position + ' scoring' })
      if (action.type === 'score') {
        await panel.getByLabel('Shooter jersey').selectOption(action.jerseyNumber ?? '')
        button = panel.getByRole('button', { name: '+' + action.value, exact: true })
      } else {
        await panel.getByLabel('Score entry').selectOption(action.targetEventId)
        if (action.type === 'correction') {
          await panel.getByLabel('Correction points').selectOption(String(action.value))
          button = panel.getByRole('button', { name: action.direction === 'add' ? 'Add' : 'Take away', exact: true })
        } else {
          await panel.getByLabel('Shooter jersey').selectOption(action.jerseyNumber)
          button = panel.getByRole('button', { name: 'Confirm shooter on entry' })
        }
      }
    }
    const [reply] = await Promise.all([
      page.waitForResponse(response => response.url() === new URL('state', url).href && response.request().method() === 'POST'),
      button.click(),
    ])
    assert.equal(reply.status(), 200)
    const state = await reply.json()
    assert.equal(state.stream.length, states.length + 1)
    states.push(state)
  }

  const state = states.at(-1)
  assert.deepEqual(errors, [])
  assert.equal(state.segment.startMs, 0)
  assert.equal(state.segment.endMs, extension.durationMs)
  assert.equal(state.stream.at(-1).mediaMs, extension.durationMs)
  assert.deepEqual(state.totals, extension.expectedFinalScore)
  const buttons = Object.fromEntries(['home', 'away'].map(side => [side, [...new Set(state.stream
    .filter(event => event.type === 'score' && event.side === side).map(event => event.value))].sort()]))
  assert.deepEqual(buttons, { home: [1, 2, 3], away: [1, 2, 3] })
  const emitted = state.stream.map((event, index) => {
    const label = state.labels[index]
    assert.equal(label.labelId, event.eventId)
    assert.equal(label.eventType, event.type)
    if (event.playerId !== null && event.playerId !== undefined) {
      assert.equal(label.source, 'scorekeeper-confirmed')
      assert.equal(label.playerId, event.playerId)
      assert.equal(label.jerseyNumber, event.jerseyNumber)
      assert.equal(label.currentValue, event.currentValue ?? event.value)
    }
    return { eventId: event.eventId, action: event.type, target: event.targetEventId, atMs: event.mediaMs,
      side: event.side, labelId: label.labelId, scoreEventId: label.scoreEventId,
      source: label.source, playerId: label.playerId, jersey: label.jerseyNumber,
      points: label.currentValue, shotAtMs: label.shotMediaMs, direction: event.direction }
  })
  const grade = gradeScorekeeperLabels(state)
  assert.deepEqual(grade, {
    basis: 'scorekeeper-confirmed', labelCount: 12, confirmedScores: 6,
    pairedConfirmedScores: 4, unpairedConfirmedScores: 2,
    shotValue: { correct: 3, compared: 4 }, shooterAttribution: { correct: 3, compared: 4 },
  })

  const relation = (snapshot, id) => snapshot.reconciliation.find(item => item.draft?.eventId === id)?.state
  const directions = {
    aiAgreesWithTap: [relation(states[1], 'ai-match'), relation(states[4], 'ai-match')],
    aiDisputesTapValue: relation(states[5], 'ai-value'),
    aiDisputesTapShooter: relation(states[6], 'ai-shooter'),
    aiFirstConfirmedByTapAndJersey: [states[7], states[8], states[9]].map(snapshot => relation(snapshot, 'ai-missing-score')),
    originalFiveStates: states[7].reconciliation.map(item => item.state),
  }
  assert.deepEqual(directions, {
    aiAgreesWithTap: ['AI ONLY', 'MATCHED'], aiDisputesTapValue: 'VALUE CONFLICT', aiDisputesTapShooter: 'SHOOTER CONFLICT',
    aiFirstConfirmedByTapAndJersey: ['AI ONLY', 'AI ONLY', 'MATCHED'],
    originalFiveStates: ['MATCHED', 'VALUE CONFLICT', 'SHOOTER CONFLICT', 'SCOREKEEPER ONLY', 'AI ONLY'],
  })
  const [home, guest] = ['Home', 'Guest'].map(name => page.getByRole('region', { name: name + ' scoring' }))
  const attribution = []
  for (const [panel, team] of [[home, state.setup.home], [guest, state.setup.guest]]) {
    await panel.getByRole('heading', { name: team.name }).waitFor()
    assert.equal(await panel.locator('[data-field=color]').textContent(), team.color)
    attribution.push(attributePlayer(fixture.game, state.setup, { color: team.color, jerseyNumber: '11' }))
  }
  assert.deepEqual(attribution.map(player => player.playerId), ['cedars-11', 'creek-11'])
  const abstentions = [[null, '11'], ['#000000', '11'], [state.setup.home.color, null], [state.setup.home.color, '22']]
    .map(([color, jerseyNumber]) => attributePlayer(fixture.game, state.setup, { color, jerseyNumber }))
  assert.deepEqual(abstentions, [null, null, null, null])

  const reviewRun = 'r13-synthetic-scorekeeper-review'
  const reader = { id: 'synthetic-scorekeeper-certified-reader', grants: [
    { organizationId: scope.organizationId, teamId: fixture.game.homeTeamId, permissions: ['read-certified'] },
  ] }
  const permits = (principal, owner, permission) => principal.grants.some(grant =>
    grant.organizationId === owner.organizationId && grant.teamId === owner.teamId && grant.permissions.includes(permission))
  const review = createReviewService({
    canScorekeep: (principal, owner) => permits(principal, owner, 'scorekeep'),
    canReadCertified: (principal, owner) => permits(principal, owner, 'read-certified'),
    now: () => '2026-11-30T06:00:00.000Z',
  })
  const modelEvents = fixture.draftEvents.map(({ eventId, mediaMs, side, playerId, value }) => ({
    ...scope, runId: reviewRun, sourceId: fixture.game.statsSourceId, eventId, mediaMs, side, playerId, value,
    eventRevision: 1, period: null, clockRemainingMs: null, outcome: 'made', origin: 'model', status: 'pending',
    confidence: { detection: 1, player: 1, value: 1, outcome: 1 }, flags: [], anchorRefs: [],
  }))
  let { revision } = review.startRun(actor, fixture.game, reviewRun, extension.expectedFinalScore, [], modelEvents)
  const commands = []
  function apply(action, eventId, expectedEventRevision, details = {}) {
    const reply = review.command(actor, { ...scope, runId: reviewRun, commandId: 'r13-' + revision,
      expectedRunRevision: revision, action, ...(eventId ? { eventId } : {}),
      ...(expectedEventRevision ? { expectedEventRevision } : {}), ...details })
    revision = reply.revision
    commands.push({ action, eventId, revision, fromEventRevision: expectedEventRevision,
      toEventRevision: reply.event?.eventRevision, value: reply.event?.value,
      playerId: reply.event?.playerId, status: reply.event?.status, reason: details.reason })
    return reply
  }
  const readDraft = () => review.readDraft(actor, scope, reviewRun)
  const score = box => Object.fromEntries(box.rows.filter(row => row.kind === 'team').map(row => [row.side, row.points]))
  const initialScore = score(readDraft().boxScore)
  assert.equal(readDraft().officialPointer, null)
  for (const event of modelEvents) {
    const pair = state.reconciliation.find(item => item.draft?.eventId === event.eventId)
    assert.ok(pair.score)
    const label = state.labels.findLast(item => item.scoreEventId === pair.score.eventId)
    assert.equal(label.source, 'scorekeeper-confirmed')
    let eventRevision = 1
    if (pair.state !== 'MATCHED') {
      const correction = apply('correct', event.eventId, eventRevision, { patch: {
        value: label.currentValue, playerId: label.playerId,
      }, reason: 'Scorekeeper Game Center label ' + label.labelId + ' resolves ' + pair.state })
      assert.equal(correction.event.origin, 'reviewer')
      assert.equal(correction.event.status, 'pending')
      eventRevision = correction.event.eventRevision
    }
    const confirmation = apply('confirm', event.eventId, eventRevision)
    assert.equal(confirmation.event.status, 'confirmed')
    assert.equal(confirmation.event.value, label.currentValue)
    assert.equal(confirmation.event.playerId, label.playerId)
  }
  for (const row of state.reconciliation.filter(item => item.state === 'SCOREKEEPER ONLY')) {
    const { eventId, mediaMs, side, value, playerId } = row.score
    const addId = 'review-' + eventId
    apply('add', addId, undefined, { patch: { mediaMs, side, value, playerId, outcome: 'made',
      ...(playerId === null ? { teamOnly: true } : {}) }, reason: 'Scorekeeper journal verified this otherwise missing score' })
    apply('confirm', addId, 1)
  }
  const certification = apply('certify', undefined, undefined, { patch: { coverageReviewed: true } })
  const { boxScore: official } = review.readOfficial(reader, scope, certification.officialPointer)
  assert.equal(official.certifiedBy, actor.id)
  assert.deepEqual(score(official), extension.expectedFinalScore)
  const reviewEvidence = { initialScore, certifiedScore: score(official),
    actor: actor.id, commands, audit: readDraft().audit }
  const visual = await page.locator('.panel').first().evaluate(element => ({
    background: getComputedStyle(element).backgroundColor, border: getComputedStyle(element).borderTopColor,
    font: getComputedStyle(element).fontFamily, accent: getComputedStyle(element).getPropertyValue('--accent').trim(),
  }))
  console.log(JSON.stringify({ evidence: 'SYNTHETIC', productDirection: 'David-supplied product direction (a), (b), (d)',
    gameId: scope.gameId, durationMs: extension.durationMs, setup: state.setup, attribution, abstentions,
    buttons, emitted, finalProvisionalScore: state.totals, directions, grade, review: reviewEvidence, visual }, null, 2))
} finally {
  await browser.close()
  server.close()
}
