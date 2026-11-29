import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { envelope } from '../contracts.mjs'
import { createLocalReviewHost } from '../review-host.mjs'

const [mediaPath, screenshotDirectory] = process.argv.slice(2)
const load = async name => JSON.parse(await readFile(new URL('../r4-e2e/records/' + name + '.json', import.meta.url)))
const run = await load('run')
const draftBoxScore = await load('draft-box-score')
const truth = await load('truth')
const { game, runId } = run
const scope = envelope(game)
const principal = (username, teamId, permissions, organizationId = game.organizationId) => ({
  username, password: 'synthetic-' + username,
  actor: { id: username, grants: [{ organizationId, teamId, permissions }] },
})
const principals = [
  principal('editor', game.homeTeamId, ['scorekeep', 'read-certified']),
  principal('reader', game.homeTeamId, ['read-certified']),
  principal('scorekeeper', game.homeTeamId, ['scorekeep']),
  principal('different-team', game.awayTeamId, ['scorekeep', 'read-certified']),
  principal('different-org', game.homeTeamId, ['scorekeep'], 'another-org'),
]
const { server, endpoint } = await createLocalReviewHost({ run, draftBoxScore, mediaPath, principals })
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = 'http://127.0.0.1:' + server.address().port
const playwright = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const browser = await playwright.chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox'],
})
try {
  await mkdir(screenshotDirectory, { recursive: true })
  const credentials = username => ({ username, password: 'synthetic-' + username })
  const call = (username, suffix = '', command) => fetch(origin + endpoint + suffix, {
    method: command ? 'POST' : 'GET',
    headers: {
      ...(username && { Authorization: 'Basic ' + Buffer.from(username + ':synthetic-' + username).toString('base64') }),
      ...(command && { 'Content-Type': 'application/json' }),
    },
    ...(command && { body: JSON.stringify(command) }),
  })
  const request = async (username, suffix, command, status = 200) => {
    const response = await call(username, suffix, command)
    assert.equal(response.status, status)
    return response.json()
  }
  const oldState = await request('editor')
  assert.deepEqual(oldState.draft.boxScore, draftBoxScore)
  assert.deepEqual(oldState.events, run.draftEvents)
  const page = await browser.newPage({ httpCredentials: credentials('editor'), viewport: { width: 1440, height: 960 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const field = name => page.locator(`[name="${name}"]`)
  const select = id => page.locator(`[data-event-id="${id}"]`).click()
  const status = (selector, pattern) => page.waitForFunction(({ selector, pattern }) =>
    new RegExp(pattern, 'i').test(document.querySelector(selector).textContent), { selector, pattern })
  const capture = async (name, evidence) => {
    await page.screenshot({ path: resolve(screenshotDirectory, name + '.png'), fullPage: true })
    console.log('PASS ' + name + ' ' + JSON.stringify(evidence))
  }

  const deniedPage = await browser.newPage({ httpCredentials: credentials('different-team') })
  const response = await deniedPage.goto(origin + '/')
  assert.equal(response.status(), 403)
  await deniedPage.close()
  assert.equal((await request(null, '', undefined, 401)).code, 'AUTHENTICATION_REQUIRED')
  for (const id of ['reader', 'different-org']) {
    assert.equal((await request(id, '', undefined, 403)).code, 'FORBIDDEN')
  }
  const deniedConnected = await browser.newPage({ httpCredentials: credentials('editor') })
  await deniedConnected.route('**/api/review/**', route =>
    route.fulfill({ status: 403, contentType: 'application/json', body: '{"code":"FORBIDDEN"}' }))
  await deniedConnected.goto(origin + '/')
  assert.equal(await deniedConnected.locator('[data-event-id]').count(), 0)
  assert.equal(await deniedConnected.locator('.workspace').evaluate(element => element.inert), true)
  await deniedConnected.close()

  await page.goto(origin + '/')
  const first = run.draftEvents[0]
  await select(first.eventId)
  await page.waitForFunction(ms => Math.abs(document.querySelector('#video').currentTime * 1000 - ms) < 100, first.mediaMs)
  assert.match(await page.locator('#scope').innerText(), new RegExp(game.gameId))
  assert.equal(await page.locator('#media').isVisible(), false)
  await capture('01-scoped-timestamp', { gameId: game.gameId, eventId: first.eventId, requestedMs: first.mediaMs,
    actualMs: await page.locator('#video').evaluate(video => Math.round(video.currentTime * 1000)),
    unsigned: 401, wrongTeam: 403, wrongOrg: 403, readerDraft: 403, deniedConnectedFixture: false })

  const edit = {
    ...scope, runId, commandId: 'review-acceptance-stale', action: 'correct',
    expectedRunRevision: oldState.draft.boxScore.revision, eventId: first.eventId,
    expectedEventRevision: first.eventRevision, patch: {}, reason: 'Synthetic review from another tab.',
  }
  const correction = await request('editor', '/commands', edit)
  const replayed = await request('editor', '/commands', edit)
  assert.deepEqual(correction.result, replayed.result)
  assert.equal(replayed.state.draft.audit.length, 1)
  const wrongTeamWrite = await request('different-team', '/commands', edit, 403)
  assert.equal(wrongTeamWrite.code, 'FORBIDDEN')
  await page.locator('#exclude').click()
  await status('#message', 'run has changed')
  await page.waitForFunction(() => document.querySelector('[data-event-id] .event-status').dataset.status === 'pending')
  assert.equal((await request('editor')).draft.audit.length, 1)
  await capture('02-stale-replay', { writeDenied: 403, replayRevision: replayed.result.revision, auditCount: 1, staleAttemptMutations: 0 })

  async function fill(event) {
    await field('mediaMs').fill(String(event.mediaMs))
    await field('period').fill(event.period === null ? '' : String(event.period))
    await field('clockRemainingMs').fill(event.clockRemainingMs === null ? '' : String(event.clockRemainingMs))
    await field('side').selectOption(event.side)
    await field('value').selectOption(String(event.value))
    await field('outcome').selectOption(event.outcome)
    if (event.playerId) await field('playerId').selectOption(event.playerId)
    else await field('teamOnly').check()
  }
  const confirm = async () => {
    await page.locator('#confirm').click()
    await status('#message', '^Event confirmed')
  }
  const ambiguous = run.draftEvents.find(event => event.flags.includes('ambiguous_jersey'))
  await select(ambiguous.eventId)
  await page.locator('#confirm').click()
  await status('#message', 'Provide the team')
  const match = event => truth.humanEvents.find(candidate => Math.abs(candidate.mediaMs - event.mediaMs) <= 600)
  const correct = async (source, event) => {
    await fill({ ...source, mediaMs: event.mediaMs })
    await field('reason').fill('Synthetic film review. Resolve only what the fixture shows.')
    await page.locator('#save').click()
    await status('#message', '^Correction saved')
  }
  await correct(match(ambiguous), ambiguous)
  await confirm()
  const resolved = (await request('editor')).events.find(event => event.eventId === ambiguous.eventId)
  assert.equal(resolved.playerId, null)
  assert.ok(resolved.flags.includes('team_only'))
  assert.equal(resolved.status, 'confirmed')
  assert(await page.locator('#score-table [data-kind="unattributed"]').count())
  await capture('03-ambiguous-jersey', { eventId: resolved.eventId, playerId: resolved.playerId,
    flags: resolved.flags, status: resolved.status })

  const included = new Set([match(ambiguous).eventId])
  for (const event of run.draftEvents) {
    if (event.eventId === ambiguous.eventId) continue
    await select(event.eventId)
    const source = match(event)
    if (!source || source.eventId === 'truth-2' || included.has(source.eventId)) {
      await field('reason').fill('Delete after verifying this synthetic possession.')
      await page.locator('#exclude').click()
      await status('#message', '^Event deleted')
      continue
    }
    included.add(source.eventId)
    if (event.side !== source.side || event.playerId !== source.playerId || event.value !== source.value ||
      event.outcome !== source.outcome || event.playerId === null) await correct(source, event)
    await confirm()
  }
  for (const source of truth.humanEvents.filter(event => !included.has(event.eventId))) {
    await page.locator('#add').click()
    await fill(source)
    await field('reason').fill('Add verified synthetic attempt.')
    await page.locator('#save').click()
    await status('#message', '^Event added')
    await confirm()
  }
  const ready = await request('editor')
  const actions = [...new Set(ready.draft.audit.map(item => item.action))].sort()
  assert.deepEqual(actions, ['add', 'confirm', 'correct', 'exclude'])
  await page.locator('#certify').click()
  await status('#certification-status', 'Review the full video segment')
  assert.equal(await request('reader', '/official'), null)
  await capture('04-coverage-gate', { actions, coverageUncheckedRejected: true, certifiedSnapshot: null })

  await page.locator('#coverage').check()
  await page.locator('#certify').click()
  await status('#certification-status', 'Official box score certified')
  const official = await request('reader', '/official')
  assert.deepEqual(Object.fromEntries(official.boxScore.rows.filter(row => row.kind === 'team')
    .map(row => [row.side, row.points])), run.expectedFinalScore)
  assert.equal((await request('scorekeeper', '/official', undefined, 403)).code, 'FORBIDDEN')
  assert.equal(official.boxScore.gameId, game.gameId)
  assert.match(await page.locator('#box-status').innerText(), /^Official · revision /)
  const scorekeeperPage = await browser.newPage({ httpCredentials: credentials('scorekeeper') })
  try {
    await scorekeeperPage.goto(origin + '/')
    const scoreStatus = scorekeeperPage.locator('#box-status')
    await scoreStatus.waitFor({ state: 'visible' })
    assert.equal(await scoreStatus.innerText(), 'Draft · certification recorded')
    assert.equal(await scorekeeperPage.locator('#certify').isDisabled(), true)
    const scorekeeper = await request('scorekeeper')
    assert.equal(scorekeeper.official, null)
    assert.equal(scorekeeper.draft.officialPointer.revision, official.boxScore.revision)
    await scorekeeperPage.screenshot({ path: resolve(screenshotDirectory, '06-scorekeeper-draft.png'), fullPage: true })
    console.log('PASS 06-scorekeeper-draft ' + JSON.stringify({
      status: await scoreStatus.innerText(), officialSnapshot: scorekeeper.official,
      certifiedRevision: scorekeeper.draft.officialPointer.revision, certifyDisabled: true,
    }))
  } finally {
    await scorekeeperPage.close()
  }
  assert.deepEqual(errors, [])
  await capture('05-official-score', { score: run.expectedFinalScore, revision: official.boxScore.revision,
    clips: official.highlights.length, readerAuthorized: true, scorekeeperOnlyOfficial: 403, pageErrors: errors })
} finally {
  await browser.close()
  await new Promise(resolve => server.close(resolve))
}
