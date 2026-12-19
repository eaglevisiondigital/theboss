import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { family, fixtureOutput, game, reviewFixture, scope, scorekeeper, setup } from './fixture.mjs'

const error = (action, code) => assert.throws(action, { code })

test('requires a separate watch source and qualified stats source', () => {
  const { service } = setup()
  error(() => service.startRun(scorekeeper, { ...game, statsSourceId: 'watch-1' }, 'other',
    { home: 4, away: 1 }), 'STATS_SOURCE_REQUIRED')
  error(() => service.startRun(scorekeeper, { ...game, sources: game.sources.slice(0, 1) },
    'other', { home: 4, away: 1 }), 'STATS_SOURCE_REQUIRED')
})

test('applies org, owning-team and explicit scorekeeper policy on the server', () => {
  const { service, runId } = setup()
  const crossTeam = { ...scorekeeper, productTags: ['engage'], grants: [
    { organizationId: 'demo-org', teamId: 'demo-away', permissions: ['scorekeep', 'read-certified'] },
  ] }
  error(() => service.startRun(crossTeam, game, 'other', { home: 4, away: 1 }), 'FORBIDDEN')
  error(() => service.readDraft(crossTeam, scope, runId), 'FORBIDDEN')
  error(() => service.command(crossTeam, { ...scope, runId, expectedRunRevision: 1,
    commandId: 'cross-team', action: 'confirm', eventId: 'shot-1',
    expectedEventRevision: 1 }), 'FORBIDDEN')
  error(() => service.readOfficial(crossTeam, scope), 'FORBIDDEN')
  error(() => service.readDraft(family, scope, runId), 'FORBIDDEN')
  error(() => service.readOfficial({ ...family, grants: [
    { ...family.grants[0], organizationId: 'wrong-org' },
  ] }, scope), 'FORBIDDEN')
  assert.equal(service.readOfficial(family, scope), null)
})

test('rejects stale revisions and replays commands without a second mutation', () => {
  const { service, runId, draft } = setup()
  const command = { ...scope, runId, commandId: 'stable', action: 'confirm', expectedRunRevision: 1,
    eventId: 'shot-1', expectedEventRevision: 1 }
  error(() => service.command(family, command), 'FORBIDDEN')
  const result = service.command(scorekeeper, command)
  assert.deepEqual(service.command(scorekeeper, command), result)
  error(() => service.command(scorekeeper, { ...command, reason: 'different' }), 'COMMAND_ID_CONFLICT')
  error(() => service.command(scorekeeper, { ...command, commandId: 'stale' }), 'STALE_RUN')
  error(() => service.command(scorekeeper, { ...command, commandId: 'stale', expectedRunRevision: 2 }),
    'STALE_EVENT')
  assert.equal(draft().audit.length, 1)
})

test('gates certification on attribution, coverage and exact reconciliation', () => {
  const { confirm, command, certify, service, page } = setup({ home: 5, away: 1 })
  error(() => confirm('shot-4'), 'ATTRIBUTION_REVIEW_REQUIRED')
  error(() => command('certify'), 'COVERAGE_REVIEW_REQUIRED')
  error(certify, 'REVIEW_REQUIRED')
  error(() => reviewFixture({ confirm, command, certify }), 'SCORE_MISMATCH')
  assert.equal(service.readOfficial(family, scope), null)
  assert.equal(page().runRevision, 9)
})

test('certifies the exact box score and preserves certified clip and score revisions', () => {
  const review = setup()
  const { service, runId, draft, page, command, confirm, certify } = review
  const firstPage = page({ limit: 2 })
  assert.deepEqual(firstPage.events.map(event => event.eventId), ['shot-1', 'shot-2'])
  assert.deepEqual(page({ after: firstPage.next }).events.map(event => event.eventId), ['shot-3', 'shot-4'])
  const { officialPointer } = reviewFixture(review)
  error(() => page({ after: firstPage.next }), 'STALE_RUN')
  const official = service.readOfficial(family, scope)
  assert.equal(official.boxScore.reviewNeeded, false)
  assert.doesNotMatch(JSON.stringify(official), /locatorRef|demo_stats|demo_watch/)
  assert.deepEqual(official.boxScore.rows.map(row =>
    [row.kind, row.side, row.playerId, row.FGM, row.FGA, row['3PM'], row['3PA'], row.FTM, row.FTA, row.points]), [
    ['team', 'home', null, 2, 2, 0, 0, 0, 0, 4],
    ['team', 'away', null, 0, 1, 0, 1, 1, 1, 1],
    ['player', 'home', 'h1', 1, 1, 0, 0, 0, 0, 2],
    ['player', 'away', 'a1', 0, 1, 0, 1, 1, 1, 1],
    ['unattributed', 'home', null, 1, 1, 0, 0, 0, 0, 2],
  ])
  assert.equal(page().events.find(event => event.eventId === 'manual-shot').status, 'excluded')
  assert.equal(page().events.find(event => event.eventId === 'shot-4').playerId, null)
  service.startRun(scorekeeper, { ...game, gameRevision: 2 }, 'rerun', { home: 4, away: 1 })
  assert.deepEqual(service.readOfficial(family, scope), official)
  assert.equal(draft().boxScore.state, 'draft')
  const clip = official.highlights[0]
  assert.equal(clip.startMs, 1000)
  assert.equal(official.highlights.at(-1).endMs, 11000)
  command('correct', { eventId: 'shot-1', expectedEventRevision: clip.eventRevision,
    patch: { playerId: 'h2' }, reason: 'Verified jersey with scorekeeper' })
  assert.deepEqual(service.readOfficialClip(family, scope, clip), clip)
  confirm('shot-1', clip.eventRevision + 1)
  certify()
  assert.equal(service.readOfficialClip(family, scope, clip), null)
  assert.deepEqual(service.readOfficialClip(family, scope, { ...clip, revision: officialPointer }), clip)
  assert.deepEqual(service.readOfficial(family, scope, officialPointer), official)
  assert.equal(service.readDraft(scorekeeper, scope, runId).audit.at(-1).coverageReviewed, true)
})

test('checked-in UI fixture matches the server outputs', () => {
  assert.deepEqual(JSON.parse(readFileSync(new URL('./ui-fixture.v1.json', import.meta.url))), fixtureOutput())
})
