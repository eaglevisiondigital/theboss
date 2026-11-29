import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { deriveBoxScore } from '../box-score.mjs'
import { game as fixtureGame, scorekeeper } from '../fixture.mjs'
import { createLocalReviewHost } from '../review-host.mjs'
import { detectDraftShotsFromVideo } from '../shot-video.mjs'
import { renderSyntheticJerseyVideo, renderSyntheticShotVideo, syntheticShotVideoOptions } from '../shot-preview-fixture.mjs'

const destination = resolve(process.argv[2])
const canonicalPath = resolve(process.argv[3])
await mkdir(destination, { recursive: true })
const directory = await mkdtemp(join(tmpdir(), 'boss-shots-acceptance-'))
const playwright = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const { chromium } = playwright.default ?? playwright
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox'],
})
const editor = { username: 'owning-scorekeeper', password: 'preview-only', actor: scorekeeper }
const wrongTeam = {
  username: 'away-scorekeeper', password: 'preview-only',
  actor: { ...scorekeeper, id: 'wrong-team', grants: scorekeeper.grants.map(grant => ({
    ...grant, teamId: fixtureGame.awayTeamId,
  })) },
}
const credentials = ({ username, password }) => ({ username, password })
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const syntheticPath = join(directory, 'synthetic-court.mp4')
const opticalPath = join(directory, 'synthetic-possession.mp4')
const noPossessionPath = join(directory, 'synthetic-proximity.mp4')
const longOcclusionPath = join(directory, 'synthetic-long-occlusion.mp4')
const { resolveRelease, ...calibration } = syntheticShotVideoOptions()

async function gameWithVideo(path) {
  const game = structuredClone(fixtureGame)
  game.gameId = 'synthetic-shots-preview'
  game.sources.find(source => source.sourceId === game.statsSourceId).digest = digest(await readFile(path))
  return game
}

function log(name, result) {
  process.stdout.write(JSON.stringify({ check: name, ...result }) + '\n')
}

async function withPreview(run, mediaPath, check) {
  const draftBoxScore = deriveBoxScore(run.game, {
    runId: run.runId, revision: 1, events: new Map(run.draftEvents.map(event => [event.eventId, event])),
  })
  const { server, endpoint } = await createLocalReviewHost({
    run, draftBoxScore, mediaPath, principals: [editor, wrongTeam],
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  const page = await browser.newPage({
    viewport: { width: 1340, height: 1120 },
    httpCredentials: credentials(editor),
  })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  try {
    await page.goto(base)
    await page.locator('button[data-event-id]').first().waitFor()
    await page.waitForFunction(() => document.querySelector('#video').readyState >= 2)
    await check(page, base + endpoint)
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
    server.close()
    server.closeAllConnections()
    await once(server, 'close')
  }
}

try {
  await renderSyntheticShotVideo(fixtureGame, syntheticPath)
  const playerCalibration = await renderSyntheticJerseyVideo(syntheticPath, opticalPath, { hideBallBetween: [4.79, 4.81] })
  await renderSyntheticJerseyVideo(syntheticPath, noPossessionPath, { possession: false })
  await renderSyntheticJerseyVideo(syntheticPath, longOcclusionPath, { hideBallBetween: [4.69, 4.91] })
  const canonical = JSON.parse(await readFile(new URL('../r4-e2e/records/run.json', import.meta.url), 'utf8'))
  const canonicalDigest = digest(await readFile(canonicalPath))
  assert.equal(canonicalDigest, 'deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd')
  const footageOnly = await detectDraftShotsFromVideo({ game: canonical.game, runId: canonical.runId,
    path: canonicalPath, playerCalibration, motionRegion: { x: 0, y: 80, width: 640, height: 280 }, ...calibration })
  assert.equal(footageOnly.length, 16)
  assert.ok(footageOnly.every(event => event.playerId === null && event.confidence.player === 0))
  const motion = footageOnly.find(event => event.mediaMs === 31000)
  assert.equal(motion.outcome, 'made')
  assert.equal(motion.side, null)
  assert.ok(motion.flags.includes('unresolved_shooter'))
  log('canonical footage-only rerun', { fixture: 'SYNTHETIC', sha256: canonicalDigest,
    arcs: footageOnly.length, namedShooters: 0, motionShot: { mediaMs: motion.mediaMs, side: motion.side,
      playerId: motion.playerId, playerConfidence: motion.confidence.player, flags: motion.flags } })
  const opticalGame = await gameWithVideo(opticalPath)
  const runId = 'r6-shots-optical'
  const detect = (game, path) => detectDraftShotsFromVideo({ game, runId, path, playerCalibration, ...calibration })
  const draftEvents = await detect(opticalGame, opticalPath)
  const named = draftEvents.find(event => event.mediaMs === 5000)
  assert.equal(named.playerId, 'a1')
  assert.equal(named.confidence.player, 0.65)
  const nearOnly = (await detect(await gameWithVideo(noPossessionPath), noPossessionPath))
    .find(event => event.mediaMs === 5000)
  assert.equal(nearOnly.playerId, null)
  assert.equal(nearOnly.confidence.player, 0)

  const longOcclusion = (await detect(await gameWithVideo(longOcclusionPath), longOcclusionPath))
    .find(event => event.mediaMs === 5000)
  assert.equal(longOcclusion.playerId, null)
  assert.equal(longOcclusion.confidence.player, 0)

  const collision = structuredClone(opticalGame)
  const [stats, watch] = collision.sources
  watch.digest = stats.digest
  await assert.rejects(() => detect(collision, '/unopened.mp4'), { code: 'WATCH_STATS_SOURCE_COLLISION' })
  const unqualified = structuredClone(opticalGame)
  unqualified.sources[0].qualifiedFixedView = false
  await assert.rejects(() => detect(unqualified, '/unopened.mp4'), { code: 'STATS_SOURCE_REQUIRED' })
  const opticalRun = { game: opticalGame, runId, anchors: [], draftEvents,
    expectedFinalScore: { home: 0, away: 0 } }
  await assert.rejects(() => withPreview(opticalRun, syntheticPath, () => assert.fail()),
    { code: 'STATS_MEDIA_DIGEST_MISMATCH' })
  await withPreview(opticalRun, opticalPath, async (page, endpoint) => {
    const response = await page.request.get(endpoint)
    assert.equal(response.status(), 200)
    const state = await response.json()
    assert.equal(state.game.gameId, opticalGame.gameId)
    assert.equal(state.game.statsSourceId, 'stats-1')
    assert.ok(state.game.sources.some(source => source.purpose === 'watch' && source.sourceId === 'watch-1'))
    const media = await page.request.get(endpoint + '/media')
    assert.equal(media.status(), 200)
    assert.equal(digest(await media.body()), state.game.sources[0].digest)
    assert.equal(new URL(state.media, endpoint).href, endpoint + '/media')
    const activeDigest = await page.locator('#video').evaluate(async video => {
      const bytes = await (await fetch(video.currentSrc)).arrayBuffer()
      const hash = await crypto.subtle.digest('SHA-256', bytes)
      return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
    })
    assert.equal(activeDigest, state.game.sources[0].digest)
    const headers = { Authorization: 'Basic ' + Buffer.from(wrongTeam.username + ':' + wrongTeam.password).toString('base64') }
    const denial = await fetch(endpoint + '/media', { headers })
    assert.equal(denial.status, 403)
    assert.deepEqual(await denial.json(), { code: 'FORBIDDEN' })
    await page.screenshot({ path: join(destination, 'qualified-stats-source.png') })
    log('qualified-stats-source.png', { fixture: 'SYNTHETIC', verdict: 'PASS', source: 'stats-1',
      separateWatch: 'watch-1', mediaSha256: state.game.sources[0].digest, owningScorekeeperHttp: 200,
      wrongTeamHttp: denial.status, collision: 'WATCH_STATS_SOURCE_COLLISION',
      unqualified: 'STATS_SOURCE_REQUIRED', wrongBytes: 'STATS_MEDIA_DIGEST_MISMATCH' })

    const button = page.locator('[data-event-id="' + named.eventId + '"]')
    await button.click()
    await page.waitForFunction(time => {
      const video = document.querySelector('#video')
      return !video.seeking && video.readyState === 4 && Math.abs(video.currentTime * 1000 - time) < 100
    }, named.mediaMs)
    assert.match(await button.innerText(), /#00 Demo Away One/)
    assert.equal(await page.locator('[name="playerId"]').inputValue(), 'a1')
    await page.screenshot({ path: join(destination, 'unique-tracked-shooter.png') })
    log('unique-tracked-shooter.png', { fixture: 'SYNTHETIC', verdict: 'PASS', mediaMs: named.mediaMs,
      playerId: named.playerId, playerConfidence: named.confidence.player, briefOcclusionSeconds: [4.79, 4.81],
      sameJerseyNearBallWithoutPossession: nearOnly.playerId, longOcclusion: longOcclusion.playerId })
  })

  const game = await gameWithVideo(syntheticPath)
  const ambiguousRunId = 'r6-shots-ambiguous'
  const [ambiguous] = await detectDraftShotsFromVideo({
    game, path: syntheticPath, runId: ambiguousRunId, ...calibration, resolveRelease,
  })
  assert.equal(ambiguous.playerId, null)
  assert.ok(ambiguous.flags.includes('ambiguous_jersey'))
  await withPreview({ game, runId: ambiguousRunId, expectedFinalScore: { home: 2, away: 0 }, anchors: [],
    draftEvents: [ambiguous] }, syntheticPath, async (page, endpoint) => {
    await page.locator('[data-event-id="' + ambiguous.eventId + '"]').click()
    await page.locator('#confirm').click()
    await page.locator('#message').filter({ hasText: /player or team-only/i }).waitFor()
    assert.equal(await page.locator('[name="playerId"]').inputValue(), '')
    await page.locator('[name="teamOnly"]').check()
    await page.locator('[name="reason"]').fill('Duplicate roster jersey 07. Team and made shot verified.')
    await page.locator('#save').click()
    await page.locator('#message').filter({ hasText: /correction/i }).waitFor()
    await page.locator('#confirm').click()
    await page.locator('#message').filter({ hasText: /confirm/i }).waitFor()
    await page.locator('#coverage').check()
    await page.locator('#certify').click()
    await page.locator('#certification-status').filter({ hasText: /certified/i }).waitFor()
    const official = await (await page.request.get(endpoint + '/official')).json()
    const unattributed = official.boxScore.rows.find(row => row.kind === 'unattributed')
    assert.equal(unattributed.playerId, null)
    assert.equal(unattributed.points, 2)
    assert.match(await page.locator('[data-kind="unattributed"]').innerText(), /Home · Unattributed/)
    await page.waitForFunction(() => {
      const video = document.querySelector('#video')
      return !video.seeking && video.readyState === 4
    })
    await page.screenshot({ path: join(destination, 'ambiguous-jersey-unattributed.png'), fullPage: true })
    log('ambiguous-jersey-unattributed.png', { fixture: 'SYNTHETIC', verdict: 'PASS',
      mediaMs: ambiguous.mediaMs, flags: ambiguous.flags, draftPlayerId: ambiguous.playerId,
      certifiedPlayerId: unattributed.playerId, certifiedUnattributedPoints: unattributed.points,
      certifiedRevision: official.boxScore.revision })
  })
} finally {
  await browser.close()
  await rm(directory, { recursive: true, force: true })
}
