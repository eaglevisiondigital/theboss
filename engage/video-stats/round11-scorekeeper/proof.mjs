import assert from 'node:assert/strict'
import { fixture, scope, actor, syntheticSession } from './synthetic-session.mjs'
import { attributePlayer, createScorekeeper } from './scorekeeper.mjs'
import { gradeScorekeeperLabels } from './scorekeeper-accuracy.mjs'

const clockBase = Date.parse('2026-11-29T23:00:00Z')
let elapsed = 0
const service = syntheticSession({ now: () => new Date(clockBase + elapsed).toISOString() })
const settings = fixture.actions[0]
const pregame = createScorekeeper({
  game: { ...fixture.game, sources: [], statsSourceId: null }, teamNames: fixture.teamNames,
  ownerTeamId: fixture.game.homeTeamId,
  canScorekeep: (principal, owner) => principal === actor && owner.teamId === fixture.game.homeTeamId,
})
assert.equal(pregame.command(actor, scope, settings, 'setup-command').stream.length, 1)
assert.equal(pregame.command(actor, scope, settings, 'setup-command').stream.length, 1)
assert.throws(() => pregame.command(actor, scope, {
  ...settings, home: { ...settings.home, color: '#ffffff' },
}, 'setup-command'), { code: 'COMMAND_ID_REUSED' })
for (const grants of [
  [],
  [{ organizationId: scope.organizationId, teamId: fixture.game.awayTeamId, permissions: ['scorekeep'] }],
  [{ organizationId: 'foreign-org', teamId: fixture.game.homeTeamId, permissions: ['scorekeep'] }],
  [{ organizationId: scope.organizationId, teamId: fixture.game.homeTeamId, permissions: ['read-certified'] }],
]) {
  const unauthorized = { id: 'synthetic-unauthorized', grants }
  assert.throws(() => service.read(unauthorized, scope), { code: 'FORBIDDEN' })
  assert.throws(() => service.command(unauthorized, scope, settings), { code: 'FORBIDDEN' })
}
assert.throws(() => service.command(actor, { ...scope, gameId: 'foreign-game' }, settings), { code: 'FORBIDDEN' })
assert.throws(() => service.command(actor, scope, {
  ...settings, guest: { ...settings.guest, color: settings.home.color.toLowerCase() },
}), { code: 'INVALID_TEAM_SETUP' })

for (const action of fixture.actions) {
  elapsed = action.mediaMs ?? 0
  service.command(actor, scope, action)
}

const state = service.read(actor, scope)
const found = (color, jerseyNumber) => attributePlayer(fixture.game, state.setup, { color, jerseyNumber })
const attribution = {
  home11: found('#196bbc', '11'),
  guest11: found('#e8442e', '11'),
  missingColor: found(null, '11'),
  missingNumber: found('#196bbc', null),
  unknownColor: found('#000000', '11'),
  duplicateWithinOneRoster: found('#196bbc', '22'),
}
assert.equal(attribution.home11.playerId, 'cedars-11')
assert.equal(attribution.guest11.playerId, 'creek-11')
for (const result of Object.values(attribution).slice(2)) assert.equal(result, null)
assert.throws(() => service.command(actor, scope, settings), { code: 'SETUP_LOCKED' })
assert.throws(() => service.command(actor, scope, {
  type: 'score', mediaMs: 16000, teamId: 'cedars', value: 2, jerseyNumber: '22',
}), { code: 'JERSEY_NUMBER_UNRESOLVED' })
assert.throws(() => service.command(actor, scope, {
  type: 'correction', mediaMs: 16500, targetEventId: 'sk-2', direction: 'take-away', value: 3,
}), { code: 'CORRECTION_OUT_OF_RANGE' })
assert.equal(service.read(actor, scope).stream.length, fixture.actions.length)

const reconciliation = state.reconciliation.map(({ state, score, draft, reason, distanceMs }) => ({
  state, scoreEventId: score?.eventId ?? null, scoreValue: score?.value ?? null,
  scorePlayerId: score?.playerId ?? null, draftEventId: draft?.eventId ?? null,
  draftValue: draft?.value ?? null, draftPlayerId: draft?.playerId ?? null, distanceMs, reason,
}))
assert.deepEqual(reconciliation.map(item => item.state), [
  'MATCHED', 'VALUE CONFLICT', 'SHOOTER CONFLICT', 'SCOREKEEPER ONLY', 'AI ONLY',
])
assert.deepEqual(state.totals, { home: 4, away: 4 })
assert.equal(state.stream[7].playerId, null)
assert.equal(state.labels[7].source, 'scorekeeper-entered')
assert.equal(state.stream[8].type, 'foul')
assert.equal(state.labels.length, state.stream.length)
assert.equal(state.stream[1].value, 1)
assert.equal(state.effectiveScores[0].value, 2)
assert.equal(state.effectiveScores[0].playerId, 'cedars-11')
const scorekeeperAccuracy = gradeScorekeeperLabels(state)
assert.deepEqual(scorekeeperAccuracy.shotValue, { correct: 2, compared: 3 })
assert.deepEqual(scorekeeperAccuracy.shooterAttribution, { correct: 2, compared: 3 })

const proof = {
  classification: fixture.classification, permissions: 'PASS', pregameWithoutStatsSource: 'PASS',
  stream: state.stream, reconciliation, labels: state.labels, attribution,
  scorekeeperAccuracy, scorekeeperTotals: state.totals,
}
console.log(JSON.stringify(proof, null, 2))
