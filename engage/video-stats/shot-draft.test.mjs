import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { validateEvent, validateGame } from './contracts.mjs'
import { game, scope } from './fixture.mjs'
import { detectDraftShots } from './shot-draft.mjs'
import { renderSyntheticShotVideo, syntheticShotInput, syntheticShotVideoOptions } from './shot-preview-fixture.mjs'
import { detectDraftShotsFromVideo } from './shot-video.mjs'

const runId = 'shot-test-run'
const results = [
  [3000, 'home', 2, 'made', 'shot_zone_midrange'],
  [5000, 'away', 3, 'missed', 'shot_zone_above_arc_three'],
  [7000, 'away', 1, 'made', 'shot_zone_free_throw'],
  [9000, 'home', 2, 'made', 'shot_zone_midrange'],
]
const summary = events => events.map(({ mediaMs, side, value, outcome, flags }) =>
  [mediaMs, side, value, outcome, flags[0]])

test('detects and projects attempts from rendered fixed-view RGB trajectories', () => {
  const anchors = [2000, 4000].map(mediaMs => ({
    ...scope, anchorId: 'anchor-' + mediaMs, sourceId: game.statsSourceId, mediaMs, period: 1,
    clockRemainingMs: 600000 - mediaMs, homeScore: 0, awayScore: 0, provenance: 'ocr', confidence: 0.9,
  }))
  const events = detectDraftShots({ game, runId, anchors, ...syntheticShotInput(game) })
  assert.deepEqual(summary(events), results)
  const source = validateGame(game)
  for (const event of events) {
    validateEvent(event, game, source)
    assert.equal(event.status, 'pending')
    assert.equal(event.origin, 'model')
    assert.ok(event.confidence.detection > 0 && event.confidence.detection < 1)
  }
  assert.equal(events[0].period, 1)
  assert.equal(events[0].clockRemainingMs, 597000)
  assert.deepEqual(events[0].anchorRefs, ['anchor-2000', 'anchor-4000'])
  assert.equal(events[1].clockRemainingMs, null)
})

test('keeps outcome and attribution uncertain when the descending ball is obscured', () => {
  const { frames, court } = syntheticShotInput(game)
  const cropped = frames.filter(({ mediaMs }) => mediaMs >= 3000 && mediaMs <= 3400)
    .map(({ mediaMs, ball }) => ({ mediaMs, ball }))
  const [event] = detectDraftShots({ game, runId, frames: cropped, court })
  assert.equal(event.outcome, 'unknown')
  assert.equal(event.confidence.outcome, 0)
  assert.equal(event.side, null)
  assert.equal(event.playerId, null)
  assert.deepEqual(event.flags, ['shot_zone_midrange', 'projected_release', 'uncertain_outcome'])
})

test('separates two shots when the tracked ball stays visible between attempts', () => {
  const { frames, court } = syntheticShotInput(game)
  const first = frames.filter(frame => frame.mediaMs >= 3000 && frame.mediaMs <= 3700)
  const second = frames.filter(frame => frame.mediaMs >= 5000 && frame.mediaMs <= 5700)
    .map(frame => ({ ...frame, mediaMs: frame.mediaMs - 1100 }))
  const bridge = { mediaMs: 3800, ball: { x: 400, y: 260, confidence: 0.8 } }
  const events = detectDraftShots({ game, runId, court, frames: [...first, bridge, ...second] })
  assert.deepEqual(summary(events), [results[0], [3900, ...results[1].slice(1)]])
})

test('decodes an encoded post-game clip and emits v1 attempts at media timestamps', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'engage-shots-test-'))
  try {
    const path = join(folder, 'fixture.mp4')
    await renderSyntheticShotVideo(game, path)
    const events = await detectDraftShotsFromVideo({ game, runId, path, ...syntheticShotVideoOptions(game) })
    assert.deepEqual(summary(events), results)
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})
