import assert from 'node:assert/strict'
import test from 'node:test'
import { compareAccuracy, gradePostGame, measurePostGameReview, syntheticAccuracyInput } from './accuracy.mjs'
import { deriveBoxScore } from './box-score.mjs'

test('frozen synthetic fixture agrees with the independently authored shot and score book', () => {
  const report = compareAccuracy(syntheticAccuracyInput())
  assert.deepEqual([report.attempts.matched, report.makes.matched, report.scoreSync.matched], [4, 3, 1])
  for (const category of ['attempts', 'makes', 'scoreSync']) {
    assert.equal(report[category].agreement, 1)
  }
})

test('one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings', () => {
  const input = syntheticAccuracyInput()
  input.draftEvents[0].outcome = 'missed'
  input.draftEvents.push({ ...input.draftEvents[1], eventId: 'duplicate' })
  input.draftAnchors[0].homeScore++
  const { attempts, makes, scoreSync } = compareAccuracy(input)
  assert.deepEqual([attempts.matched, attempts.falsePositives, attempts.falseNegatives], [4, 1, 0])
  assert.deepEqual([makes.matched, makes.falsePositives, makes.falseNegatives], [2, 0, 1])
  assert.deepEqual([scoreSync.matched, scoreSync.falsePositives, scoreSync.falseNegatives], [0, 1, 1])
})

test('timestamp tolerance is inclusive and matching reassigns competing candidates', () => {
  const input = syntheticAccuracyInput()
  const draft = input.draftEvents[0]
  const human = input.humanEvents[0]
  input.draftEvents = [{ ...draft, mediaMs: 3100 }, { ...draft, mediaMs: 2900, eventId: 'other' }]
  input.humanEvents = [human, { ...human, mediaMs: 3200, eventId: 'other-human' }]
  assert.equal(compareAccuracy(input, { shotToleranceMs: 100 }).attempts.matched, 2)
  assert.equal(compareAccuracy(input, { shotToleranceMs: 99 }).attempts.matched, 0)
})

test('bad scope and empty observations have explicit outcomes', () => {
  const input = syntheticAccuracyInput()
  input.draftAnchors = []
  input.humanAnchors = []
  assert.equal(compareAccuracy(input).scoreSync.agreement, null)
  input.draftEvents[0].organizationId = 'other-org'
  assert.throws(() => compareAccuracy(input), /ACCURACY_GAME_SCOPE_MISMATCH/)
})

test('grades null draft shooters as incorrect on identifiable matched attempts', () => {
  const input = syntheticAccuracyInput()
  input.draftEvents[0].playerId = null
  assert.deepEqual(compareAccuracy(input).shooterAttribution, {
    identifiableMatched: 3, correct: 2, accuracy: 2 / 3,
  })
})

test('reports score deltas, OCR confidence, coverage, and review time', () => {
  const { game, draftEvents, draftAnchors, humanEvents } = syntheticAccuracyInput()
  draftEvents[0].outcome = 'missed'
  const expectedFinalScore = { home: 4, away: 1 }
  const report = measurePostGameReview({
    run: { game, runId: 'synthetic', draftEvents, expectedFinalScore,
      anchors: [...draftAnchors, { provenance: 'ocr', confidence: 0.8 }, { provenance: 'ocr', confidence: 1 }] },
    official: { boxScore: { rows: [
      { kind: 'team', side: 'home', points: 4 }, { kind: 'team', side: 'away', points: 1 },
    ] } },
    scoringPlays: humanEvents,
    activeReviewMs: 25,
  })
  assert.deepEqual(report.scoreReconciliation.draftMinusExpected, { home: -2, away: 0 })
  assert.deepEqual(report.scoreReconciliation.confirmedMinusExpected, { home: 0, away: 0 })
  assert.deepEqual(report.ocrConfidence, { count: 2, min: 0.8, median: 0.9, max: 1, values: [0.8, 1] })
  assert.equal(report.unattributedEvents.count, 1)
  assert.deepEqual(report.scoringCoverage, { matched: 2, total: 3, recall: 2 / 3, missedEventIds: ['book-shot-1'] })
  assert.equal(report.activeReviewMs, 25)
})

test('shooter grading follows the closest shot pairing independently of input order and shooter IDs', () => {
  const input = syntheticAccuracyInput()
  const event = input.humanEvents[0]
  const second = { ...event, eventId: 'book-second', mediaMs: event.mediaMs + 300, playerId: 'h2' }
  input.humanEvents = [second, event]
  input.draftEvents = [
    { ...event, eventId: 'draft-first', mediaMs: event.mediaMs + 100, playerId: 'h2' },
    { ...second, eventId: 'draft-second', mediaMs: second.mediaMs + 100, playerId: 'h1' },
  ]
  const evaluate = () => compareAccuracy(input).shooterAttribution
  assert.deepEqual(evaluate(), { identifiableMatched: 2, correct: 0, accuracy: 0 })
  input.draftEvents.reverse()
  input.humanEvents.reverse()
  assert.deepEqual(evaluate(), { identifiableMatched: 2, correct: 0, accuracy: 0 })
})

test('grades the certified run and keeps external agreement conditional on an independent reference', () => {
  const { game, draftEvents, draftAnchors, humanEvents, humanAnchors } = syntheticAccuracyInput()
  const runId = draftEvents[0].runId
  const run = { game, draftEvents, anchors: draftAnchors, runId, expectedFinalScore: { home: 4, away: 1 } }
  const reviewedEvents = humanEvents.map(event => ({ ...event, runId }))
  const official = { boxScore: deriveBoxScore(game, {
    runId, revision: 2, events: new Map(reviewedEvents.map(event => [event.eventId, event])),
  }, { at: '2026-01-01T00:00:00Z', actorId: 'reviewer' }) }
  const input = { run, official, reviewedEvents, activeReviewMs: 200 }
  const internal = gradePostGame(input)
  assert.equal(internal.reference, null)
  assert.equal(internal.coverageBasis, 'certified review events')
  assert.equal(internal.scoringCoverage.matched, 3)
  const reference = { basis: 'synthetic_fixture', humanEvents, humanAnchors }
  assert.deepEqual(gradePostGame({ ...input, reference }).reference.exactAfterReview,
    { exact: true, differences: [] })
  const changedBook = [{ ...humanEvents[0], playerId: 'h2' }, ...humanEvents.slice(1)]
  const changed = gradePostGame({ ...input, reference: { ...reference, humanEvents: changedBook } })
  assert.equal(changed.reference.exactAfterReview.exact, false)
  assert.deepEqual(changed.scoreReconciliation.confirmedMinusExpected, { home: 0, away: 0 })
  assert.throws(() => gradePostGame({ ...input, official: { boxScore: { ...official.boxScore, runId: 'other' } } }),
    { code: 'ACCURACY_RUN_MISMATCH' })
  assert.throws(() => gradePostGame({ ...input, reviewedEvents: reviewedEvents.slice(1) }),
    { code: 'ACCURACY_REVIEW_MISMATCH' })
})
