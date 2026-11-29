import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const [kind, artifactDirectory, outputPath, bookPath] = process.argv.slice(2)
if (!['real', 'synthetic'].includes(kind) || !artifactDirectory || !outputPath ||
    (kind === 'real') !== Boolean(bookPath)) {
  throw new Error('Usage: node build-grade-input.mjs real <artifacts> <output.json> <independent-book.json>\n' +
    '       node build-grade-input.mjs synthetic <artifacts> <output.json>')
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
  reference = { basis: 'synthetic_fixture', humanEvents, humanAnchors }
}

await writeFile(outputPath, JSON.stringify({ run, official, reviewedEvents, activeReviewMs, reference }, null, 2) + '\n',
  { flag: 'wx', mode: 0o600 })
console.log(kind === 'synthetic' ? 'SYNTHETIC-VS-SYNTHETIC grading input assembled' : 'Human-stat-book grading input assembled')
