/* global document */
// Disposable local PostgreSQL and synthetic identities only. Never use a hosted review.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import process from "node:process";
import { URL } from "node:url";

assert.ok(!process.env.CODEX_PREVIEW_HOST && !process.env.NETLIFY && !process.env.VERCEL &&
  process.env.NODE_ENV !== "production", "Use a local TEST server only.");
const port = Number(process.env.PORT ?? 3100);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
const origin = new URL("http://127.0.0.1:" + port).origin;
const revision = process.env.EXPECTED_PORTAL_REVISION ??
  execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
assert.match(revision, /^[a-f0-9]{40}$/);
const accounts = JSON.parse(await readFile(resolve(process.env.PORTAL_KEYS_DIR ?? ".next/back-office", "accounts.json"), "utf8"));
const output = resolve(process.env.BOSS_TEST_OUTPUT ?? ".next/back-office-board-walk");
await mkdir(output, { recursive: true, mode: 0o700 });
const save = (file, data) => writeFile(resolve(output, file), data, { mode: 0o600 });
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright-core");
const browser = await chromium.launch({ headless: true, executablePath: process.env.BOSS_TEST_BROWSER_EXECUTABLE });
const desktop = { width: 1366, height: 930 };
const checks = {
  origin, revision, signedIn: [], submissions: [], board: [], fixtures: [], payouts: [], screenshots: [],
  rejectedRequests: 0, pageErrors: 0, passed: false,
};
const intake = {
  name: "Sam’s library mission", individual: "Sam T.", destination: "San Mateo, Costa Rica",
  why: "I’m joining the Lake District team to help open a school library in San Mateo. We’ll stock the shelves with storybooks in Spanish and English for children in grades one through five.",
  purpose: "Books, shelving and local transportation for the library team.",
  endsOn: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
  goal: "780", start: "10", increment: "10", tileCount: "12", holdMinutes: "9",
  platformPercent: "10", processingPercent: "3.5", agreement: "TEST-LIBRARY-" + Date.now(),
};

async function verify(page, response, label) {
  assert.equal(new URL(page.url()).origin, origin);
  assert.equal(response?.status(), 200, label);
  assert.equal(response.headers()["x-portal-revision"], revision, "Unexpected local revision for " + label);
  assert.equal(checks.rejectedRequests, 0);
  assert.doesNotMatch(await page.locator("body").innerText(), /\u2014/);
}

async function visit(page, path) {
  await verify(page, await page.goto(origin + path), path);
  assert.equal(new URL(page.url()).pathname, path);
}

async function click(page, button, label) {
  assert.equal(await button.count(), 1, label);
  assert.ok(await button.evaluate(b => b.form?.method === "post" && b.form.getAttribute("action") === "/"), label);
  const [response] = await Promise.all([page.waitForNavigation(), button.click()]);
  await verify(page, response, label);
}

async function signIn(account, path) {
  const context = await browser.newContext({ viewport: desktop, serviceWorkers: "block" });
  await context.route("**/*", async route => {
    const request = route.request();
    function reject() {
      checks.rejectedRequests++;
      return route.abort();
    }
    if (new URL(request.url()).origin !== origin) return reject();
    // Check every redirect before Chromium can follow it, including login and POST redirects.
    const response = await route.fetch({ maxRedirects: 0 });
    const location = response.headers().location;
    if (location && new URL(location, request.url()).origin !== origin) return reject();
    return route.fulfill({ response });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror", () => checks.pageErrors++);
  await visit(page, path);
  const form = page.locator('form[method="post"][action="/"]:has(input[name=account])');
  assert.equal(await form.count(), 1);
  assert.equal(await form.locator("input[name=returnTo]").inputValue(), path);
  assert.ok(accounts[account], "Missing TEST account " + account);
  await form.locator("input[name=account]").fill(account);
  await form.locator("input[name=passcode]").fill(accounts[account]);
  await click(page, form.getByRole("button", { name: /Sign in/i }), account);
  assert.equal(new URL(page.url()).pathname, path);
  assert.equal(await page.locator("input[name=passcode]").count(), 0);
  assert.equal(await page.locator("header .logout").count(), 1);
  checks.signedIn.push(account);
  return page;
}

function actionForm(page, action) {
  return page.locator('form[method="post"][action="/"]:has([name=action][value="mission-' + action + '"])');
}

async function submit(page, action, outcome) {
  let form = actionForm(page, action);
  if (outcome) form = form.filter({ has: page.locator('[name=outcome][value="' + outcome + '"]') });
  const label = outcome ? action + "-" + outcome : action;
  assert.equal(await form.count(), 1, label);
  assert.equal(await form.locator("input[name=csrf]").count(), 1);
  const selector = 'button[name=action][value="mission-' + action + '"]';
  const button = await form.locator(selector).count() ? form.locator(selector) : form.locator("button");
  await click(page, button, label);
  checks.submissions.push(label);
}

async function capture(page, stage, widths = [1366, 768, 390, 320]) {
  await page.mouse.move(0, 0);
  for (const width of widths) {
    await page.setViewportSize({ width, height: width >= 768 ? 930 : 844 });
    const actual = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.documentElement.scrollWidth;
    });
    assert.equal(actual, width, stage + " overflow at " + width);
    const file = stage + "-" + width + ".png";
    await save(file, await page.screenshot({ fullPage: true, animations: "disabled" }));
    checks.screenshots.push({ stage, width, file });
    process.stdout.write(file + "\n");
  }
  await page.setViewportSize(desktop);
}

async function createMission(page) {
  const form = actionForm(page, "create");
  assert.equal(await form.locator("input[name=type]").inputValue(), "missions-trip");
  for (const [key, value] of Object.entries(intake)) {
    const input = form.locator('[name="' + key + '"]');
    if (key.endsWith("Percent")) assert.equal(await input.inputValue(), "");
    await input.fill(value);
  }
  assert.ok(await form.evaluate(f => f.checkValidity()));
  await capture(page, "mission-intake");
  await submit(page, "create");
  const path = new URL(page.url()).pathname;
  assert.match(path, /^\/missions\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/);
  const give = path.replace("/missions/", "/give/");
  assert.equal(await page.locator('a[href="' + give + '"]').count(), 0);
  return { path, give };
}

const tile = page => page.locator('[data-tile="10"]');
async function board(page, account, stage, state, cart) {
  const claimed = state === "claimed" ? 1 : 0;
  const enabled = await tile(page).isEnabled();
  const raised = await page.locator(".board-progress .money").textContent();
  assert.equal(await page.locator("[data-tile]").count(), 12);
  assert.equal(await tile(page).getAttribute("data-state"), state, stage);
  assert.equal(await page.locator('[data-claimed="' + claimed + '"]').count(), 1, stage);
  if (cart) assert.equal(await page.locator('[data-cart="' + cart + '"]').count(), 1, stage);
  assert.equal(await tile(page).locator(".money").textContent(), "$100.00");
  assert.equal(raised, claimed ? "$100.00" : "$0.00");
  const standing = page.getByRole("region", { name: "Campaign leaderboard" });
  assert.ok((await standing.innerText()).includes(intake.individual));
  assert.deepEqual(await standing.locator(".money").allTextContents(), [raised, "$0.00"]);
  if (account === "trial-two") assert.equal(enabled, state === "available");
  if (cart === "reserved" || cart === "awaiting_payment") {
    const clock = page.locator("[data-expiry]");
    const expires = await clock.getAttribute("data-expiry");
    const remaining = Date.parse(expires) - Number(await clock.getAttribute("data-now"));
    if (cart === "reserved") {
      assert.ok(remaining > 480000 && remaining <= 540000, "Expected a fresh nine-minute hold.");
      checks.holdExpires = expires;
    }
    assert.equal(expires, checks.holdExpires, "Preparation and authorization must not extend the hold.");
    assert.ok(remaining > 0);
    assert.match(await clock.innerText(), /^\d+:\d{2} left$/);
  }
  assert.equal(await page.locator('[name=action][value="mission-fixture"]').count(), 0);
  assert.ok(!(await page.content()).includes(intake.agreement), "Private agreement exposed on supporter page.");
  checks.board.push({ account, stage, tile: 10, state, cart, enabled, claimed, raised });
}

async function payout(page, stage) {
  const run = page.locator('article[data-stage="' + stage + '"]');
  assert.equal(await run.count(), 1, stage);
  const values = await run.locator(".money").allTextContents();
  assert.deepEqual(values, ["$100.00", "$0.00", "$10.00", "$3.50", "$86.50", "$0.00", "$0.00"], stage);
  const [gross, refunds, platform, processing, organization, personal, variance] = values;
  checks.payouts.push({ stage, gross, refunds, platform, processing, organization, personal, variance });
}

try {
  const coordinator = await signIn("coordinator", "/missions");
  const { path, give } = await createMission(coordinator);
  const admin = await signIn("platform-admin", path);
  await submit(admin, "accept");
  assert.equal(await actionForm(admin, "accept").count(), 0);
  assert.equal(await admin.locator('a[href="' + give + '"]').count(), 1);

  const first = await signIn("trial-one", give);
  const second = await signIn("trial-two", give);
  const content = await first.locator("main").innerText();
  for (const text of [intake.name, intake.individual, intake.destination, intake.why, intake.purpose, "Lake District"]) {
    assert.ok(content.includes(text));
  }
  assert.equal(await first.locator("time[datetime='" + intake.endsOn + "']").count(), 1);
  assert.equal(await first.locator(".mission-hero .money").textContent(), "$780.00");
  const amounts = await first.locator("[data-tile] .money").allTextContents();
  assert.deepEqual(amounts, Array.from({ length: 12 }, (_, i) => "$" + (i + 1) * 10 + ".00"));
  checks.mission = { name: intake.name, destination: intake.destination, endsOn: intake.endsOn, amounts };
  await board(first, "trial-one", "initial", "available");
  await board(second, "trial-two", "initial", "available");
  await capture(first, "mission-fundraiser");
  await click(first, tile(first), "Select tile 10");
  checks.submissions.push("select-10");
  assert.equal(await first.locator('[data-cart="selection"]').count(), 1);
  assert.equal(await tile(first).getAttribute("aria-pressed"), "true");
  assert.equal(await actionForm(first, "reserve").locator("button").innerText(), "Hold for 9 minutes");
  await submit(first, "reserve");
  await board(first, "trial-one", "hold", "reserved", "reserved");
  await visit(second, give);
  await board(second, "trial-two", "hold", "reserved");
  await submit(first, "prepare");
  await board(first, "trial-one", "prepared", "reserved", "awaiting_payment");

  for (const outcome of ["authorized", "captured"]) {
    await visit(admin, path);
    await submit(admin, "fixture", outcome);
    assert.equal(await admin.locator('li[data-outcome="' + outcome + '"]').count(), 1);
    checks.fixtures.push(outcome);
    await capture(admin, "fixture-" + outcome, [1366]);
    const captured = outcome === "captured";
    const state = captured ? "claimed" : "reserved";
    await visit(first, give);
    await board(first, "trial-one", outcome, state, captured ? "confirmed" : "awaiting_payment");
    await visit(second, give);
    await board(second, "trial-two", outcome, state);
    await capture(first, captured ? "mission-verified-claim" : "mission-authorized-hold");
    await capture(second, "second-supporter-" + state, [390]);
  }

  await visit(coordinator, path);
  await submit(coordinator, "calculate");
  await payout(coordinator, "calculated");
  await visit(admin, path);
  await submit(admin, "approve");
  await payout(admin, "approved");
  await submit(admin, "run");
  await visit(admin, path);
  await payout(admin, "ran");
  assert.equal(await actionForm(admin, "run").count(), 0);
  await capture(admin, "mission-test-payout");
  for (const page of [coordinator, admin, first, second]) {
    await click(page, page.locator("header .logout"), "logout");
    assert.equal(await page.locator("input[name=passcode]").count(), 1);
    // Stop new requests before draining intercepted assets on the signed-out page.
    // Closing the context earlier can dispose a response while route.fulfill uses it.
    await page.close();
    await page.context().unrouteAll({ behavior: "wait" });
    await page.context().close();
  }
  assert.equal(checks.pageErrors, 0);
  assert.equal(checks.rejectedRequests, 0);
  checks.passed = true;
} finally {
  await browser.close();
  await save("checks.json", JSON.stringify(checks, null, 2) + "\n");
}
