import { requireSeparateWatchSource } from './stats-source.mjs'
import { spawn } from 'node:child_process'
import { requireCondition, validateGame } from './contracts.mjs'
import { detectDraftShots } from './shot-draft.mjs'
import { createReleaseTracker } from './shooter-track.mjs'
import { createCalibratedPlayerObserver } from './calibrated-players.mjs'
import { createMotionShutter } from './motion-shutter.mjs'

const orange = (r, g, b) => r >= 130 && g >= 45 && r - g >= 35 && g - b >= 20 && r - b >= 85

/** Locate compact orange blobs in a decoded RGB frame and prefer temporal continuity. */
export function locateBall(pixels, width, height, previous = null, isBallColor = orange) {
  requireCondition(Number.isSafeInteger(width) && width > 0 && Number.isSafeInteger(height) &&
    height > 0 && pixels?.length === width * height * 3, 'INVALID_SHOT_PIXELS')
  const mask = new Uint8Array(width * height)
  for (let index = 0; index < mask.length; index++) {
    const offset = index * 3
    mask[index] = Number(isBallColor(pixels[offset], pixels[offset + 1], pixels[offset + 2]))
  }

  const candidates = []
  for (let index = 0; index < mask.length; index++) {
    if (!mask[index]) continue
    const queue = [index]
    mask[index] = 0
    let sumX = 0
    let sumY = 0
    let minX = width
    let maxX = 0
    let minY = height
    let maxY = 0
    for (let next = 0; next < queue.length; next++) {
      const pixel = queue[next]
      const x = pixel % width
      const y = Math.floor(pixel / width)
      sumX += x
      sumY += y
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
      for (const neighbor of [x > 0 ? pixel - 1 : -1, x < width - 1 ? pixel + 1 : -1,
        pixel - width, pixel + width]) {
        if (!mask[neighbor]) continue
        mask[neighbor] = 0
        queue.push(neighbor)
      }
    }
    const blobWidth = maxX - minX + 1
    const blobHeight = maxY - minY + 1
    const aspect = Math.min(blobWidth, blobHeight) / Math.max(blobWidth, blobHeight)
    const fill = queue.length / (blobWidth * blobHeight)
    if (queue.length < 5 || blobWidth > width / 10 || blobHeight > height / 8 ||
      aspect < 0.6 || fill < 0.45) continue
    const x = sumX / queue.length
    const y = sumY / queue.length
    const distance = previous ? Math.hypot(previous.x - x, previous.y - y) : 0
    if (distance > Math.hypot(width, height) / 4) continue
    const confidence = Math.min(0.9, aspect * 0.55 + fill * 0.3)
    candidates.push({ ball: { x, y, confidence }, rank: confidence - distance / Math.hypot(width, height) })
  }
  candidates.sort((left, right) => right.rank - left.rank)
  return candidates[0]?.ball ?? null
}

export function trackBallFrames({ frames, width, height, resolveRelease, observePlayers, isBallColor }) {
  let previous = null
  const observe = observePlayers && createReleaseTracker(observePlayers)
  return Array.from(frames, ({ mediaMs, pixels }) => {
    const ball = locateBall(pixels, width, height, previous, isBallColor)
    previous = ball
    const release = observe ? observe({ mediaMs, ball, pixels, width, height }) :
      ball ? resolveRelease?.({ mediaMs, ball }) : undefined
    return { mediaMs, ball, release }
  })
}

/** Decode a local post-game clip with FFmpeg and analyze the qualified source segment.
 * The caller supplies the resolved stats media path and may supply trusted release observations.
 */
export async function detectDraftShotsFromVideo({ game, runId, path, court, anchors = [],
  width = 320, height = 180, fps = 12, resolveRelease, observePlayers, playerCalibration,
  isBallColor, motionRegion, onMotionObservation, ffmpeg = 'ffmpeg' }) {
  const source = validateGame(game)
  requireSeparateWatchSource(game, source)
  const { segment } = source
  requireCondition(typeof path === 'string' && path.length > 0 && Number.isSafeInteger(width) &&
    width >= 32 && width <= 1920 && Number.isSafeInteger(height) && height >= 32 && height <= 1080 &&
    Number.isInteger(fps) && fps >= 5 && fps <= 60, 'INVALID_SHOT_DECODER')
  const observer = observePlayers ?? (playerCalibration && createCalibratedPlayerObserver(playerCalibration, height))
  const observe = observer && createReleaseTracker(observer)
  const observeMotion = motionRegion && createMotionShutter({ width, height, region: motionRegion })
  const decoder = spawn(ffmpeg, ['-nostdin', '-v', 'error', '-ss', String(segment.startMs / 1000),
    '-protocol_whitelist', 'file', '-i', path, '-t', String((segment.endMs - segment.startMs) / 1000), '-an',
    '-vf', 'fps=' + fps + ':start_time=0,scale=' + width + ':' + height,
    '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'], { stdio: ['ignore', 'pipe', 'pipe'] })
  let stderr = ''
  decoder.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-4000) })
  const finished = new Promise(resolve => {
    decoder.once('error', error => resolve({ error }))
    decoder.once('close', code => resolve({ code }))
  })

  const frameBytes = width * height * 3
  const observations = []
  let pending = Buffer.alloc(0)
  let previous = null
  let frameIndex = 0
  try {
    for await (const chunk of decoder.stdout) {
      pending = Buffer.concat([pending, chunk])
      while (pending.length >= frameBytes) {
        const mediaMs = segment.startMs + Math.round(frameIndex * 1000 / fps)
        frameIndex++
        if (mediaMs <= segment.endMs) {
          const pixels = pending.subarray(0, frameBytes)
          const movingBall = observeMotion?.(pixels, previous)
          const colorBall = locateBall(pixels, width, height, previous, isBallColor)
          const ball = colorBall ?? movingBall ?? null
          if (!colorBall && movingBall) onMotionObservation?.({ mediaMs, ball: movingBall })
          const release = observe ? observe({ mediaMs, ball, pixels, width, height }) :
            ball ? resolveRelease?.({ mediaMs, ball }) : undefined
          observations.push({ mediaMs, ball, release })
          previous = ball
        }
        pending = pending.subarray(frameBytes)
      }
    }
  } catch (error) {
    decoder.kill()
    await finished
    throw error
  }
  const { code, error } = await finished
  if (error) throw error
  if (code !== 0 || observations.length === 0 || pending.length !== 0) {
    throw new Error('SHOT_VIDEO_DECODE_FAILED' + (stderr ? ': ' + stderr.trim() : ''))
  }
  return detectDraftShots({ game, runId, frames: observations, court, anchors })
}
