import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { buildAutonomyDraft, readAutonomyReviewPage } from '../autonomy-draft.mjs'
import { deriveBoxScore } from '../box-score.mjs'
import { game, scope, scorekeeper, family } from '../fixture.mjs'
import { createReviewService } from '../review.mjs'
import { detectDraftShots } from '../shot-draft.mjs'

const fixture = JSON.parse(await readFile(new URL('./synthetic-sequence.json', import.meta.url), 'utf8'))
const runId = 'round11-autonomy-synthetic'
const sourceId = game.statsSourceId
const identify = observation => ({ ...scope, sourceId, confidence: 0.95, ...observation })
const frames = fixture.attempts.flatMap(attempt => fixture.flightY.map((y, index) => ({
  mediaMs: attempt.mediaMs + index * 100,
  ball: { x: attempt.x[index], y, confidence: 0.95 },
  ...(index === 0 ? { release: { floorX: attempt.x[0], floorY: attempt.floorY ?? y + fixture.court.releaseOffsetY,
    side: attempt.side, jerseyNumber: attempt.side === 'away' ? '00' : null, confidence: 0.95 } } : {}),
})))
const releaseObservations = fixture.attempts.map(({ mediaMs, context }) => identify({
  ...context, observationId: 'release-' + mediaMs, mediaMs,
}))
const refereeObservations = fixture.refereeObservations.map(identify)
const restarts = fixture.restarts.map(identify)
const anchors = fixture.ocr.map(anchor => identify({ ...anchor, period: 1,
  clockRemainingMs: 480000 - anchor.mediaMs, provenance: 'ocr' }))
const draftEvents = detectDraftShots({ game, runId, court: fixture.court, frames, anchors })
const input = { game, runId, draftEvents, releaseObservations, refereeObservations, restarts, anchors }
const draft = buildAutonomyDraft(input)
const totals = boxScore => boxScore.rows.filter(row => row.kind === 'team')
  .map(({ side, points }) => ({ side, points }))

assert.equal(draft.events.length, fixture.reference.length)
const perEvent = draft.events.map((event, index) => {
  const reviewEvent = draft.reviewEvents[index]
  const score = deriveBoxScore(game, { runId, revision: 1, events: new Map([[event.eventId, reviewEvent]]) })
  return { ...event, draftPoints: totals(score).find(row => row.side === event.side).points }
})
assert.deepEqual(perEvent.map(({ mediaMs, value, outcome, draftPoints }) =>
  ({ mediaMs, value, outcome, draftPoints })), fixture.reference)
assert.ok(perEvent.every(event => event.physicalOutcome === 'made' && event.valueBasis && event.outcomeBasis))
assert.deepEqual(totals(draft.draftBoxScore), [{ side: 'home', points: 2 }, { side: 'away', points: 4 }])
assert.equal(perEvent[2].outcomeBasis, 'OPPONENT_END_LINE_RESTART_AND_OCR_INCREMENT')
assert.deepEqual(draft.signals.map(({ type }) => type), ['BASKET COUNTED', 'BASKET COUNTED', 'BASKET WAVED OFF', 'FOUL REPORT'])
assert.equal(draft.signals.at(-1).jerseyNumber, '00')
const noFoul = buildAutonomyDraft({ ...input,
  refereeObservations: refereeObservations.filter(observation => observation.gesture !== 'JERSEY_DIGITS_TO_TABLE') })
assert.deepEqual(noFoul.events, draft.events)
assert.deepEqual(noFoul.draftBoxScore, draft.draftBoxScore)

// Separate safety-of-attribution and review checks from the independently authored value reference.
const conflictingEvidence = buildAutonomyDraft({ ...input, refereeObservations: [...refereeObservations,
  identify({ observationId: 'conflicting-signal', mediaMs: 1900, refereeVisible: true,
    gesture: 'FOREARMS_SCISSOR_ACROSS_CHEST' })] })
assert.equal(conflictingEvidence.events[0].outcome, 'UNRESOLVED')
assert.equal(conflictingEvidence.events[0].outcomeBasis, 'CONFLICTING_OFFICIATING_EVIDENCE')
assert.equal(conflictingEvidence.reviewEvents[0].outcome, 'unknown')
const restartOnly = buildAutonomyDraft({ ...input, refereeObservations: [], restarts: [...restarts,
  identify({ observationId: 'restart-5', mediaMs: 8290, deadBallAtMs: 7530, side: 'home',
    kind: 'DEAD_BALL_SPOT_THROW_IN' })], anchors: [...anchors, ...[7470, 8340].map(mediaMs =>
  identify({ anchorId: 'wave-score-' + mediaMs, mediaMs, homeScore: 2, awayScore: 4,
    period: 1, clockRemainingMs: 480000 - mediaMs, provenance: 'ocr' }))] })
assert.equal(restartOnly.events[4].outcome, 'WAVED OFF')
assert.equal(restartOnly.events[4].outcomeBasis, 'PRE_RELEASE_DEAD_BALL_RESTART_AND_NO_OCR_INCREMENT')
assert.throws(() => buildAutonomyDraft({ ...input, refereeObservations: [
  { ...refereeObservations[0], gameId: 'other-game' },
] }), { code: 'INVALID_AUTONOMY_OBSERVATION' })

const review = createReviewService({
  canScorekeep: (actor, owner) => actor.grants.some(grant => grant.organizationId === owner.organizationId &&
    grant.teamId === owner.teamId && grant.permissions.includes('scorekeep')),
  canReadCertified: () => false,
})
review.startRun(scorekeeper, game, runId, { home: 2, away: 4 }, anchors, draft.reviewEvents)
const reviewPage = readAutonomyReviewPage({ review, actor: scorekeeper, scope, runId, draft })
const waved = reviewPage.events.find(event => event.autonomy.outcome === 'WAVED OFF')
assert.equal(waved.status, 'pending')
assert.equal(waved.outcome, 'unknown')
assert.equal(waved.autonomy.physicalOutcome, 'made')
assert.equal(waved.autonomyReviewLabel, 'Made basket · waved off')
assert.throws(() => readAutonomyReviewPage({ review, actor: family, scope, runId, draft }), { code: 'FORBIDDEN' })
assert.throws(() => review.command(scorekeeper, { ...scope, runId, commandId: 'confirm-waved',
  expectedRunRevision: 1, eventId: waved.eventId, expectedEventRevision: 1, action: 'confirm' }),
{ code: 'ATTRIBUTION_REVIEW_REQUIRED' })
const exclude = review.command(scorekeeper, { ...scope, runId, commandId: 'exclude-reviewed-waved-basket',
  expectedRunRevision: 1, eventId: waved.eventId, expectedEventRevision: 1, action: 'exclude',
  reason: 'Referee waved off the made basket in the recording' })
assert.equal(exclude.event.status, 'excluded')

const knownValueCases = fixture.reference.filter(event => event.value !== 'INDETERMINATE').length
console.log(JSON.stringify({ productDirection: 'David-supplied product direction', provenance: fixture.provenance, grade: {
  shotValue: { agree: perEvent.length, compared: fixture.reference.length, knownValueCases,
    expectedAbstentions: fixture.reference.length - knownValueCases },
  basketOutcome: { agree: perEvent.length, compared: fixture.reference.length },
  draftPointConsequences: { agree: perEvent.length, compared: fixture.reference.length },
}, events: perEvent, emittedRefereeSignals: draft.signals, draftTotals: totals(draft.draftBoxScore),
review: { eventId: waved.eventId, displayedJudgment: waved.autonomyReviewLabel, initialStatus: waved.status,
  wavedOffDraftPoints: 0, humanAction: 'exclude', reviewedStatus: exclude.event.status, deniedCrossRole: true },
checks: { conflictingEvidenceUnresolved: true, deadBallContinuationWavedOff: true,
  crossGameEvidenceDenied: true, foulOmissionPreservesShotResults: true } }, null, 2))
