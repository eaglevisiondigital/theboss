import assert from 'node:assert/strict'
import test from 'node:test'
import { game, scope, scorekeeper, setup } from '../fixture.mjs'
import { createReviewService } from '../review.mjs'

const service = () => createReviewService({ canScorekeep: () => true, canReadCertified: () => true })
const runId = 'demo-run'
const expectedFinalScore = { home: 4, away: 1 }

test('starts a review from developer-supplied draft events and OCR anchors', () => {
  const input = setup()
  const anchor = { ...input.draft().anchors[0], provenance: 'ocr', confidence: 0.81 }
  const event = input.page().events[0]
  event.confidence.detection = 0.67
  event.anchorRefs = [anchor.anchorId]
  const review = service()
  review.startRun(scorekeeper, game, runId, expectedFinalScore, [anchor], [event])
  const original = structuredClone(event)
  event.mediaMs += 1
  assert.deepEqual(review.readEventPage(scorekeeper, scope, runId).events, [original])
  assert.deepEqual(review.readDraft(scorekeeper, scope, runId).anchors, [anchor])
  const next = review.command(scorekeeper, { ...scope, runId, commandId: 'confirm-model-shot',
    action: 'confirm', eventId: original.eventId, expectedEventRevision: 1, expectedRunRevision: 1 })
  assert.equal(next.event.confidence.detection, 0.67)
})

test('rejects foreign, confirmed, duplicate and unanchored draft events before starting a run', () => {
  const [event] = setup().page().events
  const review = service()
  for (const input of [
    [{ ...event, organizationId: 'other-organization' }],
    [{ ...event, gameId: 'other-game' }],
    [{ ...event, runId: 'other-run' }],
    [{ ...event, status: 'confirmed' }],
    [{ ...event, anchorRefs: ['missing-anchor'] }],
    [event, event],
  ]) {
    assert.throws(() => review.startRun(scorekeeper, game, runId, expectedFinalScore, [], input),
      { code: 'INVALID_CONTRACT' })
  }
  review.startRun(scorekeeper, game, runId, expectedFinalScore, [], [])
  assert.deepEqual(review.readEventPage(scorekeeper, scope, runId).events, [])
})

test('rejects extra draft data and attribution that bypasses the reviewer', () => {
  const [event] = setup().page().events
  for (const invalid of [
    { ...event, debugNote: 'unrecognized data' },
    { ...event, confidence: { ...event.confidence, identity: 1 } },
    { ...event, playerId: null, flags: ['team_only'] },
    { ...event, flags: ['ambiguous_jersey'] },
  ]) {
    assert.throws(() => service().startRun(scorekeeper, game, runId, expectedFinalScore, [], [invalid]),
      { code: 'INVALID_CONTRACT' })
  }
  const watch = game.sources.find(source => source.purpose === 'watch')
  const stats = game.sources.find(source => source.purpose === 'stats')
  const sharedMediaGame = { ...game, sources: [stats, { ...watch, locatorRef: stats.locatorRef }] }
  assert.throws(() => service().startRun(scorekeeper, sharedMediaGame, runId, expectedFinalScore, [], [event]),
    { code: 'WATCH_STATS_SOURCE_COLLISION' })
})
