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

const directory = await mkdtemp(join(tmpdir(), 'boss-r7-opaque-jersey-'))
try {
  const game = structuredClone(baseGame)
  const courtClip = join(directory, 'court.mp4')
  const jerseyClip = join(directory, 'jersey.mp4')
  const noPreludeClip = join(directory, 'jersey-without-possession-prelude.mp4')
  await renderSyntheticShotVideo(game, courtClip)
  const playerCalibration = await renderSyntheticJerseyVideo(courtClip, jerseyClip)
  const digest = createHash('sha256').update(await readFile(jerseyClip)).digest('hex')
  game.sources.find(source => source.sourceId === game.statsSourceId).digest = digest
  const { width, height, fps, court } = syntheticShotVideoOptions()
  const input = { game, runId: 'round7-opaque-jersey', path: jerseyClip, width, height, fps, court }

  // The control supplies the explicit mapping from the rendered bars to jersey 00.
  const calibrated = await detectDraftShotsFromVideo({ ...input, playerCalibration })
  const controlledEvent = calibrated.find(event => Math.abs(event.mediaMs - 5000) <= 200)
  assert.equal(controlledEvent?.playerId, 'a1')
  assert.ok(controlledEvent.confidence.player > 0)

  // Without the mapping, the marks cannot identify a roster player.
  const footageOnly = await detectDraftShotsFromVideo(input)
  assert.ok(footageOnly.length > 0, 'The abstention check must inspect at least one emitted attempt')
  for (const event of footageOnly) {
    assert.equal(event.playerId, null, `Footage-only attempt at ${event.mediaMs} ms`)
    assert.equal(event.confidence.player, 0)
  }
  // Keep the same unreadable mark while removing the S1b possession prelude.
  await renderSyntheticJerseyVideo(courtClip, noPreludeClip, { possession: false })
  const noPreludeDigest = createHash('sha256').update(await readFile(noPreludeClip)).digest('hex')
  const noPreludeGame = structuredClone(game)
  noPreludeGame.sources.find(source => source.sourceId === game.statsSourceId).digest = noPreludeDigest
  const noPreludeEvents = await detectDraftShotsFromVideo({ ...input, game: noPreludeGame, path: noPreludeClip })
  const noPreludeEvent = noPreludeEvents.find(event => Math.abs(event.mediaMs - 5000) <= 200)
  assert.ok(noPreludeEvent, 'The identity control must inspect the 5000 ms attempt')
  assert.equal(noPreludeEvent.playerId, null)
  assert.equal(noPreludeEvent.confidence.player, 0)

  console.log(JSON.stringify({
    fixture: 'SYNTHETIC',
    sha256: digest,
    calibrated: {
      mediaMs: controlledEvent.mediaMs,
      playerId: controlledEvent.playerId,
      playerConfidence: controlledEvent.confidence.player,
    },
    footageOnly: footageOnly.map(event => ({
      mediaMs: event.mediaMs,
      playerId: event.playerId,
      playerConfidence: event.confidence.player,
    })),
    noPreludeControl: {
      sha256: noPreludeDigest,
      mediaMs: noPreludeEvent.mediaMs,
      playerId: noPreludeEvent.playerId,
      playerConfidence: noPreludeEvent.confidence.player,
    },
    verdict: 'PASS',
  }))
} finally {
  await rm(directory, { recursive: true, force: true })
}
