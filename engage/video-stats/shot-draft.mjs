import { requireSeparateWatchSource } from './stats-source.mjs'
import { envelope, requireCondition, validateAnchor, validateEvent, validateGame } from './contracts.mjs'

const finite = Number.isFinite
const point = value => finite(value?.x) && finite(value?.y)
const probability = value => finite(value) && value >= 0 && value <= 1
const maxFrameGapMs = 250

function normalizeJerseyNumber(value) {
  if (typeof value !== 'string') return null
  const jersey = value.trim()
  // Keep 0 and 00 distinct basketball jersey numbers.
  return /^\d+$/.test(jersey) ? jersey.replace(/^0+(?=[1-9])/, '') : null
}

function resolveShooter(game, release) {
  const jersey = normalizeJerseyNumber(release?.jerseyNumber)
  if (jersey === null || !['home', 'away'].includes(release.side) || release.confidence === 0) {
    return { playerId: null, flag: 'unresolved_shooter' }
  }
  const matches = game.rosters[release.side].players.filter(player =>
    normalizeJerseyNumber(player.jerseyNumber) === jersey)
  if (matches.length === 1) return { playerId: matches[0].playerId, flag: null }
  return { playerId: null, flag: matches.length > 1 ? 'ambiguous_jersey' : 'unresolved_shooter' }
}

function courtZone(court, release, hint) {
  const [a, b, c, d, e, f, g, h, i] = court.floorProjection
  const x = hint?.floorX ?? release.x
  const y = hint?.floorY ?? release.y + court.releaseOffsetY
  const scale = g * x + h * y + i
  if (Math.abs(scale) < 1e-6) return { value: 'unknown', zone: 'unknown' }

  const lateral = Math.abs((a * x + b * y + c) / scale)
  const depth = (d * x + e * y + f) / scale
  if (depth < -court.cornerDepth || lateral > court.halfWidth) {
    return { value: 'unknown', zone: 'unknown' }
  }
  if (hint?.freeThrow === true) return { value: 1, zone: 'free_throw' }

  // Projection origin is the floor below the basket. All lengths share a unit.
  const distance = Math.hypot(lateral, depth)
  if (depth <= court.cornerDepth && lateral >= court.cornerThree) {
    return { value: 3, zone: 'corner_three' }
  }
  if (distance >= court.arcThree) return { value: 3, zone: 'above_arc_three' }
  if (distance <= court.atRim) return { value: 2, zone: 'at_rim' }
  return { value: 2, zone: 'midrange' }
}

function gameTime(mediaMs, anchors) {
  let before = null
  let after = null
  for (const anchor of anchors) {
    if (anchor.mediaMs <= mediaMs) before = anchor
    if (anchor.mediaMs >= mediaMs) {
      after = anchor
      break
    }
  }
  if (before?.mediaMs === mediaMs) {
    return { period: before.period, clockRemainingMs: before.clockRemainingMs, anchorRefs: [before.anchorId] }
  }
  if (before && after && before.period === after.period && after.mediaMs - before.mediaMs <= 5000) {
    const clockDelta = before.clockRemainingMs - after.clockRemainingMs
    const mediaDelta = after.mediaMs - before.mediaMs
    // Only interpolate an observed stopped clock or a consistently running clock.
    if (clockDelta === 0 || (clockDelta > 0 && Math.abs(clockDelta - mediaDelta) <= 500)) {
      const fraction = (mediaMs - before.mediaMs) / mediaDelta
      return {
        period: before.period,
        clockRemainingMs: Math.round(before.clockRemainingMs - clockDelta * fraction),
        anchorRefs: [before.anchorId, after.anchorId],
      }
    }
  }
  return { period: null, clockRemainingMs: null, anchorRefs: [] }
}

function crossing(track, level, start) {
  for (let index = start; index < track.length; index++) {
    const previous = track[index - 1].ball
    const current = track[index].ball
    if (previous.y <= level && current.y > level) {
      const fraction = (level - previous.y) / (current.y - previous.y)
      return { x: previous.x + fraction * (current.x - previous.x), index }
    }
  }
  return null
}

function inspectArc(track, hoop) {
  if (track.length < 5) return null
  const release = track[0].ball
  let apex = 0
  for (let index = 1; index < track.length; index++) {
    if (track[index].ball.y < track[apex].ball.y) apex = index
  }
  if (apex < 2 || release.y - track[apex].ball.y < hoop.width ||
    track[apex].ball.y >= hoop.y - hoop.width / 4) return null
  // Reject bounces and brief orange detections unless the initial ball motion rises.
  if (track[1].ball.y >= release.y || track[2].ball.y >= track[1].ball.y) return null
  const atRim = crossing(track, hoop.y, apex + 1)
  const belowRim = crossing(track, hoop.y + hoop.width / 2, apex + 1)
  const nearestX = track.slice(apex).reduce((nearest, frame) =>
    Math.min(nearest, Math.abs(frame.ball.x - hoop.x)), Infinity)
  const rimDistance = (atRim ? Math.abs(atRim.x - hoop.x) : nearestX) / hoop.width
  if (rimDistance > 3) return null
  if (!atRim || !belowRim) return { outcome: 'unknown', confidence: 0, rimDistance }
  if (rimDistance < 0.4 && Math.abs(belowRim.x - hoop.x) < hoop.width * 0.6) {
    return { outcome: 'made', confidence: 0.8, rimDistance }
  }
  if (rimDistance > 0.6) return { outcome: 'missed', confidence: 0.8, rimDistance }
  return { outcome: 'unknown', confidence: 0, rimDistance }
}

function startsRising(track, index, minSpeed = 0) {
  if (index + 2 >= track.length) return false
  const first = track[index]
  const second = track[index + 1]
  const third = track[index + 2]
  return first.ball.y - second.ball.y > minSpeed * (second.mediaMs - first.mediaMs) &&
    second.ball.y - third.ball.y > minSpeed * (third.mediaMs - second.mediaMs)
}

/**
 * Analyze ordered ball observations from one fixed view. Supply one calibration per visible basket.
 * floorProjection maps image pixels to the court plane, with (0, 0) directly below the basket.
 * releaseOffsetY approximates the floor below an airborne release when the tracker provides no floor point.
 * For shooter attribution, a trusted release observation supplies the side and observed jersey string.
 */
export function detectDraftShots({ game, runId, frames, court, anchors = [] }) {
  const source = validateGame(game)
  requireSeparateWatchSource(game, source)
  const scope = envelope(game)
  const calibrations = Array.isArray(court) ? court : [court]
  requireCondition(typeof runId === 'string' && runId.length > 0 && calibrations.length > 0 &&
    calibrations.every(calibration => point(calibration?.hoop) && finite(calibration.hoop.width) &&
      calibration.hoop.width > 0 && Array.isArray(calibration.floorProjection) &&
      calibration.floorProjection.length === 9 && calibration.floorProjection.every(finite) &&
      ['releaseOffsetY', 'cornerDepth', 'cornerThree', 'arcThree', 'atRim', 'halfWidth']
        .every(key => finite(calibration[key]))), 'INVALID_SHOT_CALIBRATION')
  const orderedAnchors = anchors.slice().sort((left, right) => left.mediaMs - right.mediaMs)
  const anchorIds = new Set()
  for (const anchor of orderedAnchors) {
    validateAnchor(anchor, source)
    requireCondition(anchor.organizationId === scope.organizationId && anchor.gameId === scope.gameId &&
      !anchorIds.has(anchor.anchorId))
    anchorIds.add(anchor.anchorId)
  }
  const usableAnchors = orderedAnchors.filter(anchor => anchor.confidence >= 0.6)
  const minReleaseSpeed = Math.min(...calibrations.map(({ hoop }) => hoop.width)) / 1200

  const events = []
  let track = []
  let previousMs = -1
  function finishTrack() {
    // Optical tracking can see the possession before the ball starts its flight.
    // Keep the established timing for an arc that starts rising immediately.
    let start = startsRising(track, 0) ? 0 : track.findIndex((frame, index) =>
      frame.release?.possession === true && startsRising(track, index, minReleaseSpeed))
    if (start < 0) {
      // Detect a flight after a nearly stationary ball even without a player observation.
      // Keep attribution tied to the release evidence, and let the arc checks verify the shot.
      start = track.findIndex((frame, index) => {
        const previous = track[index - 1]
        if (!previous) return false
        const approach = Math.hypot(frame.ball.x - previous.ball.x, frame.ball.y - previous.ball.y)
        return approach <= minReleaseSpeed * (frame.mediaMs - previous.mediaMs) &&
          startsRising(track, index, minReleaseSpeed)
      })
    }
    const flight = start > 0 ? track.slice(start) : track
    const match = calibrations.map(calibration => ({
      calibration, arc: inspectArc(flight, calibration.hoop),
    })).filter(({ arc }) => arc)
      .sort((left, right) => left.arc.rimDistance - right.arc.rimDistance)[0]
    if (!match) return
    const { arc, calibration } = match
    const { mediaMs, ball, release } = flight[0]
    const { value, zone } = courtZone(calibration, ball, release)
    const side = release?.side ?? calibration.side ?? null
    const { playerId, flag } = resolveShooter(game, release)
    const detectionConfidence = Math.min(0.85,
      flight.reduce((sum, frame) => sum + frame.ball.confidence, 0) / flight.length)
    const event = {
      ...scope, runId, eventId: 'draft-shot-' + mediaMs, eventRevision: 1,
      sourceId: source.sourceId, mediaMs, ...gameTime(mediaMs, usableAnchors), side, playerId,
      value, outcome: arc.outcome, status: 'pending', origin: 'model',
      confidence: {
        detection: detectionConfidence,
        player: playerId === null ? 0 : release.confidence,
        value: value === 'unknown' ? 0 : Math.min(detectionConfidence, release?.confidence ?? 0.45),
        outcome: Math.min(detectionConfidence, arc.confidence),
      },
      flags: ['shot_zone_' + zone],
    }
    if (!release) event.flags.push('projected_release')
    if (arc.outcome === 'unknown') event.flags.push('uncertain_outcome')
    if (flag !== null) event.flags.push(flag)
    validateEvent(event, game, source)
    events.push(event)
  }

  for (const frame of frames) {
    const { mediaMs, ball, release } = frame
    requireCondition(Number.isSafeInteger(mediaMs) && mediaMs > previousMs &&
      mediaMs >= source.segment.startMs && mediaMs <= source.segment.endMs &&
      (ball === null || (point(ball) && probability(ball.confidence))), 'INVALID_SHOT_FRAME')
    if (release !== undefined) {
      requireCondition(point({ x: release?.floorX, y: release?.floorY }) &&
        probability(release.confidence), 'INVALID_SHOT_RELEASE')
    }
    previousMs = mediaMs
    if (!ball) continue
    if (track.length && mediaMs - track.at(-1).mediaMs > maxFrameGapMs) {
      finishTrack()
      track = []
    }
    if (track.length >= 3) {
      const [prior, low, rising] = track.slice(-3)
      const basketWidth = calibrations[0].hoop.width
      // A fresh rise from below the rim can follow a rebound without a tracking gap.
      if (low.ball.y > prior.ball.y && low.ball.y - rising.ball.y > basketWidth / 10 &&
        rising.ball.y - ball.y > basketWidth / 10 &&
        calibrations.some(({ hoop }) => low.ball.y > hoop.y + hoop.width / 2)) {
        track = track.slice(0, -1)
        finishTrack()
        track = [low, rising]
      }
    }
    track.push(frame)
  }
  finishTrack()
  return events
}
