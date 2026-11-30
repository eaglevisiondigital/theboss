import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const [kind, artifactDirectory, outputPath, bookPath] = process.argv.slice(2)
const scheduled = kind === 'synthetic-scheduled'
if (!['real', 'synthetic', 'synthetic-scheduled'].includes(kind) || !artifactDirectory || !outputPath ||
    (kind === 'real' || scheduled) !== Boolean(bookPath)) {
  throw new Error('Usage: node build-grade-input.mjs real <artifacts> <output.json> <independent-book.json>\n' +
    '       node build-grade-input.mjs synthetic <artifacts> <output.json>\n' +
    '       node build-grade-input.mjs synthetic-scheduled <artifacts> <output.json> <authored-fixture-truth.json>')
}

const readPath = async path => JSON.parse(await readFile(path, 'utf8'))
const read = name => readPath(join(artifactDirectory, name + '.json'))
const [run, official, reviewedEvents, timing] = await Promise.all([
  read('run'), read('confirmed-box-score'), read('reviewed-events'), read('reviewer-action-log'),
])
const { activeReviewMs } = timing
if (!Number.isSafeInteger(activeReviewMs) || activeReviewMs < 0) {
  throw new Error('Record activeReviewMs as measured whole milliseconds.')
}

let reference
if (kind === 'real') {
  reference = await readPath(bookPath)
  if (reference.basis !== 'human_stat_book' || !reference.humanEvents?.length ||
      !reference.humanAnchors?.length || timing.timingBasis !== 'active_human_review') {
    throw new Error('Real grading requires an independently transcribed event and score-anchor book and active human timing.')
  }
} else {
  const humanEvents = reviewedEvents.filter(event => event.status === 'confirmed')
    .sort((a, b) => a.mediaMs - b.mediaMs)
    .map((event, index) => ({ ...event, eventId: 'synthetic-book-' + (index + 1), anchorRefs: [] }))
  const scores = { home: 0, away: 0 }
  const humanAnchors = []
  for (const event of humanEvents) {
    if (event.outcome === 'made') scores[event.side] += event.value
    if (event.period === null || event.clockRemainingMs === null) continue
    const { schemaVersion, organizationId, gameId, sourceId, mediaMs, period, clockRemainingMs } = event
    humanAnchors.push({ schemaVersion, organizationId, gameId, sourceId, mediaMs, period,
      clockRemainingMs, anchorId: 'synthetic-book-anchor-' + humanAnchors.length,
      homeScore: scores.home, awayScore: scores.away, provenance: 'manual', confidence: 1 })
  }
  const certifiedPoints = Object.fromEntries(official.boxScore.rows.filter(row => row.kind === 'team')
    .map(row => [row.side, row.points]))
  if (scores.home !== certifiedPoints.home || scores.away !== certifiedPoints.away || !humanAnchors.length) {
    throw new Error('Synthetic scoring ledger must reconcile to the certified line and provide timestamped anchors.')
  }
  let referenceAnchors = humanAnchors
  if (scheduled) {
    const authored = JSON.parse(await readFile(bookPath, 'utf8')).humanAnchors
    if (!Array.isArray(authored) || authored.length === 0) {
      throw new Error('Scheduled grading requires the fixture-authored scoreboard anchors.')
    }
    const ends = new Map(authored.map(anchor => [anchor.period, anchor]))
    const certifiedPeriodEnds = new Map(humanAnchors.map(anchor => [anchor.period, anchor]))
    const sameScores = (a, b) => a && a.homeScore === b.homeScore && a.awayScore === b.awayScore
    if (authored.some(anchor => anchor.organizationId !== run.game.organizationId ||
         anchor.gameId !== run.game.gameId || anchor.sourceId !== run.game.statsSourceId) ||
        ends.size !== certifiedPeriodEnds.size ||
        [...ends].some(([period, anchor]) => !sameScores(certifiedPeriodEnds.get(period), anchor))) {
      throw new Error('The authored anchor scope and period-end scores must agree with the certified ledger.')
    }
    referenceAnchors = authored
  }
  reference = { basis: 'synthetic_fixture', humanEvents, humanAnchors: referenceAnchors }
}

await writeFile(outputPath, JSON.stringify({ run, official, reviewedEvents, activeReviewMs, reference }, null, 2) + '\n',
  { flag: 'wx', mode: 0o600 })
console.log(kind === 'real' ? 'Human-stat-book grading input assembled' :
  'SYNTHETIC-VS-SYNTHETIC grading input assembled' +
    (scheduled ? ' using certified events and fixture-authored scheduled anchors' : ''))
