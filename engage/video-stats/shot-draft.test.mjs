import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { validateEvent, validateGame } from './contracts.mjs'
import { game, scope } from './fixture.mjs'
import { detectDraftShots } from './shot-draft.mjs'
import { renderSyntheticJerseyVideo, renderSyntheticShotVideo, syntheticShotInput,
  syntheticShotVideoOptions } from './shot-preview-fixture.mjs'
import { detectDraftShotsFromVideo } from './shot-video.mjs'
import { createReleaseTracker } from './shooter-track.mjs'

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
  const duplicateAnchors = [anchors[0], { ...anchors[1], anchorId: anchors[0].anchorId }]
  assert.throws(() => detectDraftShots({ game, runId, anchors: duplicateAnchors, ...syntheticShotInput(game) }),
    { code: 'INVALID_CONTRACT' })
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
  assert.deepEqual(event.flags, ['shot_zone_midrange', 'projected_release', 'uncertain_outcome', 'unresolved_shooter'])
})

test('attributes a shooter only with positive release evidence for a unique jersey on that side', () => {
  const { frames, court } = syntheticShotInput(game)
  const release = frames.find(({ mediaMs }) => mediaMs === 3000).release
  const home = { ...game.rosters.home, players: [
    game.rosters.home.players[0], { ...game.rosters.home.players[1], jerseyNumber: '7' },
  ] }
  const [first, second] = home.players
  const getShot = (players, patch = {}) => detectDraftShots({
    game: { ...game, rosters: { ...game.rosters, home: { ...home, players } } }, runId, court,
    frames: frames.map(frame => frame.mediaMs === 3000 ? { ...frame, release: { ...release, ...patch } } : frame),
  })[0]
  const duplicate = getShot(home.players)
  assert.equal(duplicate.playerId, null)
  assert.equal(duplicate.confidence.player, 0)
  assert.ok(duplicate.flags.includes('ambiguous_jersey'))

  const unique = getShot([first], { jerseyNumber: ' 7 ' })
  assert.equal(unique.playerId, first.playerId)
  assert.equal(unique.confidence.player, release.confidence)

  for (const patch of [{ confidence: 0 }, { jerseyNumber: '00' }, { jerseyNumber: null, playerId: first.playerId },
    { side: null }]) {
    const unresolved = getShot([first], patch)
    assert.equal(unresolved.playerId, null)
    assert.equal(unresolved.confidence.player, 0)
    assert.ok(unresolved.flags.includes('unresolved_shooter'))
  }

  const zeroes = [{ ...first, jerseyNumber: '0' }, { ...second, jerseyNumber: '00' }]
  assert.equal(getShot(zeroes, { jerseyNumber: '00' }).playerId, second.playerId)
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
    const events = await detectDraftShotsFromVideo({ game, runId, path, ...syntheticShotVideoOptions() })
    assert.deepEqual(summary(events), results)
    assert.deepEqual(events.map(({ playerId }) => playerId), [null, 'a1', 'a1', null])
    assert.ok(events[0].flags.includes('ambiguous_jersey'))
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})

test('carries a unique jersey by track through brief occlusion and reacquires after expiry', () => {
  const observe = createReleaseTracker(({ mediaMs }) => {
    const release = { trackId: 'away-track', side: 'away', floorX: 0, floorY: 0 }
    if (mediaMs === 100 || mediaMs === 3500) {
      return { players: [{ ...release, jerseyNumber: '00', confidence: 0.9 }] }
    }
    if (mediaMs === 3700) {
      return { players: [{ ...release, jerseyNumber: '00', confidence: 0.9 },
        { ...release, jerseyNumber: '8', confidence: 0.8 }], release }
    }
    return { release }
  })
  assert.equal(observe({ mediaMs: 100, ball: null }), undefined)
  assert.equal(observe({ mediaMs: 300, ball: {} }).jerseyNumber, '00')
  assert.equal(observe({ mediaMs: 2500, ball: {} }).jerseyNumber, undefined)
  assert.equal(observe({ mediaMs: 3500, ball: null }), undefined)
  assert.equal(observe({ mediaMs: 3600, ball: {} }).jerseyNumber, '00')
  assert.equal(observe({ mediaMs: 3700, ball: {} }).jerseyNumber, undefined)
  assert.equal(observe({ mediaMs: 3800, ball: {} }).jerseyNumber, undefined)
})

test('does not interpolate a game clock increase across a short shot anchor bracket', () => {
  const anchors = [2900, 3100].map(mediaMs => ({
    ...scope, anchorId: 'anchor-' + mediaMs, sourceId: game.statsSourceId, mediaMs, period: 1,
    clockRemainingMs: 450000 + (mediaMs - 2900) / 4, homeScore: 0, awayScore: 0,
    provenance: 'ocr', confidence: 0.9,
  }))
  const [event] = detectDraftShots({ game, runId, anchors, ...syntheticShotInput(game) })
  assert.equal(event.clockRemainingMs, null)
  assert.deepEqual(event.anchorRefs, [])
})


test('reads a visible jersey with possession evidence and abstains on proximity alone or a competing roster number', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'engage-player-pixels-test-'))
  try {
    const source = join(folder, 'court.mp4')
    const path = join(folder, 'calibrated-jersey.mp4')
    const proximityOnly = join(folder, 'proximity-only.mp4')
    const briefOcclusion = join(folder, 'brief-occlusion.mp4')
    const longOcclusion = join(folder, 'long-occlusion.mp4')
    await renderSyntheticShotVideo(game, source)
    const playerCalibration = await renderSyntheticJerseyVideo(source, path)
    await renderSyntheticJerseyVideo(source, proximityOnly, { possession: false })
    await renderSyntheticJerseyVideo(source, briefOcclusion, { hideBallBetween: [4.79, 4.81] })
    await renderSyntheticJerseyVideo(source, longOcclusion, { hideBallBetween: [4.69, 4.91] })
    const { width, height, fps, court } = syntheticShotVideoOptions()
    const input = { game, runId, width, height, fps, court, playerCalibration }
    const identifiable = await detectDraftShotsFromVideo({ ...input, path })
    assert.deepEqual(identifiable.map(event => [event.mediaMs, event.playerId, event.confidence.player]), [
      [3000, null, 0], [5000, 'a1', 0.65], [7000, null, 0], [9000, null, 0],
    ])
    const footageOnly = await detectDraftShotsFromVideo({ game, runId, width, height, fps, court, path })
    assert.deepEqual(footageOnly.map(event => [event.mediaMs, event.playerId, event.confidence.player]), [
      [3000, null, 0], [5000, null, 0], [7000, null, 0], [9000, null, 0],
    ])
    assert.ok(footageOnly.find(event => event.mediaMs === 5000).flags.includes('unresolved_shooter'))
    const noJerseysVisible = await detectDraftShotsFromVideo({ ...input, path: source })
    assert.ok(noJerseysVisible.every(event => event.playerId === null && event.confidence.player === 0))
    const noPossession = await detectDraftShotsFromVideo({ ...input, path: proximityOnly })
    assert.equal(noPossession.find(event => event.mediaMs === 5000).playerId, null)
    const brieflyHidden = await detectDraftShotsFromVideo({ ...input, path: briefOcclusion })
    const recovered = brieflyHidden.find(event => event.mediaMs === 5000)
    assert.equal(recovered.playerId, 'a1')
    assert.equal(recovered.confidence.player, 0.65)
    const longHidden = await detectDraftShotsFromVideo({ ...input, path: longOcclusion })
    const unresolved = longHidden.find(event => event.mediaMs === 5000)
    assert.equal(unresolved.playerId, null)
    assert.equal(unresolved.confidence.player, 0)
    const away = { ...game.rosters.away, players: [...game.rosters.away.players,
      { playerId: 'another-away-00', name: 'Second jersey 00', jerseyNumber: '00' }] }
    const ambiguousGame = { ...game, rosters: { ...game.rosters, away } }
    const ambiguous = await detectDraftShotsFromVideo({ ...input, game: ambiguousGame, path })
    const duplicate = ambiguous.find(event => event.mediaMs === 5000)
    assert.equal(duplicate.playerId, null)
    assert.equal(duplicate.confidence.player, 0)
    assert.ok(duplicate.flags.includes('ambiguous_jersey'))
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})


test('rejects a watch source backed by the stats media before either shot entry point runs', async () => {
  const source = validateGame(game)
  const overlapping = { ...game, sources: game.sources.map(item => item.purpose === 'watch'
    ? { ...item, provider: source.provider, locatorRef: source.locatorRef }
    : item) }
  assert.throws(() => detectDraftShots({ game: overlapping, runId, ...syntheticShotInput(game) }),
    { code: 'WATCH_STATS_SOURCE_COLLISION' })
  await assert.rejects(detectDraftShotsFromVideo({
    game: overlapping, runId, path: '/unopened.mp4', ...syntheticShotVideoOptions(),
  }), { code: 'WATCH_STATS_SOURCE_COLLISION' })
})
