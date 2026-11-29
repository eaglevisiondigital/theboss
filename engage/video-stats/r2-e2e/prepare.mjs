import { execFile } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const [checkout, destination] = process.argv.slice(2)
const modules = pathToFileURL(resolve(checkout, 'engage/video-stats') + '/')
const load = name => import(new URL(name + '.mjs', modules))
const { game: baseline, scorekeeper } = await load('fixture')
const { envelope } = await load('contracts')
const { createVideoIngest } = await load('ingest')
const { createLocalUploadStore } = await load('ingest-adapters')
const { renderSyntheticShotVideo, syntheticShotVideoOptions } = await load('shot-preview-fixture')
const { SCOREBOARD_REGIONS } = await load('test-media-scoreboard')
const { deriveBoxScore } = await load('box-score')
const { processPostGame } = await load('post-game')
const execute = promisify(execFile)
const output = resolve(destination)
await mkdir(output, { recursive: true })
const court = join(output, 'single-quarter.mp4')
const video = join(output, 'synthetic-game.mp4')
const duration = 48000
const expectedFinalScore = { home: 16, away: 4 }
const runId = 'r2-full-synthetic'
const game = { ...structuredClone(baseline), gameId: 'r2-full-synthetic-game' }
const baselineStats = game.sources.find(source => source.purpose === 'stats')
baselineStats.segment = { startMs: 0, endMs: duration - 100 }
const scope = envelope(game)
const humanEvents = []
const humanAnchors = []
const filters = ['drawbox=x=0:y=0:w=500:h=70:c=white:t=fill']
const clockSeconds = [480, 432, 388, 342, 296, 246, 201, 153, 108, 64, 21, 0]

for (let quarter = 0; quarter < 4; quarter++) {
  const attempts = [
    ['home', null, 2, 'made'],
    ['away', 'a1', 3, 'missed'],
    ['away', 'a1', 1, 'made'],
    ['home', null, 2, 'made'],
  ]
  for (const [index, [side, playerId, value, outcome]] of attempts.entries()) {
    const mediaMs = 12000 * quarter + (index + 1) * 2000
    humanEvents.push({ ...scope, runId, sourceId: baselineStats.sourceId,
      eventId: 'truth-' + (humanEvents.length + 1), eventRevision: 1, mediaMs,
      period: quarter + 1, clockRemainingMs: clockSeconds[(index + 1) * 2] * 1000,
      playerId, side, value, outcome, status: 'confirmed', origin: 'reviewer',
      confidence: { detection: 1, player: Number(playerId !== null), value: 1, outcome: 1 },
      anchorRefs: [], flags: playerId ? [] : ['team_only'],
    })
  }
  for (const [second, clock] of clockSeconds.entries()) {
    const at = quarter * 12 + second
    // Score advances after the rendered ball has reached the cylinder.
    const home = quarter * 4 + (second >= 9 ? 4 : second >= 3 ? 2 : 0)
    const away = quarter + Number(second >= 7)
    humanAnchors.push({ ...scope, anchorId: 'truth-anchor-' + at,
      sourceId: baselineStats.sourceId, mediaMs: at * 1000, period: quarter + 1,
      clockRemainingMs: clock * 1000, homeScore: home, awayScore: away,
      provenance: 'manual', confidence: 1 })
    const clockText = `${Math.floor(clock / 60)}\\:${String(clock % 60).padStart(2, '0')}`
    for (const [index, value] of [quarter + 1, clockText, home, away].entries()) {
      const x = [29, 130, 320, 420][index]
      filters.push(`drawtext=font=DejaVu Sans:fontsize=48:fontcolor=black:x=${x}:y=12:` +
        `text='${value}':enable='gte(t,${at})*lt(t,${at + 1})'`)
    }
  }
}

await renderSyntheticShotVideo(baseline, court)
await execute('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-stream_loop', '3', '-i', court,
  '-t', '48', '-an', '-vf', filters.join(','), '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
  '-threads', '1', video])

let savedGame = { ...game, statsSourceId: null, sources: game.sources.filter(source => source.purpose === 'watch') }
const getGame = key => key.gameId === scope.gameId && key.organizationId === scope.organizationId
  ? structuredClone(savedGame) : null
const uploads = join(output, 'uploads')
const ingest = createVideoIngest({
  getGame,
  saveGame: (key, next, revision) => {
    if (getGame(key)?.gameRevision !== revision) return false
    savedGame = structuredClone(next)
    return true
  },
  canAttachVideo: (actor, owner) => actor.grants.some(grant =>
    grant.organizationId === owner.organizationId && grant.teamId === owner.teamId &&
    grant.permissions.includes('scorekeep')),
  storeUpload: createLocalUploadStore(uploads),
})
const shotCalibration = syntheticShotVideoOptions(game)
const resolveRelease = shotCalibration.resolveRelease
// Exercise the missed-event workflow by withholding the third-quarter free-throw hint.
shotCalibration.resolveRelease = observation => observation.mediaMs >= 30000 &&
  observation.mediaMs < 30800 ? undefined : resolveRelease(observation)
const input = {
  ingest, getGame, resolveMedia: source => join(uploads, source.locatorRef), actor: scorekeeper,
  request: { ...scope, expectedGameRevision: game.gameRevision, ownerTeamId: game.homeTeamId,
    sourceId: baselineStats.sourceId, upload: { bytes: await readFile(video), mimeType: 'video/mp4' },
    segment: baselineStats.segment, qualifiedFixedView: true },
  runId, expectedFinalScore, ocr: { regions: SCOREBOARD_REGIONS }, shots: shotCalibration,
}
const run = await processPostGame(input)
const draftBoxScore = deriveBoxScore(run.game, { runId, revision: 1, events: new Map(run.draftEvents.map(event => [event.eventId, event])) })
for (const [name, data] of Object.entries({ run, truth: { humanEvents, humanAnchors }, 'draft-box-score': draftBoxScore })) {
  await writeFile(join(output, name + '.json'), JSON.stringify(data, null, 2) + '\n')
}
console.log(JSON.stringify({ game: run.game.gameId, attempts: run.draftEvents.length, anchors: run.anchors.length }))
