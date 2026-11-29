import { execFile, spawn } from 'node:child_process'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { promisify } from 'node:util'
import { validateGame } from './contracts.mjs'
import { trackBallFrames } from './shot-video.mjs'

const width = 640
const height = 360
const fps = 10
const hoop = { x: 320, y: 190, width: 28 }
const arcs = [
  [220, 283, 321, 324],
  [520, 370, 349, 351],
  [305, 317, 320, 322],
  [426, 352, 319, 318],
]
const arcY = [278, 228, 184, 152, 169, 193, 214, 234]
const court = {
  hoop, floorProjection: [1, 0, -320, 0, 1, -270, 0, 0, 1], releaseOffsetY: 36,
  cornerDepth: 42, cornerThree: 170, arcThree: 177, atRim: 64, halfWidth: 280,
}

function timings(game) {
  const { startMs, endMs } = validateGame(game).segment
  return arcs.map((_, index) => startMs + Math.floor((endMs - startMs) * (index + 1) / 5))
}

function blank() {
  const pixels = Buffer.alloc(width * height * 3)
  for (let y = 80; y < height; y++) {
    pixels.fill(y >= 270 ? 75 : 29, y * width * 3, (y + 1) * width * 3)
  }
  for (let x = hoop.x - hoop.width / 2; x <= hoop.x + hoop.width / 2; x++) {
    const offset = 3 * (hoop.y * width + x)
    pixels[offset] = 230
    pixels[offset + 1] = 230
    pixels[offset + 2] = 230
  }
  return pixels
}

function * renderFrames(game, firstMs, finalMs) {
  const starts = timings(game)
  const frameDuration = 1000 / fps
  const background = blank()
  for (let mediaMs = firstMs; mediaMs < finalMs; mediaMs += frameDuration) {
    const index = starts.findIndex(start => mediaMs >= start && mediaMs < start + arcY.length * frameDuration)
    if (index === -1) {
      yield { mediaMs, pixels: background }
      continue
    }
    const pixels = Buffer.from(background)
    const step = Math.floor((mediaMs - starts[index]) / frameDuration)
    const ticks = [0, 3, 5, 7]
    const end = ticks.findIndex(tick => tick >= step)
    const prior = Math.max(0, end - 1)
    const factor = end === prior ? 0 : (step - ticks[prior]) / (ticks[end] - ticks[prior])
    const x = Math.round(arcs[index][prior] + (arcs[index][end] - arcs[index][prior]) * factor)
    const y = arcY[step]
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        if (dx * dx + dy * dy > 25) continue
        const offset = 3 * ((y + dy) * width + x + dx)
        pixels[offset] = 237
        pixels[offset + 1] = 129
        pixels[offset + 2] = 31
      }
    }
    yield { mediaMs, pixels }
  }
}

/** Known synthetic release context and jersey observations for the rendered fixture. */
export function syntheticShotVideoOptions() {
  const near = (x, reference) => Math.abs(x - reference) < 10
  return {
    width, height, fps, court,
    resolveRelease({ ball }) {
      if (!near(ball.y, arcY[0])) return undefined
      const index = arcs.findIndex(arc => near(ball.x, arc[0]))
      if (index === -1) return undefined
      const side = index === 0 || index === 3 ? 'home' : 'away'
      return { floorX: ball.x, floorY: ball.y + court.releaseOffsetY, side,
        jerseyNumber: ['07', '00', '00', null][index],
        freeThrow: index === 2, confidence: 0.9 }
    },
  }
}

export function syntheticShotInput(game) {
  const { startMs, endMs } = validateGame(game).segment
  const options = syntheticShotVideoOptions()
  const frames = trackBallFrames({ ...options, frames: renderFrames(game, startMs, endMs) })
  return { frames, court }
}

/** Render a post-game clip with scoreboard space reserved in the top-left. */
export async function renderSyntheticShotVideo(game, outputPath, ffmpeg = 'ffmpeg') {
  const { endMs } = validateGame(game).segment
  const encoder = spawn(ffmpeg, ['-nostdin', '-v', 'error', '-y', '-f', 'rawvideo', '-pixel_format',
    'rgb24', '-video_size', width + 'x' + height, '-framerate', String(fps), '-i', 'pipe:0',
    '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', outputPath], { stdio: ['pipe', 'ignore', 'pipe'] })
  let stderr = ''
  encoder.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-4000) })
  const finished = new Promise(resolve => {
    encoder.once('error', error => resolve({ error }))
    encoder.once('close', code => resolve({ code }))
  })
  const frames = Readable.from((function * () {
    for (const { pixels } of renderFrames(game, 0, endMs + 1000)) yield pixels
  })())
  const [result, written] = await Promise.allSettled([finished, pipeline(frames, encoder.stdin)])
  if (result.value?.error) throw result.value.error
  if (result.value?.code !== 0) throw new Error('SHOT_VIDEO_RENDER_FAILED: ' + stderr.trim())
  if (written.status === 'rejected') throw written.reason
}

/** Render an optical test with one readable uniform and optionally preceding possession. */
export async function renderSyntheticJerseyVideo(sourcePath, outputPath, { possession = true, hideBallBetween = null } = {}) {
  const jerseyRows = ['110110', '110110', '110110', '110110', '110110']
  // Render one noisy sample so the detector has to distinguish it from the competing template.
  const observedRows = ['100110', ...jerseyRows.slice(1)]
  const visible = ':enable=between(t\\,4\\,6)'
  const filters = ['drawbox=x=504:y=288:w=32:h=40:color=0x2444dd:t=fill' + visible]
  for (const [row, mask] of observedRows.entries()) {
    for (const [column, bit] of [...mask].entries()) {
      if (bit === '0') continue
      filters.push('drawbox=x=' + (508 + column * 4) + ':y=' + (293 + row * 5) +
        ':w=4:h=5:color=white:t=fill' + visible)
    }
  }
  if (possession) {
    const visibleBall = 'between(t\\,4.6\\,4.9)'
    const enable = hideBallBetween
      ? visibleBall + '*not(between(t\\,' + hideBallBetween.join('\\,') + '))' : visibleBall
    filters.push('drawbox=x=516:y=274:w=9:h=9:color=0xed811f:t=fill:enable=' + enable)
  }
  await promisify(execFile)('ffmpeg', ['-v', 'error', '-i', sourcePath, '-vf', filters.join(','),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', outputPath])
  return {
    courtTop: 245, colors: { home: [40, 220, 80], away: [36, 68, 221] }, colorTolerance: 40,
    minWidth: 26, maxWidth: 36, minHeight: 33, maxHeight: 44,
    jerseyMasks: { [jerseyRows.join('')]: '00', ['010010'.repeat(5)]: '11' }, jerseyMaskTolerance: 1,
  }
}
