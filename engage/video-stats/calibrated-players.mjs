import { requireCondition } from './contracts.mjs'

const sides = ['home', 'away']
const trackGapMs = 400
const confirmedOcclusionGapMs = 600
const possessionGapMs = 220
const minPossessionMs = 150
const digitColumns = 6
const digitRows = 5

function jerseyMask(pixels, width, box, ink) {
  let mask = ''
  for (let row = 0; row < digitRows; row++) {
    for (let col = 0; col < digitColumns; col++) {
      const x = Math.floor(box.left + (col + 1.5) * (box.right - box.left + 1) / (digitColumns + 2))
      const y = Math.floor(box.top + (row + 1.5) * (box.bottom - box.top + 1) / (digitRows + 3))
      const offset = 3 * (y * width + x)
      const rgb = pixels.subarray(offset, offset + 3)
      const isInk = ink === 'dark' ? Math.max(...rgb) <= 75 : Math.min(...rgb) >= 180
      mask += isInk ? '1' : '0'
    }
  }
  return mask
}

function readJersey(mask, templates, tolerance) {
  // A blank or fully filled sample carries no readable digits.
  if (!mask.includes('1') || !mask.includes('0')) return null
  // The best template must be separated from any competing number.
  const distances = new Map()
  for (const [template, candidate] of templates) {
    let distance = 0
    for (let bit = 0; bit < mask.length; bit++) distance += Number(mask[bit] !== template[bit])
    distances.set(candidate, Math.min(distance, distances.get(candidate) ?? Infinity))
  }
  let best = Infinity
  let runnerUp = Infinity
  let number = null
  for (const [candidate, distance] of distances) {
    if (distance < best) {
      runnerUp = best
      best = distance
      number = candidate
    } else if (distance < runnerUp) {
      runnerUp = distance
    }
  }
  return best <= tolerance && runnerUp > best + tolerance ? number : null
}

function getSightings(pixels, width, height, calibration, templates) {
  const mask = new Uint8Array(width * height)
  for (let y = calibration.courtTop; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x
      const offset = index * 3
      for (const [sideIndex, side] of sides.entries()) {
        const target = calibration.colors[side]
        if (target.every((channel, channelIndex) =>
          Math.abs(channel - pixels[offset + channelIndex]) <= calibration.colorTolerance)) {
          mask[index] = mask[index] === 0 ? sideIndex + 1 : 3
        }
      }
    }
  }
  const players = []
  for (let index = 0; index < mask.length; index++) {
    const color = mask[index]
    if (color === 0 || color > sides.length) continue
    mask[index] = 0
    const queue = [index]
    const box = { left: width, right: 0, top: height, bottom: 0 }
    for (let next = 0; next < queue.length; next++) {
      const pixel = queue[next]
      const x = pixel % width
      const y = Math.floor(pixel / width)
      box.left = Math.min(x, box.left)
      box.right = Math.max(x, box.right)
      box.top = Math.min(y, box.top)
      box.bottom = Math.max(y, box.bottom)
      for (const neighbor of [x > 0 ? pixel - 1 : -1, x < width - 1 ? pixel + 1 : -1,
        pixel - width, pixel + width]) {
        if (mask[neighbor] !== color) continue
        mask[neighbor] = 0
        queue.push(neighbor)
      }
    }
    const boxWidth = box.right - box.left + 1
    const boxHeight = box.bottom - box.top + 1
    if (boxWidth < digitColumns + 2 || boxHeight < digitRows + 3 ||
      boxWidth < calibration.minWidth || boxWidth > calibration.maxWidth ||
      boxHeight < calibration.minHeight || boxHeight > calibration.maxHeight ||
      queue.length < boxWidth * boxHeight / 2 ||
      box.left === 0 || box.right === width - 1 || box.top === calibration.courtTop || box.bottom === height - 1) continue
    const side = sides[color - 1]
    const numberMask = jerseyMask(pixels, width, box, calibration.jerseyInk?.[side])
    players.push({
      side, jerseyNumber: readJersey(numberMask, templates, calibration.jerseyMaskTolerance ?? 0),
      x: (box.left + box.right) / 2, y: box.top, width: boxWidth, bottom: box.bottom,
    })
  }
  return players
}

function validateCalibration(calibration, height) {
  const { courtTop, colors, colorTolerance, jerseyMasks, minWidth, minHeight, maxWidth, maxHeight,
    jerseyInk = {}, jerseyMaskTolerance = 0 } = calibration
  requireCondition(Number.isSafeInteger(courtTop) && courtTop >= 0 && courtTop < height &&
    Number.isFinite(colorTolerance) && colorTolerance >= 0 && colorTolerance < 60 &&
    sides.every(side => Array.isArray(colors?.[side]) && colors[side].length === 3 &&
      colors[side].every(channel => Number.isInteger(channel) && channel >= 0 && channel <= 255)) &&
    [minWidth, minHeight, maxWidth, maxHeight].every(value => Number.isSafeInteger(value) && value > 0) &&
    minWidth <= maxWidth && minHeight <= maxHeight && jerseyInk &&
    Object.entries(jerseyInk).every(([side, ink]) => sides.includes(side) && ['light', 'dark'].includes(ink)) &&
    Number.isInteger(jerseyMaskTolerance) && jerseyMaskTolerance >= 0 && jerseyMaskTolerance <= 2 &&
    (jerseyMaskTolerance === 0 || new Set(Object.values(jerseyMasks ?? {})).size >= 2) && jerseyMasks &&
    Object.entries(jerseyMasks).every(([mask, number]) => /^[01]{30}$/.test(mask) &&
      mask.includes('1') && mask.includes('0') && typeof number === 'string' && /^\d{1,2}$/.test(number)),
  'INVALID_PLAYER_CALIBRATION')
}

function linksToTrack(player, track, mediaMs, previousFrameMs) {
  if (track.side !== player.side) return false
  const elapsedMs = mediaMs - track.mediaMs
  if (track.mediaMs === previousFrameMs) {
    return elapsedMs <= trackGapMs &&
      Math.hypot(track.x - player.x, track.y - player.y) <= player.width
  }

  // After missed sightings, use both the visible number and the motion before
  // the gap. A plausible position alone cannot distinguish crossing players.
  return track.agreeing >= 2 && player.jerseyNumber === track.read &&
    Math.hypot(track.x + track.velocityX * elapsedMs - player.x,
      track.y + track.velocityY * elapsedMs - player.y) <= player.width
}

// Opt-in fixed-view color segmentation with calibrated jersey templates.
export function createCalibratedPlayerObserver(calibration, height) {
  validateCalibration(calibration, height)
  const templates = Object.entries(calibration.jerseyMasks)
  let nextTrackId = 0
  let tracks = []
  let previousFrameMs = null
  let possession = null
  return ({ mediaMs, ball, pixels, width }) => {
    const sightings = getSightings(pixels, width, height, calibration, templates)
    const recent = tracks.filter(track => mediaMs - track.mediaMs <=
      (track.agreeing >= 2 ? confirmedOcclusionGapMs : trackGapMs))
    const links = sightings.map(player => recent.filter(track =>
      linksToTrack(player, track, mediaMs, previousFrameMs)))
    const retired = new Set(links.flat())
    const players = sightings.map((player, index) => {
      const [candidate] = links[index]
      const prior = links[index].length === 1 && links.filter(link => link.includes(candidate)).length === 1
        ? candidate : null
      const contradiction = Boolean(prior?.read && player.jerseyNumber && prior.read !== player.jerseyNumber)
      const read = player.jerseyNumber ?? prior?.read
      const agreeing = player.jerseyNumber ? (prior?.read === read ? prior.agreeing + 1 : 1) : prior?.agreeing ?? 0
      const elapsedMs = prior && !contradiction ? mediaMs - prior.mediaMs : 0
      return { ...player, mediaMs, read, agreeing,
        velocityX: elapsedMs > 0 ? (player.x - prior.x) / elapsedMs : 0,
        velocityY: elapsedMs > 0 ? (player.y - prior.y) / elapsedMs : 0,
        confidence: agreeing >= 2 && player.jerseyNumber ? 0.65 : 0,
        reset: contradiction, trackId: prior?.trackId ?? String(++nextTrackId) }
    })
    tracks = [...recent.filter(track => !retired.has(track)), ...players]
    previousFrameMs = mediaMs
    if (!ball) {
      // A missing ball sample is unknown. Retain only the prior observation and
      // require a unique, spatially consistent sighting before using it again.
      const track = tracks.find(track => track.trackId === possession?.trackId)
      if (possession && (!track || track.reset || mediaMs - possession.mediaMs > possessionGapMs)) {
        possession = null
      }
      return { players }
    }
    const nearby = players.filter(player =>
      Math.abs(player.x - ball.x) <= player.width * 0.7 &&
      ball.y >= player.y - player.width && ball.y <= player.y + player.width / 2)
    if (nearby.length !== 1) {
      possession = null
      return { players }
    }
    const [player] = nearby
    const relativeBall = { x: ball.x - player.x, y: ball.y - player.y }
    const continuous = possession?.trackId === player.trackId && !player.reset &&
      mediaMs - possession.mediaMs <= possessionGapMs &&
      Math.hypot(relativeBall.x - possession.x, relativeBall.y - possession.y) <= player.width / 2
    const startMs = continuous ? possession.startMs : mediaMs
    const samples = continuous ? possession.samples + 1 : 1
    possession = { ...relativeBall, trackId: player.trackId, mediaMs, startMs, samples }
    if (samples < 3 || mediaMs - startMs < minPossessionMs) return { players }
    return { players, release: {
      trackId: player.trackId, side: player.side, floorX: player.x, floorY: player.bottom, possession: true,
    } }
  }
}
