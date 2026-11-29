import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { validateGame } from './contracts.mjs'
import { game } from './fixture.mjs'
import { readScoreboardAnchors, syncEventsToScoreboard } from './scoreboard-ocr.mjs'
import { syntheticShots } from './synthetic.mjs'
import { renderSyntheticScoreboard, SCOREBOARD_REGIONS, syntheticScoreboardTruth } from './test-media-scoreboard.mjs'

test('reads period, clock and score from synthetic video at the contract media timestamps', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'engage-test-ocr-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const videoPath = join(directory, 'scoreboard.mp4')
  await renderSyntheticScoreboard(videoPath)
  const observed = await readScoreboardAnchors(game, { videoPath, regions: SCOREBOARD_REGIONS })
  const keys = ({ mediaMs, period, clockRemainingMs, homeScore, awayScore }) =>
    ({ mediaMs, period, clockRemainingMs, homeScore, awayScore })
  assert.deepEqual(observed.map(keys), syntheticScoreboardTruth(game).map(keys))
  assert.ok(observed.every(anchor => anchor.provenance === 'ocr' && anchor.confidence > 0))
  const [shot] = syncEventsToScoreboard(game, syntheticShots(game, validateGame(game), 'test-run'), observed)
  assert.equal(shot.clockRemainingMs, 450000)
  assert.deepEqual(shot.anchorRefs, ['ocr-3000'])
})

test('interpolates running clocks and skips discontinuities', () => {
  const [base] = syntheticShots(game, validateGame(game), 'test-run')
  const baseAnchors = syntheticScoreboardTruth(game)
  const shot = { ...base, mediaMs: 3500 }
  const [synced] = syncEventsToScoreboard(game, [shot], baseAnchors)
  assert.equal(synced.clockRemainingMs, 449500)
  assert.deepEqual(synced.anchorRefs, ['truth-2', 'truth-3'])
  const periodChange = baseAnchors.slice(2, 4).map((anchor, index) => ({ ...anchor, period: index + 1 }))
  assert.deepEqual(syncEventsToScoreboard(game, [shot], periodChange), [shot])
  assert.deepEqual(syncEventsToScoreboard(game, [shot], baseAnchors, { maxGapMs: 500 }), [shot])
})
