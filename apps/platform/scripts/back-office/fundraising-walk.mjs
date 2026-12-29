/* global document */
// Run against a fresh local review. All accounts are synthetic. Repeat with
// --reopen after restarting that server using the same private directory.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import process from "node:process";
import { URL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright-core");
const port = Number(process.env.PORT ?? 3100);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
assert.ok(!process.env.CODEX_PREVIEW_HOST && process.env.NODE_ENV !== "production" && !process.env.NETLIFY);
const origin = "http://127.0.0.1:" + port;
const revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const output = resolve(process.env.BOSS_TEST_OUTPUT ?? ".next/fundraising-walk");
const codes = JSON.parse(await readFile(resolve(process.env.PORTAL_KEYS_DIR ?? ".next/back-office", "accounts.json"), "utf8"));
await mkdir(output, { recursive: true, mode: 0o700 });
const reopen = process.argv.includes("--reopen");
const log = { revision, origin, reopen, signedIn: [], posts: [], denials: [], screenshots: [], errors: 0, passed: false };
const browser = await chromium.launch({ headless: true, executablePath: process.env.BOSS_TEST_BROWSER_EXECUTABLE });
const body = page => page.locator("main").innerText();
const groups = "/?page=groups";
const story = "Travel and uniforms for our winter tournament.";
const deals = "Two practice sessions for the price of one\nFree team scarf with a jersey";
const teamName = "Comets Volleyball";
const copyName = "Falcons Volleyball";
const drive = "Winter tournament";
const other = "Falcons tournament";
const desktop = { width: 1366, height: 940 };
async function visit(page, path, status = 200) {
  assert.equal(new URL(path, origin).origin, origin);
  const response = await page.goto(origin + path);
  assert.equal(response.status(), status, path);
  assert.equal(response.headers()["x-portal-revision"], revision);
  if (status === 403) log.denials.push(path);
}

async function click(page, button, name) {
  const [response] = await Promise.all([page.waitForNavigation(), button.click()]);
  assert.equal(response.status(), 200, name + " failed");
  assert.equal(response.headers()["x-portal-revision"], revision);
  assert.equal(new URL(page.url()).origin, origin);
  if (name !== "login") log.posts.push(name);
}

async function signIn(person) {
  const page = await browser.newPage({ viewport: desktop, serviceWorkers: "block" });
  page.setDefaultTimeout(12000);
  page.on("pageerror", () => log.errors++);
  await page.route("**/*", route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    log.errors++;
    return route.abort();
  });
  await visit(page, "/");
  await page.fill("input[name=account]", person);
  await page.fill("input[name=passcode]", codes[person]);
  await click(page, page.locator("button[value=login]"), "login");
  assert.equal(await page.locator("header .logout").count(), 1);
  log.signedIn.push(person);
  return page;
}

async function shot(page, label, widths = [1366, 390]) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 920 });
    const actual = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.documentElement.scrollWidth;
    });
    assert.equal(actual, width, label + " overflow at " + width);
    assert.doesNotMatch(await body(page), /\u2014/);
    const file = label + "-" + width + ".png";
    await page.screenshot({ path: resolve(output, file), fullPage: true, animations: "disabled" });
    log.screenshots.push(file);
    process.stdout.write(file + "\n");
  }
  await page.setViewportSize(desktop);
}

async function submit(page, action, values = {}, scope = page) {
  const button = scope.locator('button[name=action][value="' + action + '"]');
  assert.equal(await button.count(), 1, action);
  const form = button.locator("xpath=ancestor::form");
  const details = form.locator("xpath=ancestor::details[1]");
  if (await details.count() && !await details.evaluate(d => d.open)) await details.locator("summary").first().click();
  for (const [key, value] of Object.entries(values)) {
    const input = form.locator('[name="' + key + '"]');
    if (typeof value === "object") await input.selectOption(value);
    else await input.fill(value);
  }
  assert.ok(await form.evaluate(el => el.checkValidity()), action);
  await click(page, button, action);
}

async function readTeam(page, id, name) {
  await visit(page, "/team/" + id);
  assert.equal(await page.locator("h1").innerText(), name);
  assert.ok((await body(page)).includes(story));
  assert.deepEqual(await page.locator(".fr-deals li").allTextContents(), deals.split("\n"));
  assert.equal(await page.locator(".fr-figures .money").last().textContent(), "$2,400.00");
}

async function checkFamily(page, status, id) {
  await visit(page, "/?page=fundraisers");
  const card = page.locator(".fr-cards article").filter({ hasText: drive });
  assert.equal(await card.count(), 1);
  assert.match(await card.innerText(), /Mia Lane/);
  assert.equal(await card.locator(".badge").textContent(), status);
  assert.doesNotMatch(await body(page), /Avery King|Falcons tournament|Campaign leaderboard/);
  if (status === "Active") assert.equal(await card.locator("a").getAttribute("href"), id);
  else assert.equal(await card.locator("a").count(), 0);
}

async function walk() {
  const admin = await signIn("coordinator");
  await visit(admin, groups);
  await submit(admin, "team-create", { name: teamName, story, goal: "2400", deals });
  const team = new URL(admin.url()).searchParams.get("team");
  assert.ok(team);
  await readTeam(admin, team, teamName);
  await shot(admin, "01-team");
  await visit(admin, groups + "&team=" + team);
  await submit(admin, "team-duplicate", { name: copyName });
  const duplicate = new URL(admin.url()).searchParams.get("team");
  assert.ok(duplicate && duplicate !== team);
  await readTeam(admin, duplicate, copyName);
  await shot(admin, "02-copy");
  await visit(admin, groups + "&team=" + team);
  await submit(admin, "team-edit", { story: "The Comets now need new equipment." });
  await readTeam(admin, duplicate, copyName);
  await visit(admin, groups + "&team=owls");
  await admin.locator("#create-fundraiser summary").click();
  await shot(admin, "03-setup", [1366, 768, 390, 320]);
  await submit(admin, "fundraiser-create", { name: drive, start: "2026-12-01", end: "2027-02-28", story,
    goal: "2400", deals });
  const campaign = new URL(admin.url()).searchParams.get("campaign");
  assert.ok(campaign);
  const shared = "/share/" + campaign;
  await visit(admin, "/?page=preview&campaign=" + campaign);
  assert.equal(await admin.locator(".fr-ranking[aria-label='By participant'] li").count(), 2);
  assert.ok((await body(admin)).includes("Paused"));
  await visit(admin, shared, 403);
  const overview = "/?page=overview&campaign=" + campaign;
  await visit(admin, overview);
  await submit(admin, "resume");
  await visit(admin, shared);
  const people = admin.locator(".fr-ranking[aria-label='By participant'] a");
  const mia = await people.filter({ hasText: "Mia Lane" }).getAttribute("href");
  const avery = await people.filter({ hasText: "Avery King" }).getAttribute("href");
  assert.equal(await admin.locator(".fr-figures .money").first().textContent(), "$0.00");
  await visit(admin, overview);
  await submit(admin, "record-test-sale", { receipt: "TEST-SNOW-1", productId: { value: "direct" },
    participantId: { value: mia.split("/").pop() }, amount: "175", refund: "5" });
  await submit(admin, "record-test-sale", { receipt: "TEST-SNOW-2", productId: { value: "card" },
    participantId: { value: avery.split("/").pop() }, quantity: "3", amount: "75" });
  await shot(admin, "04-earnings");
  const coach = await signIn("coach");
  await visit(coach, "/?page=challenges&campaign=" + campaign);
  await submit(coach, "create", { title: "First to ten cards", prize: "Team sweatshirt" });
  await visit(coach, shared);
  assert.deepEqual(await coach.locator(".fr-figures .money").allTextContents(), ["$250.00", "$5.00", "$2,400.00"]);
  assert.match(await body(coach), /First to ten cards/);
  assert.match(await coach.locator(".fr-ranking[aria-label='By participant'] li").first().innerText(), /Mia Lane/);
  await shot(coach, "05-leaderboard", [1366, 768, 390, 320]);
  await visit(coach, mia);
  assert.deepEqual(await coach.locator(".fr-figures .money").allTextContents(), ["$175.00", "$5.00", "$2,400.00"]);
  await shot(coach, "06-participant", [1366, 768, 390, 320]);
  await visit(coach, "/?page=share&campaign=" + campaign);
  assert.equal(await coach.locator('img[src^="data:image/svg+xml"]').count(), 3);
  await visit(coach, "/team/" + duplicate, 403);
  const parent = await signIn("parent");
  await checkFamily(parent, "Active", mia);
  await shot(parent, "07-parent", [1366, 390, 320]);
  await visit(parent, mia);
  assert.doesNotMatch(await body(parent), /Avery King|Campaign leaderboard|TEST-SNOW/);
  await shot(parent, "08-child", [390]);
  for (const path of [shared, avery, "/team/" + team, groups]) await visit(parent, path, 403);
  await visit(admin, groups + "&team=owls");
  const row = admin.locator('[data-campaign="' + campaign + '"]');
  await submit(admin, "fundraiser-duplicate", { name: other, teamId: { value: duplicate } }, row);
  const copied = new URL(admin.url()).searchParams.get("campaign");
  assert.ok(copied && copied !== campaign);
  await submit(admin, "resume");
  await visit(admin, "/share/" + copied);
  assert.deepEqual(await admin.locator(".fr-figures .money").allTextContents(), ["$0.00", "$0.00", "$2,400.00"]);
  assert.deepEqual(await admin.locator(".fr-deals li").allTextContents(), deals.split("\n"));
  assert.ok((await body(admin)).includes(story));
  assert.doesNotMatch(await body(admin), /Mia Lane|Avery King|Team sweatshirt/);
  await shot(admin, "09-fundraiser-copy");
  await visit(coach, overview);
  await submit(coach, "pause");
  await checkFamily(parent, "Paused", mia);
  await visit(parent, mia, 403);
  await submit(coach, "resume");
  await submit(coach, "extend", { end: "2027-03-01" });
  await submit(coach, "end");
  await checkFamily(parent, "Ended", mia);
  await shot(parent, "10-ended", [390]);
  log.records = { team, duplicate, campaign, copied, mia, avery };
}

async function verifyReopen() {
  const previous = JSON.parse(await readFile(resolve(output, "checks.json"), "utf8"));
  assert.ok(previous.passed && previous.revision === revision);
  const { duplicate, campaign, copied, mia } = previous.records;
  const admin = await signIn("coordinator");
  await readTeam(admin, duplicate, copyName);
  await visit(admin, "/share/" + copied);
  assert.equal(await admin.locator("h1").textContent(), other);
  await visit(admin, "/?page=overview&campaign=" + campaign);
  assert.deepEqual(await admin.locator(".metrics .money").allTextContents(), ["$250.00", "$5.00"]);
  assert.match(await body(admin), /2027-03-01/);
  const parent = await signIn("parent");
  await checkFamily(parent, "Ended", mia);
  await visit(parent, mia, 403);
  log.records = previous.records;
}

try {
  if (reopen) await verifyReopen();
  else await walk();
  assert.equal(log.errors, 0);
  log.passed = true;
} finally {
  await browser.close();
  await writeFile(resolve(output, reopen ? "restart.json" : "checks.json"), JSON.stringify(log, null, 2) + "\n", { mode: 0o600 });
}
