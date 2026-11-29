import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const [base, checkout, output] = process.argv.slice(2)
const playwright = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const { chromium } = playwright.default ?? playwright
const reviewScreenshot = process.env.BOSS_REVIEW_SCREENSHOT
const connected = process.env.BOSS_CONNECTED_REVIEW === '1'
const read = async name => JSON.parse(await readFile(join(output, name + '.json'), 'utf8'))
const write = (name, value) => writeFile(join(output, name + '.json'), JSON.stringify(value, null, 2) + '\n')
const run = await read('run')
const truth = await read('truth')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    ...(connected && { httpCredentials: { username: 'synthetic-reviewer', password: 'synthetic-preview' } }),
  })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const commands = []
  const pendingCommands = []
  if (connected) {
    page.on('response', response => {
      const request = response.request()
      if (request.method() !== 'POST' || !response.url().endsWith('/commands')) return
      pendingCommands.push(response.json().then(({ result }) => {
        commands.push({ command: request.postDataJSON(), result, status: response.status() })
      }))
    })
  } else {
    await page.addInitScript(() => { globalThis.reviewEvidence = { commands: [] } })
    // Wrap the real preview-to-service calls for an audit trail. The wrapper returns the original results.
    await page.route('**/engage/video-stats/review.mjs', async route => {
      const response = await route.fetch()
      const source = (await response.text()).replace('export function createReviewService(', 'function createInnerService(')
      await route.fulfill({ response, body: source + `
        export function createReviewService(options) {
          const service = createInnerService(options)
          return {
            ...service,
            command(actor, command) {
              const result = service.command(actor, command)
              globalThis.reviewEvidence.commands.push({ command, result })
              return result
            },
            readOfficial(actor, scope, revision) {
              const official = service.readOfficial(actor, scope, revision)
              if (official) {
                const reviewedEvents = []
                let after = null
                do {
                  const page = service.readEventPage(actor, scope, official.boxScore.runId, { after })
                  reviewedEvents.push(...page.events)
                  after = page.next
                } while (after)
                Object.assign(globalThis.reviewEvidence, { official, reviewedEvents })
              }
              return official
            }
          }
        }
      ` })
    })
  }
  const path = '/engage/video-stats/review-preview/'
  const query = new URLSearchParams({ run: '/.r4-e2e/run.json', media: '/.r4-e2e/synthetic-game.mp4' })
  await page.goto(connected ? base : base + path + '?' + query)
  const latestCommand = async () => {
    if (connected) {
      await Promise.all(pendingCommands)
      return commands.at(-1).command
    }
    return page.evaluate(() => globalThis.reviewEvidence.commands.at(-1).command)
  }
  await page.waitForFunction(count => document.querySelectorAll('[data-event-id]').length >= count, run.draftEvents.length)
  await page.waitForFunction(() => document.querySelector('#video').readyState >= 2)

  const start = performance.now()
  await page.locator('#video').evaluate(video => video.play())
  await page.waitForFunction(() => document.querySelector('#video').ended, null, { timeout: 60000 })
  const fullPlaybackMs = await page.locator('#video').evaluate(video => video.currentTime * 1000)
  const field = name => page.locator(`[name="${name}"]`)
  const select = id => page.locator(`button[data-event-id="${id}"]`).click()
  const confirm = async id => {
    await field('confirm').click()
    await page.locator('#message').filter({ hasText: /^Event confirmed\.$/i }).waitFor()
    assert.equal((await latestCommand()).eventId, id)
  }
  const fill = async event => {
    await field('mediaMs').fill(String(event.mediaMs))
    await field('period').fill(event.period === null ? '' : String(event.period))
    await field('clockRemainingMs').fill(event.clockRemainingMs === null ? '' : String(event.clockRemainingMs))
    await field('side').selectOption(event.side)
    await field('value').selectOption(String(event.value))
    await field('outcome').selectOption(event.outcome)
    if (event.playerId) await field('playerId').selectOption(event.playerId)
    else await field('teamOnly').check()
  }
  const matched = new Set()
  const seeking = []
  for (const event of run.draftEvents) {
    await select(event.eventId)
    await page.waitForFunction(time => Math.abs(document.querySelector('#video').currentTime * 1000 - time) <= 100, event.mediaMs)
    seeking.push({ eventId: event.eventId, requestedMs: event.mediaMs,
      actualMs: Math.round(await page.locator('#video').evaluate(video => video.currentTime * 1000)) })
    const source = truth.humanEvents.find(item => Math.abs(item.mediaMs - event.mediaMs) <= 600)
    if (!source || matched.has(source.eventId) || source.eventId === 'truth-2' || (source.eventId === 'truth-11' && event.side === null)) {
      await field('reason').fill('Excluded during synthetic film review. Re-enter the attempt from the film if needed.')
      await page.locator('#exclude').click()
      await page.locator('#message').filter({ hasText: /deleted|excluded/i }).waitFor()
      continue
    }
    matched.add(source.eventId)
    const patch = { ...source, mediaMs: event.mediaMs }
    if (event.playerId !== patch.playerId || event.side !== patch.side || event.value !== patch.value ||
        event.outcome !== patch.outcome || patch.playerId === null) {
      await fill(patch)
      let reason = 'Verified against the rendered synthetic possession.'
      if (event.flags.includes('ambiguous_jersey')) {
        reason = 'Duplicate home jersey 07. Film verifies the team only.'
      } else if (patch.playerId === null) {
        reason = 'No usable jersey hint. Film verifies the team only.'
      }
      await field('reason').fill(reason)
      await page.locator('#save').click()
      await page.locator('#message').filter({ hasText: /correction/i }).waitFor()
    }
    await confirm(event.eventId)
  }

  for (const event of truth.humanEvents.filter(item => !matched.has(item.eventId))) {
    await page.locator('#add').click()
    await fill(event)
    await field('reason').fill('Added after verifying this attempt in the synthetic film segment.')
    await page.locator('#save').click()
    await page.locator('#message').filter({ hasText: /added/i }).waitFor()
    const id = (await latestCommand()).eventId
    await confirm(id)
  }

  await page.locator('#coverage').check()
  await page.locator('#certify').click()
  await page.locator('#certification-status').filter({ hasText: /certified/i }).waitFor()
  const activeReviewMs = Math.round(performance.now() - start)
  let evidence
  if (connected) {
    await Promise.all(pendingCommands)
    assert(commands.every(({ status }) => status === 200))
    const endpoint = '/api/review/' + encodeURIComponent(run.game.organizationId) + '/' +
      encodeURIComponent(run.game.gameId)
    const response = await page.request.get(base + endpoint)
    assert.equal(response.status(), 200)
    const { official, events } = await response.json()
    evidence = { commands, official, reviewedEvents: events }
  } else {
    evidence = await page.evaluate(() => globalThis.reviewEvidence)
  }
  if (reviewScreenshot) await page.screenshot({ path: reviewScreenshot, fullPage: true })
  assert.deepEqual(errors, [])
  for (const action of ['confirm', 'correct', 'exclude', 'add', 'certify']) {
    assert(evidence.commands.some(entry => entry.command.action === action), 'Missing ' + action)
  }
  const official = evidence.official
  assert.deepEqual(Object.fromEntries(official.boxScore.rows
    .filter(row => row.kind === 'team').map(row => [row.side, row.points])), run.expectedFinalScore)
  await write('reviewer-action-log', {
    activeReviewMs, fullPlaybackMs, seeking, commands: evidence.commands,
    ...(connected && { timingBasis: 'synthetic_agent_operated_browser' }),
  })
  await write('reviewed-events', evidence.reviewedEvents)
  await write('confirmed-box-score', official)
  const { compareAccuracy, gradePostGame } = await import(pathToFileURL(join(checkout, 'engage/video-stats/accuracy.mjs')))
  const { reviewedEvents } = evidence
  const gradingInput = { run, official, reviewedEvents, activeReviewMs }
  const qualify = report => connected ? { evidence: 'SYNTHETIC', ...report } : report
  await write('accuracy-without-reference', qualify(gradePostGame(gradingInput)))
  const grade = gradePostGame({
    ...gradingInput, reference: { basis: 'synthetic_fixture', ...truth },
  })
  await write('accuracy', qualify({
    ...grade,
    confirmedFixtureComparison: compareAccuracy({
      game: run.game, draftEvents: reviewedEvents, draftAnchors: run.anchors, ...truth,
    }),
  }))
  console.log(JSON.stringify({ ...(connected && { evidence: 'SYNTHETIC' }), actions: evidence.commands.reduce((counts, { command: { action } }) => {
      counts[action] = (counts[action] ?? 0) + 1
      return counts
    }, {}),
    fullPlaybackMs, activeReviewMs, officialScore: run.expectedFinalScore }))
} finally {
  await browser.close()
}
