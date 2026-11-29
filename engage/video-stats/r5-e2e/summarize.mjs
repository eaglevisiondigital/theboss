import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const [output] = process.argv.slice(2)
const read = async name => JSON.parse(await readFile(join(output, name + '.json'), 'utf8'))
const [run, reviewed, grade, fixture] = await Promise.all([
  read('run'), read('reviewed-events'), read('accuracy-without-reference'), read('accuracy'),
])
const confirmed = reviewed.filter(event => event.status === 'confirmed')
const facts = ({ mediaMs, period, clockRemainingMs, side, playerId, value, outcome }) =>
  ({ mediaMs, period, clockRemainingMs, side, playerId, value, outcome })
const key = event => JSON.stringify(facts(event))
const pending = [...confirmed]
const draftOnly = []
const equivalentReplacements = []
for (const event of run.draftEvents) {
  const match = pending.findIndex(candidate => key(candidate) === key(event))
  if (match < 0) {
    draftOnly.push({ eventId: event.eventId, ...facts(event) })
    continue
  }
  const [replacement] = pending.splice(match, 1)
  if (event.eventId !== replacement.eventId) {
    equivalentReplacements.push({
      draftEventId: event.eventId,
      certifiedEventId: replacement.eventId,
      ...facts(event),
    })
  }
}
const unattributed = grade.unattributedEvents.events.map(event => ({
  ...event, origin: run.draftEvents.find(row => row.eventId === event.eventId).origin,
}))
const { count, min, median, max } = grade.ocrConfidence
console.log(JSON.stringify({
  evidence: 'SYNTHETIC',
  scores: grade.scoreReconciliation,
  coverage: grade.scoringCoverage,
  ocr: {
    confidence: { count, min, median, max },
    generatedAnchorMatches: fixture.reference.scoreSync.matched,
    generatedAnchorCount: fixture.reference.scoreSync.humanCount,
  },
  unattributed,
  activeReviewMs: grade.activeReviewMs,
  draftOnly,
  certifiedOnly: pending.map(event => ({ eventId: event.eventId, ...facts(event) })),
  equivalentReplacements,
}, null, 2))
