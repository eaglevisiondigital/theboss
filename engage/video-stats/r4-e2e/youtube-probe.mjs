import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [checkout, output, origin] = process.argv.slice(2)
const directory = resolve(output)
const module = name => import(pathToFileURL(resolve(checkout, 'engage/video-stats', name + '.mjs')))
const { game: baseline, scorekeeper } = await module('fixture')
const { createPostGamePreviewHost, processPostGame } = await module('post-game')
const { createYouTubeVideoLookup } = await module('ingest-adapters')
const { syntheticShotVideoOptions } = await module('shot-preview-fixture')
const { SCOREBOARD_REGIONS } = await module('test-media-scoreboard')
const sampleId = process.env.BOSS_YOUTUBE_SAMPLE_ID ?? 'KQhC5yYb-7U'
const syntheticId = 'abcDEF12345'
const connectedChannel = 'synthetic-test-channel'
const initial = { ...baseline, gameId: 'r4-youtube-probe', statsSourceId: null,
  sources: baseline.sources.filter(source => source.purpose === 'watch') }
const store = await mkdtemp(join(tmpdir(), 'boss-r4-youtube-'))
const scope = { schemaVersion: initial.schemaVersion, organizationId: initial.organizationId, gameId: initial.gameId }
const segment = { startMs: 0, endMs: 47900 }
const fixtureLookup = async id => {
  assert.equal(id, syntheticId)
  return { channelId: connectedChannel, durationMs: 48000, isPostGameVideo: true }
}
const host = adapters => createPostGamePreviewHost({
  game: initial, uploadDirectory: store, getConnectedYouTubeChannel: () => connectedChannel,
  getYouTubeVideo: fixtureLookup, ...adapters,
})
const attach = id => ({ ...scope, expectedGameRevision: initial.gameRevision,
  sourceId: 'stats-1', ownerTeamId: initial.homeTeamId, qualifiedFixedView: true,
  segment, youtubeUrl: 'https://www.youtube.com/watch?v=' + id })
const pipeline = (preview, request) => processPostGame({
  ...preview, actor: scorekeeper, request, runId: 'r4-youtube-probe',
  expectedFinalScore: { home: 16, away: 4 },
  ocr: { regions: SCOREBOARD_REGIONS }, shots: syntheticShotVideoOptions(),
})

try {
  const metadata = createYouTubeVideoLookup({ apiKey: process.env.YOUTUBE_DATA_API_KEY })
  try {
    const video = await metadata(sampleId, scope)
    console.log(JSON.stringify({ step: 'real sample metadata', found: Boolean(video) }))
  } catch (error) {
    console.log(JSON.stringify({ step: 'real sample metadata', code: error.code ?? error.message }))
  }
  await assert.rejects(pipeline(host(), attach(syntheticId)), { code: 'STATS_MEDIA_UNAVAILABLE' })
  console.log(JSON.stringify({ step: 'default host decoder boundary', code: 'STATS_MEDIA_UNAVAILABLE' }))
  const preview = host({
    resolveYouTubeMedia(id, gameScope) {
      assert.equal(id, syntheticId)
      assert.deepEqual(gameScope, scope)
      return join(directory, 'synthetic-game.mp4')
    },
  })
  const syntheticRun = await pipeline(preview, attach(syntheticId))
  assert.deepEqual(preview.getGame(scope), syntheticRun.game)
  assert(syntheticRun.draftEvents.length > 0)
  assert(syntheticRun.draftEvents.every(event => event.gameId === scope.gameId))
  console.log(JSON.stringify({ step: 'synthetic provider metadata and local decoder',
    gameId: scope.gameId, locatorRef: syntheticId, events: syntheticRun.draftEvents.length,
    anchors: syntheticRun.anchors.length }))

  // Probe the review player's real iframe bootstrap using a small seeded run.
  // It exercises browser network only and makes no assertion about the sample's camera.
  const playbackRun = structuredClone(syntheticRun)
  playbackRun.game.sources.find(source => source.sourceId === 'stats-1').locatorRef = sampleId
  await writeFile(join(directory, 'youtube-playback-probe.json'), JSON.stringify(playbackRun))
  const imported = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
  const { chromium } = imported.default ?? imported
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
  })
  try {
    const page = await browser.newPage()
    const network = []
    const youtube = url => /(^|\.)youtube(?:-nocookie)?\.com$/.test(new URL(url).hostname)
    page.on('requestfailed', request => {
      if (youtube(request.url())) network.push({ url: request.url(), error: request.failure()?.errorText })
    })
    page.on('response', response => {
      if (youtube(response.url())) network.push({ url: response.url(), status: response.status() })
    })
    await page.goto(origin + '/engage/video-stats/review-preview/?run=/.r4-e2e/youtube-playback-probe.json')
    const status = page.locator('#playback-status')
    await page.waitForFunction(() => document.querySelector('#playback-status').textContent.startsWith('Video time') ||
      document.querySelector('#playback-status').textContent.includes('could not'), null, { timeout: 10000 }).catch(() => {})
    const player = page.frameLocator('#player iframe')
    const play = player.getByRole('button', { name: 'Play', exact: true })
    if (await play.count()) await play.first().click({ timeout: 3000 }).catch(() => {})
    const playbackEstablished = await player.locator('video').evaluate(video => video.currentTime > 0,
      undefined, { timeout: 3000 }).catch(() => false)
    console.log(JSON.stringify({ step: 'real review playback', sampleId, status: await status.innerText(),
      network, playbackEstablished }))
  } finally {
    await browser.close()
  }
} finally {
  await rm(store, { recursive: true, force: true })
}
