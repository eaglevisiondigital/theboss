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
