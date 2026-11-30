import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fixtureOutput, scorekeeper } from '../fixture.mjs'
import { MANUAL_ENTRY } from '../round12-manual-entry/manual-entry.mjs'
import { aggregateSeason, confirmedVideoResult } from '../round12-manual-entry/season.mjs'
import { fixture, previewScope, syntheticSession } from '../round12-manual-entry/synthetic-session.mjs'

const extension = JSON.parse(await readFile(new URL('synthetic-manual-extension.json', import.meta.url)))
const canonical = process.argv[2] ?? fileURLToPath(new URL('../round12-e2e', import.meta.url))
const [run, certifiedBytes] = await Promise.all([
  readFile(resolve(canonical, 'run.json'), 'utf8').then(JSON.parse),
  readFile(resolve(canonical, 'confirmed-box-score.json')),
])
const mediaDigest = run.game.sources.find(source => source.sourceId === run.game.statsSourceId).digest
assert.equal(run.game.gameId, 'r2-full-synthetic-game')
assert.equal(mediaDigest, 'deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd')
const { boxScore } = JSON.parse(certifiedBytes)
const canonicalResult = confirmedVideoResult(run.game, boxScore, 'AI-confirmed')
const existing = fixtureOutput()
assert.equal(existing.game.gameId, extension.certifiedScorekeeperGameId)
assert.equal(existing.official.boxScore.certifiedBy, scorekeeper.id)
assert.equal(existing.reviewed.audit.at(-1).action, 'certify')
assert.equal(existing.reviewed.audit.at(-1).coverageReviewed, true)
const keeperResult = confirmedVideoResult(existing.game, existing.official.boxScore, 'scorekeeper-confirmed')

const assignments = { ...fixture.roleAssignments, ...extension.roleAssignments }
let index = 0
const service = syntheticSession({ roleAssignments: id => assignments[id] ?? [],
  now: () => fixture.recordedAt[index++] })
const adminScope = { ...previewScope, gameId: fixture.games[1].gameId }
const parentScope = { ...previewScope, gameId: fixture.games[2].gameId }
const { submission, correction } = fixture
const parentTeam = fixture.games[2].ownerTeamId
assert.deepEqual(Object.entries(assignments).flatMap(([actor, grants]) => grants
  .filter(grant => grant.teamId === parentTeam && ['administrator', 'coach'].includes(grant.role))
  .map(grant => [actor, grant.role])), [['parentAdmin', 'administrator']])
const cases = [
  ['player', 'FORBIDDEN_ROLE'], ['parent', 'FORBIDDEN_ROLE'],
  ['opponentCoach', 'FORBIDDEN_TEAM_SCOPE'], ['opponentAdmin', 'FORBIDDEN_TEAM_SCOPE'],
  ['otherOrgAdmin', 'FORBIDDEN_TEAM_SCOPE'],
]
const denied = []
for (const [id, code] of cases) {
  assert.throws(() => service.read(id, previewScope), { code })
  assert.throws(() => service.write(id, previewScope, submission), { code })
  denied.push({ id, grant: assignments[id][0], readDenied: code, writeDenied: code })
}
assert.equal(service.read('coach', previewScope).record, null)
const original = service.write('coach', previewScope, submission).record
const submitted = [original, service.write('admin', adminScope, submission).record,
  service.write('parentAdmin', parentScope, submission).record]
const score = result => result.rows.filter(row => row.kind === 'team').map(row => row.points)
for (const [position, role, expectedId] of [[0, 'coach', 'coach'], [1, 'administrator', 'admin'],
  [2, 'administrator', 'parentAdmin']]) {
  const record = submitted[position]
  assert.equal(record.state, 'official')
  assert.equal(record.provenance, MANUAL_ENTRY)
  assert.equal(record.noVideo.status, 'NO_VIDEO')
  assert.equal(record.history[0].actorRole, role)
  assert.equal(record.history[0].actorId, expectedId)
  assert.deepEqual(score(record), [9, 4])
  assert.deepEqual(record.rows.filter(row => row.kind === 'player').map(row => [row.side, row.jerseyNumber, row.playerId]),
    [['home', '11', 'h1'], ['home', '27', 'h2'], ['away', '11', 'a1']])
}
for (const [id, code] of cases) assert.throws(() => service.write(id, previewScope, correction), { code })
assert.deepEqual(service.read('coach', previewScope).record, original)
const corrected = service.write('admin', previewScope, correction).record
assert.equal(corrected.history.length, 2)
assert.equal(corrected.history[1].correctsEntryId, corrected.history[0].entryId)
assert.deepEqual(corrected.history[0], original.history[0])
assert.equal(corrected.history[1].actorRole, 'administrator')
assert.deepEqual(score(corrected), [8, 4])
assert.deepEqual(service.write('admin', previewScope, correction).record, corrected)

const seasonOptions = { organizationId: previewScope.organizationId, seasonId: 'synthetic-2026' }
const twoGames = aggregateSeason({ ...seasonOptions, results: [canonicalResult, corrected] })
assert.deepEqual(twoGames.teams.map(team => team.totals.points), [24, 8])
const threeGames = aggregateSeason({ ...seasonOptions, results: [canonicalResult, keeperResult, corrected] })
assert.deepEqual(threeGames.teams.map(team => team.totals.points), [28, 9])
assert.deepEqual(threeGames.provenance, ['AI-confirmed', 'scorekeeper-confirmed', MANUAL_ENTRY])
assert.deepEqual(threeGames.players.find(player => player.playerId === 'a1').byGame.map(game => [game.provenance, game.points]),
  [['AI-confirmed', 4], ['scorekeeper-confirmed', 1], [MANUAL_ENTRY, 4]])
assert.throws(() => aggregateSeason({ ...seasonOptions, results: [canonicalResult, corrected, original] }),
  { code: 'MULTIPLE_OFFICIAL_RESULTS_FOR_GAME' })
console.log(JSON.stringify({ evidence: extension.evidence, productDirection: fixture.productDirection, denied,
  deniedCorrectionsLeftRevision: original.revision, submitted: submitted.map(record => ({
    gameId: record.gameId, provenance: record.provenance, ownerTeamId: record.ownerTeamId,
    score: score(record), actorId: record.history[0].actorId, actorRole: record.history[0].actorRole,
    roster: record.rows.filter(row => row.kind === 'player').map(row => [row.side, row.jerseyNumber, row.playerId]),
  })), corrected: { score: score(corrected), history: corrected.history },
  canonical: { gameId: run.game.gameId, mediaDigest, boxScoreSha256: createHash('sha256').update(certifiedBytes).digest('hex'),
    certifiedBy: boxScore.certifiedBy, score: score(canonicalResult) },
  keeper: { gameId: existing.game.gameId, certifiedBy: existing.official.boxScore.certifiedBy,
    auditActions: existing.reviewed.audit.map(entry => entry.action), score: score(keeperResult) },
  twoGames, threeGames, duplicateOfficialGame: 'MULTIPLE_OFFICIAL_RESULTS_FOR_GAME' }, null, 2))
