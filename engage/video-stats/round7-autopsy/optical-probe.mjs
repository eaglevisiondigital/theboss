import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { game as baseGame } from '../fixture.mjs'
import { detectDraftShotsFromVideo } from '../shot-video.mjs'
import {
  renderSyntheticJerseyVideo, renderSyntheticShotVideo, syntheticShotVideoOptions,
} from '../shot-preview-fixture.mjs'

const directory = await mkdtemp(join(tmpdir(), 'boss-r7-optical-'))
try {
  const game = structuredClone(baseGame)
  const courtClip = join(directory, 'court.mp4')
  const jerseyClip = join(directory, 'jersey.mp4')
  await renderSyntheticShotVideo(game, courtClip)
  const playerCalibration = await renderSyntheticJerseyVideo(courtClip, jerseyClip)
  const digest = createHash('sha256').update(await readFile(jerseyClip)).digest('hex')
  game.sources.find(source => source.sourceId === game.statsSourceId).digest = digest
  const { width, height, fps, court } = syntheticShotVideoOptions()
  const input = { game, runId: 'round7-autopsy', path: jerseyClip, width, height, fps, court }
  const observe = async options => {
    const events = await detectDraftShotsFromVideo({ ...input, ...options })
    const event = events.find(event => Math.abs(event.mediaMs - 5000) <= 200)
    return { event: event ? { mediaMs: event.mediaMs, playerId: event.playerId,
      confidence: event.confidence.player, flags: event.flags } : null,
      detectedTimes: events.map(event => event.mediaMs) }
  }
  const controlled = await observe({ playerCalibration })
  assert.equal(controlled.event?.playerId, 'a1', 'The fixture must give positive calibrated identity evidence')
  const footageOnly = await observe({})
  console.log(JSON.stringify({
    fixture: 'SYNTHETIC', sha256: digest, gameId: game.gameId, statsSourceId: game.statsSourceId,
    expectedPlayerId: 'a1', calibrated: controlled, footageOnly,
    verdict: footageOnly.event?.playerId === 'a1' ? 'PASS' : 'FAIL',
  }))
  if (footageOnly.event?.playerId !== 'a1') process.exitCode = 1
} finally {
  await rm(directory, { recursive: true, force: true })
}
