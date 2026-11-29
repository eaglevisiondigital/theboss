import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { envelope, requireCondition, validateAnchor, validateEvent, validateGame } from './contracts.mjs'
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
function compare(draft, human, matches) {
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
  return agreement(draft.length, human.length, draftByHuman.size)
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
  const validAttempts = events => events.filter(event => event.status !== 'excluded')
  const draft = validAttempts(draftEvents)
  const human = validAttempts(humanEvents)
  const made = events => events.filter(event => event.outcome === 'made')
  const shotMatches = (candidate, reference) => Math.abs(candidate.mediaMs - reference.mediaMs) <= shotToleranceMs &&
    candidate.side === reference.side && candidate.value === reference.value
  const anchorMatches = (candidate, reference) =>
    Math.abs(candidate.mediaMs - reference.mediaMs) <= anchorToleranceMs &&
    candidate.period === reference.period &&
    Math.abs(candidate.clockRemainingMs - reference.clockRemainingMs) <= clockToleranceMs &&
    candidate.homeScore === reference.homeScore && candidate.awayScore === reference.awayScore
  return {
    ...envelope(game),
    sourceId: source.sourceId,
    tolerancesMs: { shot: shotToleranceMs, anchor: anchorToleranceMs, clock: clockToleranceMs },
    attempts: compare(draft, human, shotMatches),
    makes: compare(made(draft), made(human), shotMatches),
    scoreSync: compare(draftAnchors, humanAnchors, anchorMatches),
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
