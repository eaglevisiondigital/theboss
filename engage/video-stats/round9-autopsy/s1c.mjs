import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { game as baseGame } from '../fixture.mjs'
import { createCalibratedPlayerObserver } from '../calibrated-players.mjs'
import { detectDraftShotsFromVideo } from '../shot-video.mjs'
import { renderSyntheticShotVideo, syntheticShotVideoOptions } from '../shot-preview-fixture.mjs'

const output = resolve(process.argv[2])
await mkdir(output, { recursive: true })
const game = structuredClone(baseGame)
game.rosters.away.players = [
  { playerId: 'a1', name: 'SYNTHETIC shooter', jerseyNumber: '12' },
  { playerId: 'a2', name: 'SYNTHETIC other player', jerseyNumber: '23' },
]
const { width, height, fps, court } = syntheticShotVideoOptions()
const frameBytes = width * height * 3
const background = resolve(output, 'background.mp4')
await renderSyntheticShotVideo(game, background)
const original = execFileSync('ffmpeg', ['-v', 'error', '-i', background,
  '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { maxBuffer: 128 * 1024 ** 2 })

// Conventional 3x5 numeral glyphs. The image and ground truth come from the
// renderer. Neither the path nor the release label is sent to the detector.
const digits = {
  1: ['010', '110', '010', '010', '111'],
  2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'],
}
const numberRows = ([first, second]) => digits[first].map((row, index) => row + digits[second][index])
const calibration = {
  courtTop: 245, colors: { home: [40, 220, 80], away: [36, 68, 221] }, colorTolerance: 40,
  minWidth: 26, maxWidth: 36, minHeight: 33, maxHeight: 44,
  jerseyMasks: Object.fromEntries(['12', '23'].map(number => [numberRows(number).join(''), number])),
}
const otherPath = [439, 455, 471, 487, 503, 519, 535, 551, 567, 583, 599]
function rectangle(pixels, x, y, w, h, rgb) {
  for (let row = y; row < y + h; row++) for (let col = x; col < x + w; col++) {
    pixels.set(rgb, 3 * (row * width + col))
  }
}
function player(pixels, center, top, number) {
  const left = center - 16
  rectangle(pixels, left, top, 32, 40, calibration.colors.away)
  for (const [row, mask] of numberRows(number).entries()) {
    for (const [column, bit] of [...mask].entries()) {
      if (bit === '1') rectangle(pixels, left + 5 + column * 4, top + 5 + row * 5, 3, 5, [250, 250, 250])
    }
  }
}
async function render(name, move) {
  const pixels = Buffer.from(original)
  const labels = []
  for (let tick = 36; tick <= 57; tick++) {
    const mediaMs = tick * 100
    const frame = pixels.subarray(tick * frameBytes, (tick + 1) * frameBytes)
    const otherX = move ? otherPath[Math.max(0, Math.min(tick - 38, otherPath.length - 1))] : 439
    player(frame, 520, 288, '12')
    player(frame, otherX, 282, '23')
    if (tick >= 46 && tick < 50) rectangle(frame, 516, 274, 9, 9, [237, 129, 31])
    labels.push({ mediaMs, a1: { x: 520, y: 288, jersey: '12' },
      a2: { x: otherX, y: 282, jersey: '23' }, overlap: Math.abs(520 - otherX) < 32,
      release: tick === 50 ? 'a1' : null })
  }
  const path = resolve(output, name + '.mp4')
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'rgb24',
    '-video_size', width + 'x' + height, '-framerate', String(fps), '-i', 'pipe:0',
    '-an', '-c:v', 'libx264rgb', '-crf', '0', path], { input: pixels })
  await writeFile(resolve(output, name + '.labels.json'), JSON.stringify(labels, null, 2) + '\n')
  return path
}
async function observe(path, roster, optical) {
  const input = structuredClone(game)
  input.rosters.away.players = roster
  const sha256 = createHash('sha256').update(await readFile(path)).digest('hex')
  input.sources.find(source => source.sourceId === input.statsSourceId).digest = sha256
  const trace = []
  const observer = optical && createCalibratedPlayerObserver(calibration, height)
  const observePlayers = observer ? frame => {
    const observation = observer(frame)
    if (frame.mediaMs >= 3700 && frame.mediaMs <= 5100) {
      trace.push({
        mediaMs: frame.mediaMs,
        players: observation.players.map(({ x, trackId, jerseyNumber, confidence }) =>
          [Math.round(x), trackId, jerseyNumber, confidence]),
        releaseTrack: observation.release?.trackId ?? null,
      })
    }
    return observation
  } : undefined
  const events = await detectDraftShotsFromVideo({ game: input, runId: 'r9-s1c', path, court,
    width, height, fps, observePlayers })
  const target = events.find(event => event.mediaMs === 5000)
  return { sha256, target: target && { mediaMs: target.mediaMs, teamSide: target.teamSide,
    playerId: target.playerId, playerConfidence: target.confidence.player, flags: target.flags }, trace }
}
const overlap = await render('overlap', true)
const separated = await render('separated', false)
const roster = game.rosters.away.players
const baseline = await observe(overlap, roster, false)
const calibrated = await observe(overlap, roster, true)
const control = await observe(separated, roster, true)
const ambiguous = await observe(overlap, [...roster, { playerId: 'a3', name: 'SYNTHETIC duplicate', jerseyNumber: '12' }], true)
console.log('SYNTHETIC controls and ground truth: distinct tracks a1=12, a2=23; shooter a1 at 5000 ms')
for (const [name, result] of Object.entries({ baseline, calibrated, control, ambiguous })) {
  console.log(name, JSON.stringify(result))
}
assert.equal(control.target?.playerId, 'a1', 'Visible separated control must attribute the shooter')
assert.equal(ambiguous.target?.playerId, null, 'Duplicate roster number must abstain')
const trackedNumbers = (result, mediaMs) => Object.fromEntries(
  result.trace.find(frame => frame.mediaMs === mediaMs).players
    .filter(([, , jersey, confidence]) => jersey && confidence > 0)
    .map(([, id, jersey]) => [jersey, id]),
)
const continuity = result => {
  const before = trackedNumbers(result, 4100)
  const after = trackedNumbers(result, 4700)
  return Object.fromEntries(['12', '23'].map(number =>
    [number, Boolean(before[number]) && before[number] === after[number]]))
}
assert.deepEqual(continuity(control), { 12: true, 23: true })
const continuous = continuity(calibrated)
const reacquired = calibrated.target?.playerId === 'a1'
console.log('SYNTHETIC acceptance', JSON.stringify({ overlapContinuity: continuous,
  overlapReleaseAttribution: reacquired, footageOnlyReleaseAttribution: baseline.target?.playerId === 'a1',
  ambiguityAbstention: ambiguous.target?.playerId === null }))
if (Object.values(continuous).some(kept => !kept) || !reacquired) process.exitCode = 1
