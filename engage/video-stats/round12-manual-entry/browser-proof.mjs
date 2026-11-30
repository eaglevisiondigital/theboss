import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createSyntheticManualHost } from './host.mjs'
import { openFileJournal } from './file-journal.mjs'
import { fixture } from './synthetic-session.mjs'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ??
  '/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs')
const directory = mkdtempSync(join(tmpdir(), 'synthetic-manual-entry-'))
const databasePath = join(directory, 'journal.sqlite')
let journal = openFileJournal(databasePath)
let server = createSyntheticManualHost({ journal })
let browser

try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = 'http://127.0.0.1:' + server.address().port
  const denied = []
  for (const [id, expected] of [['player', 'FORBIDDEN_ROLE'], ['parent', 'FORBIDDEN_ROLE'],
    ['opponentCoach', 'FORBIDDEN_TEAM_SCOPE']]) {
    const auth = 'Basic ' + Buffer.from(id + ':synthetic-' + id).toString('base64')
    const response = await fetch(address + '/state', {
      method: 'POST', headers: { Authorization: auth, 'Content-Type': 'application/json' },
      body: JSON.stringify(fixture.submission),
    })
    assert.equal(response.status, 403)
    assert.equal((await response.json()).error, expected)
    denied.push({ id, status: 403, reason: expected })
  }
  const anonymous = await fetch(address + '/state')
  assert.equal(anonymous.status, 401)
  denied.push({ id: 'anonymous', status: 401 })
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium', args: ['--no-sandbox'] })
  const coach = await browser.newContext({
    viewport: { width: 1280, height: 850 },
    httpCredentials: { username: 'coach', password: 'synthetic-coach' },
  })
  const page = await coach.newPage()
  const browserErrors = []
  page.on('pageerror', error => browserErrors.push(error.message))
  await page.goto(address)
  const colors = await page.locator('.panel').first().evaluate(el => ({
    panel: getComputedStyle(el).backgroundColor, radius: getComputedStyle(el).borderRadius,
    orange: getComputedStyle(el).getPropertyValue('--orange').trim(),
  }))
  assert.deepEqual(colors, { panel: 'rgb(20, 20, 23)', radius: '16px', orange: '#ff6a00' })
  for (const line of fixture.submission.lines) {
    const side = line.side === 'home' ? 'Home' : 'Guest'
    for (const [field, value] of Object.entries(line.counts)) {
      await page.getByRole('spinbutton', { name: side + ' jersey ' + line.jerseyNumber + ' ' + field, exact: true })
        .fill(String(value))
    }
  }
  await page.getByRole('button', { name: 'Record official stats' }).click()
  await page.getByRole('button', { name: 'Record correction' }).waitFor()
  assert.deepEqual(await page.locator('#scoreboard strong').allTextContents(), ['9', '4'])
  await coach.close()
  const administrator = await browser.newContext({
    viewport: { width: 390, height: 854 },
    httpCredentials: { username: 'admin', password: 'synthetic-admin' },
  })
  const corrected = await administrator.newPage()
  corrected.on('pageerror', error => browserErrors.push(error.message))
  await corrected.goto(address)
  await corrected.getByRole('button', { name: 'Record correction' }).waitFor()
  await corrected.getByRole('spinbutton', { name: 'Home jersey 11 FTM', exact: true }).fill('1')
  await corrected.getByLabel('Reason').fill(fixture.correction.reason)
  await corrected.getByRole('button', { name: 'Record correction' }).click()
  await corrected.getByText('manual-2 corrected manual-1', { exact: false }).waitFor()
  assert.deepEqual(await corrected.locator('#scoreboard strong').allTextContents(), ['8', '4'])
  assert.match(await corrected.locator('#season').innerText(), /AI-confirmed[\s\S]*MANUAL ENTRY/)
  assert.equal(await corrected.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  assert.deepEqual(browserErrors, [])
  await administrator.close()

  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  journal.close()
  journal = openFileJournal(databasePath)
  server = createSyntheticManualHost({ journal })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const restarted = 'http://127.0.0.1:' + server.address().port
  const reply = await fetch(restarted + '/state', {
    headers: { Authorization: 'Basic ' + Buffer.from('coach:synthetic-coach').toString('base64') },
  })
  assert.equal(reply.status, 200)
  const stored = await reply.json()
  assert.deepEqual(stored.record.history.map(item => [item.entryId, item.actorRole]), [
    ['manual-1', 'coach'], ['manual-2', 'administrator'],
  ])
  console.log(JSON.stringify({
    evidence: fixture.evidence, productDirection: fixture.productDirection, surface: 'Boss Engage Game Center',
    desktop: { viewport: 1280, score: [9, 4], palette: colors },
    mobile: { viewport: 390, correctedScore: [8, 4], wholePageFits: true, provenance: stored.season.provenance },
    denied, restoredHistory: stored.record.history.map(item => ({
      entryId: item.entryId, actorRole: item.actorRole, correctsEntryId: item.correctsEntryId,
    })),
  }, null, 2))
} finally {
  await browser?.close()
  if (server.listening) await new Promise(resolve => server.close(resolve))
  journal.close()
  rmSync(directory, { force: true, recursive: true })
}
