import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { buildAutonomyDraft } from '../autonomy-draft.mjs'
import { deriveBoxScore } from '../box-score.mjs'
import { game as fixtureGame, family, scope, scorekeeper } from '../fixture.mjs'
import { createLocalReviewHost } from '../review-host.mjs'
import { detectDraftShots } from '../shot-draft.mjs'

const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const fixtureBytes = await readFile(new URL('../round11-autonomy/synthetic-sequence.json', import.meta.url))
const fixtureDigest = digest(fixtureBytes)
assert.equal(fixtureDigest, 'c1dc776e041fa66b5196c0bcfd07dd85fa04bd8f241ef033a27f1d4b7c3297ce')
const fixture = JSON.parse(fixtureBytes)
const mediaPath = process.argv[2]
const mediaDigest = digest(await readFile(mediaPath))
assert.equal(mediaDigest, 'deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd')

const game = structuredClone(fixtureGame)
const sourceId = game.statsSourceId
const source = game.sources.find(item => item.sourceId === sourceId)
source.digest = mediaDigest
const runId = 'round14-review-autonomy-synthetic'
const identify = observation => ({ ...scope, sourceId, confidence: 0.95, ...observation })
const frames = fixture.attempts.flatMap(attempt => fixture.flightY.map((y, index) => ({
  mediaMs: attempt.mediaMs + index * 100,
  ball: { x: attempt.x[index], y, confidence: 0.95 },
  ...(index === 0 ? { release: { floorX: attempt.x[0], floorY: attempt.floorY ?? y + fixture.court.releaseOffsetY,
    side: attempt.side, jerseyNumber: attempt.side === 'away' ? '00' : null, confidence: 0.95 } } : {}),
})))
const anchors = fixture.ocr.map(anchor => identify({ ...anchor, period: 1,
  clockRemainingMs: 480000 - anchor.mediaMs, provenance: 'ocr' }))
const draftEvents = detectDraftShots({ game, runId, court: fixture.court, frames, anchors })
const autonomy = buildAutonomyDraft({ game, runId, draftEvents, anchors,
  releaseObservations: fixture.attempts.map(({ mediaMs, context }) => identify({
    ...context, observationId: 'release-' + mediaMs, mediaMs,
  })),
  refereeObservations: fixture.refereeObservations.map(identify), restarts: fixture.restarts.map(identify),
})
const expectedFinalScore = { home: 2, away: 4 }
const run = { game, runId, anchors, expectedFinalScore, draftEvents, autonomy }
const principal = actor => ({ username: actor.id, password: 'synthetic-' + actor.id, actor })
const credentials = ({ username, password }) => ({ username, password })
const owner = principal(scorekeeper)
const reader = principal(family)
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const { server, endpoint, entry } = await createLocalReviewHost({ run, mediaPath,
  draftBoxScore: autonomy.draftBoxScore, principals: [owner, reader] })
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = 'http://127.0.0.1:' + server.address().port
const request = (principal, suffix = '') => fetch(origin + endpoint + suffix, { headers: {
  Authorization: 'Basic ' + Buffer.from(principal.username + ':' + principal.password).toString('base64'),
} })
const teamPoints = rows => Object.fromEntries(rows.filter(row => row.kind === 'team')
  .map(({ side, points }) => [side, points]))
const awaitText = (page, selector, expected) => page.waitForFunction(({ selector, expected }) =>
  document.querySelector(selector)?.textContent.includes(expected), { selector, expected })

let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
    args: ['--no-sandbox'] })
  const page = await browser.newPage({ httpCredentials: credentials(owner), viewport: { width: 1440, height: 960 } })
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))
  const row = eventId => page.locator(`[data-event-id="${eventId}"]`)
  const initial = await (await request(owner)).json()
  const waved = initial.events.find(event => event.autonomy?.outcome === 'WAVED OFF')
  assert.equal(waved.autonomy.physicalOutcome, 'made')
  assert.equal(waved.outcome, 'unknown')
  assert.equal(waved.status, 'pending')
  const withoutWaved = new Map(autonomy.reviewEvents.filter(event => event.eventId !== waved.eventId)
    .map(event => [event.eventId, event]))
  assert.deepEqual(initial.draft.boxScore.rows, deriveBoxScore(game, { runId, revision: 1, events: withoutWaved }).rows)
  const readerDraft = await request(reader)
  assert.equal(readerDraft.status, 403)
  await page.goto(origin + '/')
  await awaitText(page, '#event-summary', '6 total · 6 pending')
  await page.waitForFunction(() => document.querySelector('#video').readyState >= 2)
  const label = await row(waved.eventId).locator('.event-label').innerText()
  assert.match(label, /Made basket · waved off/)
  assert.match(label, /0 draft points/)
  assert.equal(await row(waved.eventId).locator('.event-status').innerText(), 'Pending')
  const draftPoints = (await page.locator('#score-table [data-kind="team"] td:last-child').allTextContents()).map(Number)
  assert.deepEqual(draftPoints, Object.values(expectedFinalScore))

  await page.locator('#video').evaluate(async video => { await video.play() })
  await page.waitForFunction(endMs => document.querySelector('#video').currentTime * 1000 >= endMs, source.segment.endMs)
  await page.locator('#video').evaluate(video => video.pause())
  const reason = 'SYNTHETIC review confirmed that the official waved off the made basket.'
  await row(waved.eventId).click()
  await page.waitForFunction(ms => Math.abs(document.querySelector('#video').currentTime * 1000 - ms) < 100, waved.mediaMs)
  await page.locator('[name="reason"]').fill(reason)
  await page.locator('#exclude').click()
  await awaitText(page, '#message', 'Event deleted from the box score.')
  assert.equal(await row(waved.eventId).locator('.event-status').innerText(), 'Deleted')
  const afterExclude = await (await request(owner)).json()
  const excluded = afterExclude.events.find(event => event.eventId === waved.eventId)
  assert.equal(excluded.status, 'excluded')
  const audit = afterExclude.draft.audit.find(item => item.eventId === waved.eventId)
  assert.equal(audit.actorId, scorekeeper.id)
  assert.equal(audit.action, 'exclude')
  assert.equal(audit.reason, reason)
  assert.deepEqual(afterExclude.draft.boxScore.rows, initial.draft.boxScore.rows)

  for (const event of initial.events.filter(event => event.eventId !== waved.eventId)) {
    await row(event.eventId).click()
    if (event.outcome === 'unknown') {
      await page.locator('#exclude').click()
      await awaitText(page, '#message', 'Event deleted from the box score.')
      continue
    }
    if (event.playerId === null) {
      await page.locator('[name="teamOnly"]').check()
      await page.locator('[name="reason"]').fill('SYNTHETIC review confirmed the team only.')
      await page.locator('#save').click()
      await awaitText(page, '#message', 'Correction saved.')
    }
    await page.locator('#confirm').click()
    await awaitText(page, '#message', 'Event confirmed.')
  }
  await page.locator('#coverage').check()
  await page.locator('#certify').click()
  await awaitText(page, '#certification-status', 'Official box score certified.')
  const officialResponse = await request(reader, '/official')
  assert.equal(officialResponse.status, 200)
  const official = await officialResponse.json()
  assert.equal(official.boxScore.state, 'official')
  assert.deepEqual(teamPoints(official.boxScore.rows), expectedFinalScore)
  assert.ok(official.highlights.every(clip => clip.eventId !== waved.eventId))
  assert.deepEqual(Object.keys(official).sort(), ['boxScore', 'highlights'])
  assert.deepEqual(pageErrors, [])
  console.log(JSON.stringify({ evidence: 'SYNTHETIC', runId, fixtureDigest, mediaDigest, eventId: waved.eventId,
    rendered: label.replaceAll('\n', ' · '), initialStatus: waved.status, draftPoints: 0, draftScore: teamPoints(initial.draft.boxScore.rows),
    readerDraft: readerDraft.status, exclusion: { actorId: audit.actorId, action: audit.action, reason: audit.reason,
      fromEventRevision: audit.fromEventRevision, toEventRevision: audit.toEventRevision, status: excluded.status },
    officialScore: teamPoints(official.boxScore.rows), officialRevision: official.boxScore.revision,
    officialContribution: 0, excludedEventHasClip: false, readerOfficial: officialResponse.status, pageErrors }))

  const mobile = await browser.newPage({ httpCredentials: credentials(owner), viewport: { width: 390, height: 844 } })
  await mobile.goto(origin + entry)
  await mobile.locator('#run-file').setInputFiles({ name: 'synthetic-autonomy-run.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(run)) })
  const eventSelector = `[data-event-id="${waved.eventId}"]`
  await awaitText(mobile, eventSelector, 'Made basket · waved off')
  const style = await mobile.locator(eventSelector).evaluate(event => {
    const status = event.querySelector('.event-status')
    return { font: getComputedStyle(event).fontFamily, radius: getComputedStyle(event).borderRadius,
      card: getComputedStyle(event).backgroundColor, status: getComputedStyle(status).color,
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth }
  })
  assert.match(style.font, /Segoe UI/)
  assert.equal(style.radius, '9px')
  assert.equal(style.card, 'rgb(26, 26, 31)')
  assert.equal(style.status, 'rgb(255, 138, 42)')
  assert.equal(style.horizontalOverflow, false)
  await mobile.locator(eventSelector).click()
  await mobile.locator('[name="outcome"]').selectOption('missed')
  await mobile.locator('[name="teamOnly"]').check()
  await mobile.locator('[name="reason"]').fill('SYNTHETIC alternate review corrected the AI judgment.')
  await mobile.locator('#save').click()
  await awaitText(mobile, '#message', 'Correction saved.')
  await mobile.locator('#confirm').click()
  await awaitText(mobile, '#message', 'Event confirmed.')
  const corrected = await mobile.locator(eventSelector + ' .event-label').innerText()
  assert.match(corrected, /Missed/)
  assert.doesNotMatch(corrected, /waved off/)
  console.log(JSON.stringify({ evidence: 'SYNTHETIC', standaloneMobile: true, style,
    corrected: corrected.replaceAll('\n', ' · '), status: await mobile.locator(eventSelector + ' .event-status').innerText() }))
} finally {
  await browser?.close()
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
}
