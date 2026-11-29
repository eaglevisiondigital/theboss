import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { envelope, requireCondition, validateAnchor, validateEvent, validateFinalScore, validateGame } from './contracts.mjs'
import { completeShot, deriveBoxScore } from './box-score.mjs'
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
const shotGroup = event => JSON.stringify([event.side, event.value])
const shotOrder = (a, b) => a.mediaMs - b.mediaMs ||
  (a.eventId < b.eventId ? -1 : Number(a.eventId > b.eventId))

// Within a side and point value, ordered matching can maximize count and then
// minimize total timestamp error. Player IDs never influence shot pairing.
function matchShots(draft, human, toleranceMs) {
  const pairs = []
  for (const group of new Set(human.map(shotGroup))) {
    const predictions = draft.filter(event => shotGroup(event) === group).sort(shotOrder)
    const references = human.filter(event => shotGroup(event) === group).sort(shotOrder)
    const empty = { count: 0, distance: 0 }
    const cells = Array.from({ length: predictions.length + 1 },
      () => Array(references.length + 1).fill(empty))
    for (let i = 1; i <= predictions.length; i++) {
      for (let j = 1; j <= references.length; j++) {
        const options = [cells[i - 1][j], cells[i][j - 1]]
        const candidate = predictions[i - 1]
        const reference = references[j - 1]
        const distance = Math.abs(candidate.mediaMs - reference.mediaMs)
        if (distance <= toleranceMs) {
          const previous = cells[i - 1][j - 1]
          options.push({ count: previous.count + 1, distance: previous.distance + distance,
            pair: [candidate, reference], previous })
        }
        cells[i][j] = options.reduce((best, option) =>
          option.count > best.count || (option.count === best.count && option.distance < best.distance)
            ? option : best)
      }
    }
    for (let match = cells.at(-1).at(-1); match.pair; match = match.previous) {
      pairs.push(match.pair)
    }
  }
  return pairs
}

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
    const pairs = matchShots(draftEvents.filter(isMake), reference, 500)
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

function validateRecords(game, source, eventLists, anchorLists) {
  for (const [records, validate, identifier] of [
    ...eventLists.map(events => [events, event => validateEvent(event, game, source), 'eventId']),
    ...anchorLists.map(anchors => [anchors, anchor => validateAnchor(anchor, source), 'anchorId']),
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
}

export function compareAccuracy(input, { shotToleranceMs = 500, anchorToleranceMs = 500,
  clockToleranceMs = 1000 } = {}) {
  const { game, draftEvents, draftAnchors, humanEvents, humanAnchors } = input
  const source = validateGame(game)
  validateRecords(game, source, [draftEvents, humanEvents], [draftAnchors, humanAnchors])
  for (const tolerance of [shotToleranceMs, anchorToleranceMs, clockToleranceMs]) {
    requireCondition(Number.isSafeInteger(tolerance) && tolerance >= 0, 'ACCURACY_INVALID_TOLERANCE')
  }
  const draft = draftEvents.filter(isAttempt)
  const human = humanEvents.filter(isAttempt)
  const draftMakes = draftEvents.filter(isMake)
  const humanMakes = humanEvents.filter(isMake)
  const anchorMatches = (candidate, reference) =>
    Math.abs(candidate.mediaMs - reference.mediaMs) <= anchorToleranceMs &&
    candidate.period === reference.period &&
    Math.abs(candidate.clockRemainingMs - reference.clockRemainingMs) <= clockToleranceMs &&
    candidate.homeScore === reference.homeScore && candidate.awayScore === reference.awayScore
  const attempts = matchShots(draft, human, shotToleranceMs)
  const identifiable = attempts.filter(([, reference]) => reference.playerId !== null)
  const correct = identifiable.filter(([candidate, reference]) => candidate.playerId === reference.playerId).length
  return {
    ...envelope(game),
    sourceId: source.sourceId,
    tolerancesMs: { shot: shotToleranceMs, anchor: anchorToleranceMs, clock: clockToleranceMs },
    attempts: agreement(draft.length, human.length, attempts.length),
    makes: agreement(draftMakes.length, humanMakes.length, matchShots(draftMakes, humanMakes, shotToleranceMs).length),
    scoreSync: agreement(draftAnchors.length, humanAnchors.length,
      matchRecords(draftAnchors, humanAnchors, anchorMatches).length),
    shooterAttribution: { identifiableMatched: identifiable.length, correct,
      accuracy: identifiable.length ? correct / identifiable.length : null },
  }
}

function scoreRowDifferences(actual, expected) {
  const key = row => JSON.stringify([row.kind, row.side, row.playerId])
  const actualByKey = new Map(actual.map(row => [key(row), row]))
  const expectedByKey = new Map(expected.map(row => [key(row), row]))
  return [...new Set([...actualByKey.keys(), ...expectedByKey.keys()])].flatMap(id => {
    const left = actualByKey.get(id) ?? null
    const right = expectedByKey.get(id) ?? null
    return left && right && Object.keys(right).every(field => left[field] === right[field])
      ? [] : [{ actual: left, expected: right }]
  })
}

export function gradePostGame({ run, official, reviewedEvents, activeReviewMs, reference }) {
  const { game, runId, expectedFinalScore, anchors, draftEvents } = run
  const source = validateGame(game)
  const { boxScore } = official
  const scope = envelope(game)
  validateFinalScore(expectedFinalScore)
  validateRecords(game, source, [draftEvents, reviewedEvents], [anchors])
  requireCondition(Object.entries(scope).every(([field, value]) => boxScore[field] === value) &&
    boxScore.runId === runId && boxScore.state === 'official' &&
    draftEvents.every(event => event.runId === runId && event.status === 'pending') &&
    reviewedEvents.every(event => event.runId === runId &&
      (event.status === 'excluded' || (event.status === 'confirmed' && completeShot(event)))),
  'ACCURACY_RUN_MISMATCH')
  const reviewRows = deriveBoxScore(game, {
    runId, revision: boxScore.revision, events: new Map(reviewedEvents.map(event => [event.eventId, event])),
  }).rows
  requireCondition(boxScore.rows.length === reviewRows.length &&
    scoreRowDifferences(boxScore.rows, reviewRows).length === 0, 'ACCURACY_REVIEW_MISMATCH')
  if (!reference) return {
    ...measurePostGameReview({ run, official, scoringPlays: reviewedEvents, activeReviewMs }),
    coverageBasis: 'certified review events', reference: null,
  }

  const { humanEvents, humanAnchors, basis } = reference
  requireCondition(['synthetic_fixture', 'human_stat_book'].includes(basis), 'ACCURACY_REFERENCE_BASIS_REQUIRED')
  const agreementReport = compareAccuracy({ game, draftEvents, draftAnchors: anchors, humanEvents, humanAnchors })
  requireCondition(humanEvents.every(event => event.status === 'excluded' ||
    (event.status === 'confirmed' && completeShot(event))), 'ACCURACY_REFERENCE_INCOMPLETE')
  const referenceRows = deriveBoxScore(game, {
    runId, revision: 0, events: new Map(humanEvents.map(event => [event.eventId, event])),
  }).rows
  const differences = scoreRowDifferences(boxScore.rows, referenceRows)
  return { ...measurePostGameReview({ run, official, scoringPlays: humanEvents, activeReviewMs }),
    coverageBasis: basis, reference: {
    basis, ...agreementReport, exactAfterReview: { exact: differences.length === 0, differences },
    },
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
  if (args.length === 2 && args[0] === '--post-game') {
    const input = JSON.parse(await readFile(args[1], 'utf8'))
    console.log(JSON.stringify(gradePostGame(input), null, 2))
    return
  }
  if (args.length !== 1 || args[0] === '--help') {
    console.log('Usage: node engage/video-stats/accuracy.mjs --synthetic | <comparison.json>')
    console.log('       node engage/video-stats/accuracy.mjs --post-game <graded-review-input.json>')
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
