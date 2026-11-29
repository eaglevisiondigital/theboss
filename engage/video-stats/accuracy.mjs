import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { envelope, requireCondition, validateAnchor, validateEvent, validateGame } from './contracts.mjs'
import { deriveBoxScore } from './box-score.mjs'
import { game } from './fixture.mjs'
import { syntheticShots } from './synthetic.mjs'

function agreement(draftCount, humanCount, matched) {
  return {
    matched,
    draftCount,
    humanCount,
    falsePositives: draftCount - matched,
    falseNegatives: humanCount - matched,
    precision: draftCount ? matched / draftCount : null,
    recall: humanCount ? matched / humanCount : null,
    agreement: draftCount + humanCount ? (2 * matched) / (draftCount + humanCount) : null,
  }
}

// Find a maximum one-to-one matching so duplicate predictions cannot add credit.
function matchRecords(draft, human, matches) {
  const draftByHuman = new Map()
  function assign(draftIndex, visited) {
    for (const [humanIndex, reference] of human.entries()) {
      if (visited.has(humanIndex) || !matches(draft[draftIndex], reference)) continue
      visited.add(humanIndex)
      if (!draftByHuman.has(humanIndex) || assign(draftByHuman.get(humanIndex), visited)) {
        draftByHuman.set(humanIndex, draftIndex)
        return true
      }
    }
    return false
  }
  for (const [index] of draft.entries()) assign(index, new Set())
  return [...draftByHuman].map(([humanIndex, draftIndex]) => [draft[draftIndex], human[humanIndex]])
}

const isAttempt = event => event.status !== 'excluded'
const isMake = event => isAttempt(event) && event.outcome === 'made'
const shotMatches = (candidate, reference, toleranceMs) =>
  Math.abs(candidate.mediaMs - reference.mediaMs) <= toleranceMs &&
  candidate.side === reference.side && candidate.value === reference.value

function teamPoints(boxScore) {
  return Object.fromEntries(boxScore.rows.filter(row => row.kind === 'team').map(row => [row.side, row.points]))
}

export function measurePostGameReview({ run, official, scoringPlays, activeReviewMs }) {
  requireCondition(Number.isFinite(activeReviewMs) && activeReviewMs >= 0, 'ACCURACY_INVALID_REVIEW_TIME')
  const { game, runId, expectedFinalScore, anchors, draftEvents } = run
  const draftBoxScore = deriveBoxScore(game, {
    runId, revision: 0, events: new Map(draftEvents.map(event => [event.eventId, event])),
  })
  const draft = teamPoints(draftBoxScore)
  const confirmed = teamPoints(official.boxScore)
  const difference = (score, baseline) => ({ home: score.home - baseline.home, away: score.away - baseline.away })
  const confidences = anchors.filter(anchor => anchor.provenance === 'ocr').map(anchor => anchor.confidence)
  const sorted = confidences.slice().sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const median = sorted.length === 0 ? null :
    (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[middle]) / 2
  const unattributed = draftEvents.filter(event => isAttempt(event) && event.playerId === null)
    .map(({ eventId, mediaMs, side, flags }) => ({ eventId, mediaMs, side, flags }))
  let scoringCoverage = null
  if (scoringPlays !== undefined) {
    const reference = scoringPlays.filter(isMake)
    const pairs = matchRecords(draftEvents.filter(isMake), reference, (draft, truth) => shotMatches(draft, truth, 500))
    const covered = new Set(pairs.map(([, truth]) => truth.eventId))
    scoringCoverage = {
      matched: pairs.length, total: reference.length,
      recall: reference.length ? pairs.length / reference.length : null,
      missedEventIds: reference.filter(event => !covered.has(event.eventId)).map(event => event.eventId),
    }
  }
  return {
    scoreReconciliation: {
      expected: expectedFinalScore, draft, confirmed,
      draftMinusExpected: difference(draft, expectedFinalScore),
      confirmedMinusExpected: difference(confirmed, expectedFinalScore),
      confirmedMinusDraft: difference(confirmed, draft),
    },
    ocrConfidence: { count: sorted.length, min: sorted[0] ?? null, median, max: sorted.at(-1) ?? null, values: confidences },
    unattributedEvents: { count: unattributed.length, events: unattributed },
    scoringCoverage,
    activeReviewMs,
  }
}

export function compareAccuracy(input, { shotToleranceMs = 500, anchorToleranceMs = 500,
  clockToleranceMs = 1000 } = {}) {
  const { game, draftEvents, draftAnchors, humanEvents, humanAnchors } = input
  const source = validateGame(game)
  for (const [records, validate, identifier] of [
    [draftEvents, event => validateEvent(event, game, source), 'eventId'],
    [humanEvents, event => validateEvent(event, game, source), 'eventId'],
    [draftAnchors, anchor => validateAnchor(anchor, source), 'anchorId'],
    [humanAnchors, anchor => validateAnchor(anchor, source), 'anchorId'],
  ]) {
    requireCondition(Array.isArray(records), 'ACCURACY_INPUT_ARRAY_REQUIRED')
    requireCondition(new Set(records.map(record => record?.[identifier])).size === records.length,
      'ACCURACY_DUPLICATE_RECORD')
    for (const record of records) {
      validate(record)
      requireCondition(record.gameId === game.gameId && record.organizationId === game.organizationId,
        'ACCURACY_GAME_SCOPE_MISMATCH')
    }
  }
  for (const tolerance of [shotToleranceMs, anchorToleranceMs, clockToleranceMs]) {
    requireCondition(Number.isSafeInteger(tolerance) && tolerance >= 0, 'ACCURACY_INVALID_TOLERANCE')
  }
  const draft = draftEvents.filter(isAttempt)
  const human = humanEvents.filter(isAttempt)
  const draftMakes = draftEvents.filter(isMake)
  const humanMakes = humanEvents.filter(isMake)
  const matchesShot = (candidate, reference) => shotMatches(candidate, reference, shotToleranceMs)
  const anchorMatches = (candidate, reference) =>
    Math.abs(candidate.mediaMs - reference.mediaMs) <= anchorToleranceMs &&
    candidate.period === reference.period &&
    Math.abs(candidate.clockRemainingMs - reference.clockRemainingMs) <= clockToleranceMs &&
    candidate.homeScore === reference.homeScore && candidate.awayScore === reference.awayScore
  const attempts = matchRecords(draft, human, matchesShot)
  const identifiable = attempts.filter(([, reference]) => reference.playerId !== null)
  const correct = identifiable.filter(([candidate, reference]) => candidate.playerId === reference.playerId).length
  return {
    ...envelope(game),
    sourceId: source.sourceId,
    tolerancesMs: { shot: shotToleranceMs, anchor: anchorToleranceMs, clock: clockToleranceMs },
    attempts: agreement(draft.length, human.length, attempts.length),
    makes: agreement(draftMakes.length, humanMakes.length, matchRecords(draftMakes, humanMakes, matchesShot).length),
    scoreSync: agreement(draftAnchors.length, humanAnchors.length,
      matchRecords(draftAnchors, humanAnchors, anchorMatches).length),
    shooterAttribution: { identifiableMatched: identifiable.length, correct,
      accuracy: identifiable.length ? correct / identifiable.length : null },
  }
}

export function syntheticStatBook() {
  const source = validateGame(game)
  const scope = envelope(game)
  const humanEvents = [
    [3000, 'home', 'h1', 2, 'made'],
    [5000, 'away', 'a1', 3, 'missed'],
    [7000, 'away', 'a1', 1, 'made'],
    [9000, 'home', null, 2, 'made'],
  ].map(([mediaMs, side, playerId, value, outcome], index) => ({
    ...scope, eventId: 'book-shot-' + (index + 1), runId: 'book', eventRevision: 1,
    sourceId: source.sourceId, mediaMs, period: null, clockRemainingMs: null, side, playerId,
    value, outcome, status: 'confirmed', origin: 'reviewer',
    confidence: { detection: 1, player: Number(playerId !== null), value: 1, outcome: 1 },
    anchorRefs: [], flags: playerId === null ? ['team_only'] : [],
  }))
  const humanAnchors = [{
    ...scope, anchorId: 'book-score-1', sourceId: source.sourceId, mediaMs: 3000, period: 1,
    clockRemainingMs: 450000, homeScore: 2, awayScore: 0, provenance: 'manual', confidence: 1,
  }]
  return { game, humanEvents, humanAnchors }
}

export function syntheticAccuracyInput() {
  const book = syntheticStatBook()
  return {
    ...book,
    draftEvents: syntheticShots(game, validateGame(game), 'synthetic'),
    draftAnchors: [{
      ...envelope(game), anchorId: 'anchor-1', sourceId: game.statsSourceId, mediaMs: 3000,
      period: 1, clockRemainingMs: 450000, homeScore: 2, awayScore: 0, provenance: 'manual',
      confidence: 1,
    }],
  }
}

async function main(args) {
  if (args.length !== 1 || args[0] === '--help') {
    console.log('Usage: node engage/video-stats/accuracy.mjs --synthetic | <comparison.json>')
    console.log('JSON fields: game, draftEvents, draftAnchors, humanEvents, humanAnchors')
    console.log('Agreement is event-level F1. Score sync requires matching period and both scores.')
    process.exitCode = args[0] === '--help' ? 0 : 1
    return
  }
  const synthetic = args[0] === '--synthetic'
  const input = synthetic ? syntheticAccuracyInput() : JSON.parse(await readFile(args[0], 'utf8'))
  const report = compareAccuracy(input)
  console.log(JSON.stringify(synthetic ? {
    ...report, evidence: 'synthetic contract fixture', realFilm: 'Accuracy awaits Calvary game film.',
  } : report, null, 2))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
