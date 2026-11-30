import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const pipeline = resolve(process.argv[2], 'engage/video-stats')
const fromPipeline = name => import(pathToFileURL(resolve(pipeline, name)))
const { game, scope, scorekeeper } = await fromPipeline('fixture.mjs')
const { createScorekeeper } = await fromPipeline('round11-scorekeeper/scorekeeper.mjs')
const proofCode = resolve(pipeline, 'round11-autonomy/prove.mjs')
const { events } = JSON.parse(execFileSync(process.execPath, [proofCode], { encoding: 'utf8' }))
const service = createScorekeeper({
  game, draftEvents: events,
  teamNames: { [game.homeTeamId]: 'Synthetic Home', [game.awayTeamId]: 'Synthetic Guest' },
  canScorekeep: (actor, owner) => actor.grants.some(grant => grant.organizationId === owner.organizationId &&
    grant.teamId === owner.teamId && grant.permissions.includes('scorekeep')),
})
service.command(scorekeeper, scope, { type: 'setup', home: { teamId: game.homeTeamId, color: '#1a1a1a' },
  guest: { teamId: game.awayTeamId, color: '#fffafa' } })
const counted = events.find(event => event.outcome === 'COUNTED' && event.side === 'away' && event.playerId === 'a1')
const { reconciliation, labels } = service.command(scorekeeper, scope,
  { type: 'score', mediaMs: counted.mediaMs, teamId: game.awayTeamId, value: counted.value, jerseyNumber: '00' })
const matched = reconciliation.find(row => row.draft?.eventId === counted.eventId)
const waived = reconciliation.find(row => row.draft?.outcome === 'WAVED OFF')
const indeterminate = reconciliation.find(row => row.draft?.value === 'INDETERMINATE')
assert.equal(matched.state, 'MATCHED')
assert.equal(waived.state, 'AI ONLY')
assert.equal(waived.reason, 'WAVED OFF')
assert.equal(waived.draft.physicalOutcome, 'made')
assert.equal(waived.draft.draftPoints, 0)
assert.equal(indeterminate.state, 'AI ONLY')
assert.equal(labels.at(-1).source, 'scorekeeper-confirmed')
console.log(JSON.stringify({ evidence: 'SYNTHETIC', importedAutonomyEvents: events.length,
  counted: { event: counted.eventId, value: counted.value, reconciliation: matched.state },
  wavedOff: { state: waived.state, physicalOutcome: waived.draft.physicalOutcome, points: waived.draft.draftPoints },
  indeterminate: indeterminate.state, labelSource: labels.at(-1).source }))
