import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createSyntheticScorekeeperHost } from './host.mjs'
import { fixture, scope } from './synthetic-session.mjs'

const module = process.env.PLAYWRIGHT_MODULE ?? 'playwright'
const { chromium } = await import(module)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium', args: ['--no-sandbox'] })
const { server, service } = createSyntheticScorekeeperHost()
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const url = new URL('http://127.0.0.1:' + server.address().port)
const stateUrl = new URL('state', url)
const credential = { username: 'owner', password: 'synthetic-owner' }
try {
  const unauthenticated = await fetch(stateUrl)
  const wrongTeam = await fetch(stateUrl, { headers: {
    Authorization: 'Basic ' + Buffer.from('guest:synthetic-guest').toString('base64'),
  } })
  assert.equal(unauthenticated.status, 401)
  assert.equal(wrongTeam.status, 403)
  console.log('SYNTHETIC authorization: HTTP 401 without authentication, HTTP 403 for guest scorekeeper')

  const desktop = await browser.newPage({ viewport: { width: 1365, height: 900 }, httpCredentials: credential })
  const errors = []
  desktop.on('pageerror', error => errors.push(error.message))
  await desktop.goto(url.href)
  await desktop.getByRole('button', { name: 'Save team setup' }).click()
  const home = desktop.getByRole('region', { name: 'Home scoring' })
  const guest = desktop.getByRole('region', { name: 'Guest scoring' })
  await home.getByRole('heading', { name: 'Cedar Owls' }).waitFor()
  await guest.getByRole('heading', { name: 'Creek Foxes' }).waitFor()
  assert.equal(await home.locator('[data-field=color]').textContent(), '#196bbc')
  assert.equal(await guest.locator('[data-field=color]').textContent(), '#e8442e')
  assert.equal(await home.locator('select[name=shooter] option[value="22"]').count(), 0)
  const clock = desktop.getByLabel('Video time (ms)')
  const points = (team, value) => team.getByLabel('Provisional score').filter({ hasText: new RegExp('^' + value + '$') })
  await clock.fill('2000')
  await home.getByRole('button', { name: '+1', exact: true }).click()
  await points(home, 1).waitFor()
  assert.equal(await home.getByRole('button', { name: '+1', exact: true }).evaluate(button => button === document.activeElement), true)
  await clock.fill('2250')
  await home.getByLabel('Correction points').selectOption('2')
  await home.getByRole('button', { name: 'Add', exact: true }).click()
  await points(home, 3).waitFor()
  await clock.fill('2400')
  await home.getByRole('button', { name: 'Take away' }).click()
  await points(home, 2).waitFor()
  await clock.fill('2600')
  await home.getByLabel('Shooter jersey').selectOption('11')
  await home.getByRole('button', { name: 'Confirm shooter on entry' }).click()
  await home.getByLabel('Score entry').locator('option').filter({ hasText: '#11' }).waitFor({ state: 'attached' })
  await clock.fill('5500')
  await guest.getByLabel('Shooter jersey').selectOption('11')
  await guest.getByRole('button', { name: '+3', exact: true }).click()
  await points(guest, 3).waitFor()
  await clock.fill('8500')
  await home.getByLabel('Shooter jersey').selectOption('24')
  await home.getByRole('button', { name: '+2', exact: true }).click()
  await points(home, 4).waitFor()
  await clock.fill('11000')
  await guest.getByRole('button', { name: '+1', exact: true }).click()
  await points(guest, 4).waitFor()
  for (const state of ['VALUE CONFLICT', 'SHOOTER CONFLICT', 'SCOREKEEPER ONLY', 'AI ONLY']) {
    await desktop.getByText(state, { exact: true }).waitFor()
  }
  const audit = await desktop.evaluate(async () => (await fetch('state')).json())
  assert.equal(audit.stream.length, 8)
  assert.equal(audit.labels.length, 8)
  assert.equal(audit.stream[7].playerId, null)
  assert.equal(audit.reconciliation.find(item => item.state === 'MATCHED').score.eventId, 'sk-2')
  const [desktopHome, desktopGuest] = await Promise.all([home.boundingBox(), guest.boundingBox()])
  assert.equal(desktopHome.y, desktopGuest.y)
  assert.ok(desktopGuest.x > desktopHome.x)
  assert.equal(await desktop.locator(':root').evaluate(el => getComputedStyle(el).getPropertyValue('--accent').trim()), '#ff6a00')
  assert.deepEqual(errors, [])
  console.log('SYNTHETIC desktop 1365 × 900: side-by-side branded columns; dynamic roster and colors; +1/+2/+3, add, take away, shooter confirm, unconfirmed score; 8 events/8 labels; five reconciliation states; 4–4 provisional; no page errors')

  const syntheticWavedOff = {
    eventId: 'synthetic-r11-scorekeeper-waved-off', mediaMs: 19000, side: 'away',
    playerId: 'creek-11', value: 3, outcome: 'WAVED OFF', physicalOutcome: 'made',
  }
  service.replaceDraftEvents([...fixture.draftEvents, syntheticWavedOff].map(event => ({ ...scope, ...event })))
  await desktop.getByText('Made basket · waved off · 0 draft points').waitFor()
  await points(guest, 4).waitFor()
  console.log('SYNTHETIC review bridge: a made-but-waved-off autonomy sidecar remains visible with 0 draft points')

  const mobile = await browser.newPage({ viewport: { width: 375, height: 812 }, httpCredentials: credential })
  await mobile.goto(url.href)
  const mobileHome = mobile.getByRole('region', { name: 'Home scoring' })
  const mobileGuest = mobile.getByRole('region', { name: 'Guest scoring' })
  await mobileGuest.waitFor()
  const [mobileFirst, mobileSecond] = await Promise.all([mobileHome.boundingBox(), mobileGuest.boundingBox()])
  assert.equal(mobileFirst.x, mobileSecond.x)
  assert.ok(mobileSecond.y > mobileFirst.y)
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 375)
  const touch = await mobileGuest.getByRole('button', { name: '+1', exact: true }).boundingBox()
  assert.ok(touch.height >= 44)
  console.log('SYNTHETIC mobile 375 × 812: stacked teams, no horizontal overflow, 44 px or taller scoring control')
} finally {
  await browser.close()
  server.close()
}
