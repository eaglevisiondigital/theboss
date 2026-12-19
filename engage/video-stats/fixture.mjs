import { createReviewService } from './review.mjs'

export const scope = { schemaVersion: 1, organizationId: 'demo-org', gameId: 'demo-game' }
export const game = {
  ...scope, gameRevision: 1, sport: 'basketball', divisionId: 'demo-division',
  rulesetVersion: 'demo-basketball-v1', homeTeamId: 'demo-home', awayTeamId: 'demo-away',
  rosters: {
    home: { revision: 1, players: [
      { playerId: 'h1', name: 'Demo Home One', jerseyNumber: '07' },
      { playerId: 'h2', name: 'Demo Home Two', jerseyNumber: '07' },
    ] },
    away: { revision: 1, players: [{ playerId: 'a1', name: 'Demo Away One', jerseyNumber: '00' }] },
  },
  statsSourceId: 'stats-1',
  sources: ['stats', 'watch'].map(purpose => ({
    sourceId: purpose + '-1', ownerTeamId: 'demo-home', purpose, provider: 'synthetic',
    kind: purpose === 'stats' ? 'uploaded_file' : 'external_playback',
    locatorRef: 'demo_' + purpose, qualifiedFixedView: purpose === 'stats',
    segment: { startMs: 1000, endMs: 11000 },
  })),
}
export const scorekeeper = { id: 'demo-scorekeeper', grants: [
  { organizationId: 'demo-org', teamId: 'demo-home', permissions: ['scorekeep', 'read-certified'] },
] }
export const family = { id: 'demo-family', grants: [
  { organizationId: 'demo-org', teamId: 'demo-home', permissions: ['read-certified'] },
] }

export function setup(expected = { home: 4, away: 1 }) {
  function permits(actor, owner, permission) {
    return actor.grants?.some(grant => grant.organizationId === owner.organizationId &&
      grant.teamId === owner.teamId && grant.permissions.includes(permission)) === true
  }
  const service = createReviewService({
    canScorekeep: (actor, owner) => permits(actor, owner, 'scorekeep'),
    canReadCertified: (actor, owner) => permits(actor, owner, 'read-certified'),
    now: () => '2026-01-01T00:00:00.000Z',
  })
  const runId = 'demo-run'
  const anchors = [{ ...scope, anchorId: 'anchor-1', sourceId: 'stats-1', mediaMs: 3000,
    period: 1, clockRemainingMs: 450000, homeScore: 2, awayScore: 0, provenance: 'manual',
    confidence: 1 }]
  service.startRun(scorekeeper, game, runId, expected, anchors)
  let revision = 1
  const command = (action, fields = {}) => {
    const result = service.command(scorekeeper, { ...scope, runId, expectedRunRevision: revision,
      commandId: 'demo-command-' + revision, action, ...fields })
    revision = result.revision
    return result
  }
  const confirm = (eventId, expectedEventRevision = 1) =>
    command('confirm', { eventId, expectedEventRevision })
  const certify = () => command('certify', { patch: { coverageReviewed: true } })
  const draft = () => service.readDraft(scorekeeper, scope, runId)
  const page = options => service.readEventPage(scorekeeper, scope, runId, options)
  return { service, runId, command, confirm, certify, draft, page }
}

export function reviewFixture(review) {
  const { confirm, command, certify } = review
  confirm('shot-1')
  confirm('shot-2')
  confirm('shot-3')
  command('correct', { eventId: 'shot-4', expectedEventRevision: 1, patch: { teamOnly: true },
    reason: 'Duplicate jersey. Team attribution verified.' })
  confirm('shot-4', 2)
  command('add', { eventId: 'manual-shot', patch: { mediaMs: 9000, side: 'home',
    playerId: 'h2', value: 2, outcome: 'missed' } })
  confirm('manual-shot')
  command('exclude', { eventId: 'manual-shot', expectedEventRevision: 2, reason: 'Duplicate attempt' })
  return certify()
}

export function fixtureOutput() {
  const review = setup()
  const initial = { ...review.draft(), eventPage: review.page({ limit: 2 }) }
  const certification = reviewFixture(review)
  return {
    game, initial, reviewed: { ...review.draft(), eventPage: review.page() },
    official: review.service.readOfficial(family, scope), certification,
  }
}
