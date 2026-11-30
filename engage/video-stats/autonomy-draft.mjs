import { deriveBoxScore } from './box-score.mjs'
import { envelope, requireCondition, validateAnchor, validateGame } from './contracts.mjs'
import { validateImportedEvent } from './imported-events.mjs'
import { processPostGame } from './post-game.mjs'
import { requireSeparateWatchSource } from './stats-source.mjs'

const fieldValue = new Map([
  ['shot_zone_at_rim', 2], ['shot_zone_midrange', 2],
  ['shot_zone_corner_three', 3], ['shot_zone_above_arc_three', 3],
])
const scoreGesture = new Map([
  ['BOTH_ARMS_UP_THREE_FINGERS', 3], ['ONE_ARM_WRIST_FLICK_TWO_FINGERS', 2],
  ['ONE_ARM_WRIST_FLICK_ONE_FINGER', 1],
])
const responseWindowMs = 2500
const minimumConfidence = 0.75

function validateObservation(observation, scope, source) {
  requireCondition(observation?.organizationId === scope.organizationId &&
    observation.gameId === scope.gameId && observation.sourceId === source.sourceId &&
    typeof observation.observationId === 'string' && observation.observationId.length > 0 &&
    Number.isSafeInteger(observation.mediaMs) && observation.mediaMs >= source.segment.startMs &&
    observation.mediaMs <= source.segment.endMs && typeof observation.confidence === 'number' &&
    observation.confidence >= 0 && observation.confidence <= 1, 'INVALID_AUTONOMY_OBSERVATION')
}

function classifyValue(shot, release) {
  const unknown = basis => ({ value: 'INDETERMINATE', valueBasis: basis, valueConfidence: 0 })
  if (!release || release.confidence < minimumConfidence || shot.flags.includes('projected_release') ||
      shot.confidence.value < minimumConfidence) return unknown('RELEASE_OR_CONTEXT_UNREADABLE')

  const valueConfidence = Math.min(shot.confidence.value, release.confidence)
  const zone = shot.flags.find(flag => flag.startsWith('shot_zone_'))
  if (release.officialAdministeredDeadBall && release.behindFreeThrowLine) {
    if (release.livePossession || !['shot_zone_midrange', 'shot_zone_free_throw'].includes(zone)) {
      return unknown('CONFLICTING_RELEASE_OBSERVATIONS')
    }
    return { value: 1, valueBasis: 'ADMINISTERED_FREE_THROW_BEHIND_LINE', valueConfidence }
  }
  if (!fieldValue.has(zone) || release.officialAdministeredDeadBall || release.livePossession !== true) {
    return unknown('RELEASE_OR_CONTEXT_UNREADABLE')
  }
  if (release.touchesThreePointLine === true && release.clearOfThreePointLine === true) {
    return unknown('CONFLICTING_RELEASE_OBSERVATIONS')
  }
  if (release.touchesThreePointLine === true) {
    return { value: 2, valueBasis: 'FOOT_TOUCHES_THREE_POINT_LINE', valueConfidence }
  }
  if (release.clearOfThreePointLine !== true) return unknown('THREE_POINT_BOUNDARY_UNREADABLE')
  const value = fieldValue.get(zone)
  return { value, valueBasis: zone.toUpperCase(), valueConfidence }
}

function readRefereeSignal(observation) {
  if (observation.refereeVisible !== true || observation.confidence < minimumConfidence) return null
  const { organizationId, gameId, sourceId, observationId, mediaMs, confidence, gesture } = observation
  const signal = { organizationId, gameId, sourceId, observationId, mediaMs, confidence, gesture }
  if (scoreGesture.has(gesture)) {
    return { ...signal, type: 'BASKET COUNTED', fingers: scoreGesture.get(gesture) }
  }
  if (gesture === 'FOREARMS_SCISSOR_ACROSS_CHEST') return { ...signal, type: 'BASKET WAVED OFF' }
  if (gesture === 'JERSEY_DIGITS_TO_TABLE' && observation.tableVisible === true &&
      observation.directedToTable === true && typeof observation.jerseyDigits === 'string' &&
      /^\d{1,2}$/.test(observation.jerseyDigits)) {
    return { ...signal, type: 'FOUL REPORT', jerseyNumber: observation.jerseyDigits }
  }
  return null
}

function continuationEvidence(shot, restart, anchors, deadline) {
  if (shot.side === null || !restart || restart.confidence < minimumConfidence) return null
  const before = anchors.findLast(anchor => anchor.mediaMs < shot.mediaMs &&
    shot.mediaMs - anchor.mediaMs <= responseWindowMs)
  const after = anchors.find(anchor => anchor.mediaMs >= restart.mediaMs && anchor.mediaMs < deadline)
  if (!before || !after || before.period !== after.period ||
      (shot.period !== null && shot.period !== before.period)) return null

  const offense = shot.side === 'home' ? 'homeScore' : 'awayScore'
  const opponent = shot.side === 'home' ? 'away' : 'home'
  const defense = opponent === 'home' ? 'homeScore' : 'awayScore'
  const scoreDelta = after[offense] - before[offense]
  if (before[defense] !== after[defense]) return null
  const observationIds = [before.anchorId, restart.observationId, after.anchorId]
  if (restart.kind === 'END_LINE_LIVE_THROW_IN' && restart.side === opponent && [1, 2, 3].includes(scoreDelta)) {
    return { outcome: 'COUNTED', basis: 'OPPONENT_END_LINE_RESTART_AND_OCR_INCREMENT', observationIds }
  }
  if (restart.kind === 'DEAD_BALL_SPOT_THROW_IN' && restart.side === shot.side && scoreDelta === 0 &&
      Number.isSafeInteger(restart.deadBallAtMs) && restart.deadBallAtMs >= before.mediaMs &&
      restart.deadBallAtMs <= shot.mediaMs) {
    return { outcome: 'WAVED OFF', basis: 'PRE_RELEASE_DEAD_BALL_RESTART_AND_NO_OCR_INCREMENT', observationIds }
  }
  return null
}

function classifyOutcome(shot, responseSignals, responseRestarts, anchors, deadline) {
  if (shot.outcome !== 'made') {
    return { outcome: 'UNRESOLVED', outcomeBasis: 'PHYSICAL_MAKE_NOT_OBSERVED', outcomeEvidence: [] }
  }
  const signalEvidence = responseSignals.filter(signal => signal.type !== 'FOUL REPORT').map(signal => ({
    outcome: signal.type === 'BASKET COUNTED' ? 'COUNTED' : 'WAVED OFF',
    basis: signal.type.replaceAll(' ', '_'), observationIds: [signal.observationId],
  }))
  const restarts = responseRestarts.map(restart => continuationEvidence(shot, restart, anchors, deadline)).filter(Boolean)
  const evidence = [...signalEvidence, ...restarts]
  if (evidence.length === 0) {
    return { outcome: 'UNRESOLVED', outcomeBasis: 'NO_DECISIVE_OFFICIATING_EVIDENCE', outcomeEvidence: [] }
  }
  const [first] = evidence
  const outcomeEvidence = [...new Set(evidence.flatMap(item => item.observationIds))]
  if (evidence.some(item => item.outcome !== first.outcome)) {
    return { outcome: 'UNRESOLVED', outcomeBasis: 'CONFLICTING_OFFICIATING_EVIDENCE', outcomeEvidence }
  }
  return { outcome: first.outcome, outcomeBasis: first.basis, outcomeEvidence }
}

// The detector owns physical trajectories. This layer owns the independent value and officiating judgments.
export function buildAutonomyDraft({ game, runId, draftEvents, releaseObservations = [],
  refereeObservations = [], restarts = [], anchors = [] }) {
  requireCondition(typeof runId === 'string' && runId.length > 0 && Array.isArray(draftEvents),
    'INVALID_AUTONOMY_DRAFT_EVENT')
  const source = validateGame(game)
  requireSeparateWatchSource(game, source)
  const scope = envelope(game)
  const observationIds = new Set()
  for (const observation of [...releaseObservations, ...refereeObservations, ...restarts]) {
    validateObservation(observation, scope, source)
    requireCondition(!observationIds.has(observation.observationId), 'DUPLICATE_AUTONOMY_OBSERVATION')
    observationIds.add(observation.observationId)
  }
  for (const anchor of anchors) {
    validateAnchor(anchor, source)
    requireCondition(anchor.organizationId === scope.organizationId && anchor.gameId === scope.gameId,
      'AUTONOMY_SCOPE_MISMATCH')
  }
  const ocr = anchors.filter(anchor => anchor.provenance === 'ocr' && anchor.confidence >= minimumConfidence)
    .sort((a, b) => a.mediaMs - b.mediaMs)
  const releaseByTime = new Map()
  for (const observation of releaseObservations) {
    requireCondition(!releaseByTime.has(observation.mediaMs), 'AMBIGUOUS_RELEASE_OBSERVATION')
    releaseByTime.set(observation.mediaMs, observation)
  }
  const signals = refereeObservations.map(readRefereeSignal).filter(Boolean)
  const shots = draftEvents.slice().sort((a, b) => a.mediaMs - b.mediaMs)
  const events = []
  const reviewEvents = []
  const eventIds = new Set()
  for (const [index, shot] of shots.entries()) {
    validateImportedEvent(shot, game, source)
    requireCondition(shot.organizationId === scope.organizationId && shot.gameId === scope.gameId &&
      shot.runId === runId && shot.status === 'pending' && shot.origin === 'model' &&
      !eventIds.has(shot.eventId), 'INVALID_AUTONOMY_DRAFT_EVENT')
    eventIds.add(shot.eventId)
    const release = releaseByTime.get(shot.mediaMs)
    const deadline = Math.min(shot.mediaMs + responseWindowMs, shots[index + 1]?.mediaMs ?? Infinity)
    const inResponse = observation => observation.mediaMs > shot.mediaMs && observation.mediaMs < deadline
    const value = classifyValue(shot, release)
    const ruling = classifyOutcome(shot, signals.filter(inResponse), restarts.filter(inResponse), ocr, deadline)
    const { eventId, mediaMs, side, playerId, sourceId } = shot
    events.push({ ...scope, family: 'boss-stats.autonomy-draft', runId, sourceId, eventId, mediaMs, side, playerId,
      physicalOutcome: shot.outcome, ...value, valueEvidence: release ? [release.observationId] : [], ...ruling })

    // Phase 1 excludes unknown outcomes from scoring while retaining the event in the review queue.
    const outcome = shot.outcome === 'made' && ruling.outcome !== 'COUNTED' ? 'unknown' : shot.outcome
    reviewEvents.push({ ...shot, value: value.value === 'INDETERMINATE' ? 'unknown' : value.value, outcome,
      confidence: { ...shot.confidence, value: value.valueConfidence,
        outcome: outcome === 'unknown' ? 0 : shot.confidence.outcome } })
  }
  const run = { runId, revision: 1, events: new Map(reviewEvents.map(event => [event.eventId, event])) }
  return { events, signals, reviewEvents, draftBoxScore: deriveBoxScore(game, run) }
}

// An additive entry point for the existing post-game video path. Adapters supply frame observations.
export async function processAutonomyPostGame({ observations, ...request }) {
  const phase1 = await processPostGame(request)
  return { ...phase1, autonomy: buildAutonomyDraft({ ...observations, ...phase1 }) }
}

// Preserve the existing owner/team authorization and page ordering when displaying the sidecar judgments.
export function readAutonomyReviewPage({ review, actor, scope, runId, draft, page }) {
  const result = review.readEventPage(actor, scope, runId, page)
  const judgments = new Map(draft.events.filter(event => event.organizationId === result.organizationId &&
    event.gameId === result.gameId && event.runId === result.runId).map(event => [event.eventId, event]))
  const labels = { COUNTED: 'Made basket · counted', 'WAVED OFF': 'Made basket · waved off',
    UNRESOLVED: 'Made basket · official ruling unresolved' }
  return { ...result, events: result.events.map(event => {
    const autonomy = judgments.get(event.eventId) ?? null
    return { ...event, autonomy, autonomyReviewLabel: autonomy?.physicalOutcome === 'made' ? labels[autonomy.outcome] : null }
  }) }
}
