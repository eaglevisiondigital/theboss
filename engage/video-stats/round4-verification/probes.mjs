import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { validateGame } from '../contracts.mjs'
import { game, scope, scorekeeper, family } from '../fixture.mjs'
import { createReviewService } from '../review.mjs'
import { syncEventsToScoreboard } from '../scoreboard-ocr.mjs'
import { detectDraftShotsFromVideo } from '../shot-video.mjs'
import { renderSyntheticShotVideo, syntheticShotVideoOptions } from '../shot-preview-fixture.mjs'
import { syntheticShots } from '../synthetic.mjs'
import { syntheticScoreboardTruth } from '../test-media-scoreboard.mjs'

const source = validateGame(game)
const events = syntheticShots(game, source, 'verification')
const anchors = syntheticScoreboardTruth(game)
const unresolved = events.find(event => event.flags.includes('ambiguous_jersey'))
const [synced] = syncEventsToScoreboard(game, [unresolved], anchors)
assert.equal(synced.playerId, null)
assert.equal(synced.confidence.player, 0)
assert.deepEqual(synced.flags, ['ambiguous_jersey'])
console.log('OCR preserves attribution', JSON.stringify({
  playerId: synced.playerId, playerConfidence: synced.confidence.player,
  flags: synced.flags, anchorRefs: synced.anchorRefs,
}))

for (const event of [{ ...unresolved, debugNote: 'probe' },
  { ...unresolved, confidence: { ...unresolved.confidence, debugNote: 0 } }]) {
  assert.throws(() => syncEventsToScoreboard(game, [event], anchors), { code: 'INVALID_CONTRACT' })
}
console.log('OCR rejects extra event and confidence keys: INVALID_CONTRACT')
const shortBracket = [2900, 3100].map((mediaMs, index) => ({
  ...anchors[index], mediaMs, clockRemainingMs: 450000 + index * 50,
}))
const [increasing] = syncEventsToScoreboard(game, [events[0]], shortBracket)
assert.equal(increasing.clockRemainingMs, null)
assert.deepEqual(increasing.anchorRefs, [])
console.log('OCR short upward clock remains unset: 450000 -> null -> 450050')

const directory = await mkdtemp(join(tmpdir(), 'boss-r4-verification-'))
try {
  const path = join(directory, 'stats.mp4')
  await renderSyntheticShotVideo(game, path)
  const { resolveRelease, ...options } = syntheticShotVideoOptions()
  assert.equal(typeof resolveRelease, 'function')
  const unassisted = await detectDraftShotsFromVideo({ game, runId: 'verification', ...options, path })
  assert.equal(unassisted.length, 4)
  assert.ok(unassisted.every(event => event.playerId === null &&
    event.confidence.player === 0 && event.flags.includes('unresolved_shooter')))
  console.log('Decoded clip without release/player adapter', JSON.stringify(unassisted.map(event =>
    [event.mediaMs, event.playerId, event.confidence.player, event.flags])))
} finally {
  await rm(directory, { recursive: true, force: true })
}

const host = () => createReviewService({
  canScorekeep: actor => actor === scorekeeper,
  canReadCertified: actor => actor === scorekeeper || actor === family,
})
const service = host()
assert.throws(() => service.startRun(family, game, 'verification', { home: 4, away: 1 }, [], events),
  { code: 'FORBIDDEN' })
service.startRun(scorekeeper, game, 'verification', { home: 4, away: 1 }, [], events)
assert.throws(() => host().readDraft(scorekeeper, scope, 'verification'), { code: 'FORBIDDEN' })
console.log('Review injected policy rejects family start; recreating service loses prior run: FORBIDDEN')
