import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { envelope } from '../contracts.mjs'
import { createManualEntry, createMemoryJournal, MANUAL_ENTRY } from './manual-entry.mjs'
import { aggregateSeason, confirmedVideoResult } from './season.mjs'
import { fixture, previewScope, syntheticSession } from './synthetic-session.mjs'

const scope = index => envelope({ ...fixture.gameTemplate, ...fixture.games[index] })
const journal = createMemoryJournal()
let eventIndex = 0
const service = syntheticSession({ journal, now: () => fixture.recordedAt[eventIndex++] })
const { submission, correction } = fixture
const denied = []

function rejects(test, code, action) {
  assert.throws(action, { code })
  denied.push({ test, denied: code })
}

const { record: original } = service.write('coach', previewScope, submission)
const { record: admin } = service.write('admin', scope(1), submission)
const { record: parentAdmin } = service.write('parentAdmin', scope(2), submission)
const { record: corrected } = service.write('admin', previewScope, correction)
assert.equal(original.history[0].actorRole, 'coach')
assert.equal(admin.history[0].actorRole, 'administrator')
assert.deepEqual([parentAdmin.ownerTeamId, parentAdmin.history[0].actorRole], ['parent-team', 'administrator'])
assert.equal(corrected.history[1].correctsEntryId, original.history[0].entryId)
assert.equal(corrected.history[1].actorRole, 'administrator')
assert.equal(original.rows.find(row => row.playerId === 'h1').points, 9)
assert.equal(corrected.rows.find(row => row.playerId === 'h1').points, 8)
assert.equal(corrected.rows.find(row => row.playerId === 'a1').points, 4)
assert.equal(Object.hasOwn(corrected.rows.find(row => row.playerId === 'a1'), 'fouls'), false)
assert.deepEqual(syntheticSession({ journal }).read('coach', previewScope).record, corrected)
assert.deepEqual(service.write('admin', previewScope, correction).record, corrected)

rejects('player', 'FORBIDDEN_ROLE', () => service.write('player', previewScope, submission))
rejects('unlisted parent on coached team', 'FORBIDDEN_ROLE', () => service.write('parent', previewScope, submission))
rejects('opposing coach', 'FORBIDDEN_TEAM_SCOPE', () => service.write('opponentCoach', previewScope, submission))
rejects('unlisted parent self-claim', 'FORBIDDEN_ROLE', () =>
  service.write('parent', previewScope, { ...submission, role: 'administrator', parentAdmin: true }))
rejects('authorized scorekeeper with no manual role', 'FORBIDDEN_ROLE', () =>
  service.write('scorekeeper', previewScope, submission))
rejects('administrator from different organization', 'FORBIDDEN_TEAM_SCOPE', () =>
  service.write('otherOrgAdmin', previewScope, submission))
rejects('unscoped record access', 'FORBIDDEN_TEAM_SCOPE', () => service.read('opponentCoach', previewScope))
rejects('existing inaccessible video', 'NO_VIDEO_REQUIRED', () => service.write('coach', scope(3), submission))
rejects('existing unqualified video', 'NO_VIDEO_REQUIRED', () => service.write('coach', scope(4), submission))
rejects('stale correction revision', 'STALE_MANUAL_ENTRY_REVISION', () =>
  service.write('coach', previewScope, { ...correction, commandId: 'stale' }))
rejects('correction of superseded line', 'CORRECTION_TARGET_NOT_ACTIVE', () =>
  service.write('coach', previewScope, { ...correction, commandId: 'superseded', expectedRevision: 2 }))
rejects('free-text player identity', 'JERSEY_NUMBER_UNRESOLVED', () =>
  syntheticSession().write('coach', previewScope, { ...submission, lines: [{ ...submission.lines[0], jerseyNumber: 'Name' }] }))
rejects('empty manual submission', 'BOTH_TEAM_STAT_LINES_REQUIRED', () =>
  syntheticSession().write('coach', previewScope, { ...submission, lines: [] }))
rejects('single-team manual submission', 'BOTH_TEAM_STAT_LINES_REQUIRED', () =>
  syntheticSession().write('coach', previewScope, { ...submission, lines: submission.lines.slice(0, 1) }))
const afterGameChange = createManualEntry({
  journal,
  lookupGame: () => ({ ...fixture.gameTemplate, ...fixture.games[0], gameRevision: 2 }),
  roleAssignments: id => fixture.roleAssignments[id] ?? [],
})
rejects('previous record after a game revision change', 'STALE_GAME_BINDING', () =>
  afterGameChange.read('coach', previewScope))
rejects('command ID reused with changed payload', 'MANUAL_COMMAND_ID_REUSED', () =>
  service.write('admin', previewScope, { ...correction, reason: 'Other reason' }))

const sourceDirectory = process.argv[2] ?? fileURLToPath(new URL('../round11-e2e/', import.meta.url))
const videoRun = JSON.parse(readFileSync(resolve(sourceDirectory, 'run.json'), 'utf8'))
const videoFile = readFileSync(resolve(sourceDirectory, 'confirmed-box-score.json'))
const { boxScore } = JSON.parse(videoFile)
const mediaDigest = 'deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd'
assert.equal(videoRun.game.sources.find(source => source.sourceId === videoRun.game.statsSourceId).digest, mediaDigest)
assert.equal(videoRun.game.gameId, 'r2-full-synthetic-game')
assert.deepEqual(boxScore.rows.filter(row => row.kind === 'team').map(row => row.points), [16, 4])
const video = confirmedVideoResult(videoRun.game, boxScore, 'AI-confirmed')
const seasonInput = { organizationId: 'demo-org', seasonId: 'synthetic-2026', results: [video, corrected] }
const season = aggregateSeason(seasonInput)
assert.deepEqual(season.provenance, ['AI-confirmed', MANUAL_ENTRY])
assert.deepEqual(season.teams.map(team => team.totals.points), [24, 8])
assert.deepEqual(season.players.find(player => player.playerId === 'a1').byGame.map(game => game.provenance),
  ['AI-confirmed', MANUAL_ENTRY])
assert.equal(season.players.find(player => player.playerId === 'a1').totals.points, 8)
assert.equal(confirmedVideoResult(videoRun.game, boxScore, 'scorekeeper-confirmed').provenance, 'scorekeeper-confirmed')
rejects('same official game input repeated', 'MULTIPLE_OFFICIAL_RESULTS_FOR_GAME', () =>
  aggregateSeason({ ...seasonInput, results: [video, corrected, original] }))

console.log(JSON.stringify({
  evidence: 'SYNTHETIC', productDirection: fixture.productDirection, provenance: MANUAL_ENTRY,
  confirmedVideo: {
    gameId: video.gameId, provenance: video.provenance, mediaDigest,
    certifiedRecordSha256: createHash('sha256').update(videoFile).digest('hex'),
  },
  submitted: [original, admin, parentAdmin].map(record => ({
    gameId: record.gameId, ownerTeamId: record.ownerTeamId, state: record.state,
    provenance: record.provenance, noVideo: record.noVideo,
    actorId: record.history[0].actorId, actorRole: record.history[0].actorRole,
    score: record.rows.filter(row => row.kind === 'team').map(row => row.points),
  })),
  corrected: {
    score: corrected.rows.filter(row => row.kind === 'team').map(row => row.points),
    history: corrected.history,
    replayPreservedHistory: true,
    sameCommandDidNotAppend: true,
  },
  denied, season,
}, null, 2))
