/* global document, window, URL, console */
// Run with the same private key directory and Chromium settings as staff-walkthrough.mjs.
// No traces, login screenshots, request bodies or session data in the evidence.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import process from "node:process";

const env = process.env;
const host = env.CODEX_PREVIEW_HOST;
const revision = env.EXPECTED_PORTAL_REVISION;
if (host) {
  assert.equal(host, "deploy-preview-67--thebossplatform.netlify.app");
  assert.match(revision ?? "", /^[a-f0-9]{40}$/);
}
const origin = host ? "https://" + host : "http://127.0.0.1:" + Number(env.PORT ?? 3000);
const codes = JSON.parse(readFileSync(resolve(env.PORTAL_KEYS_DIR ?? ".next/portal-preview", "accounts.json"), "utf8"));
const out = resolve(env.BOSS_TEST_OUTPUT ?? ".next/portal-merchant");
mkdirSync(out, { recursive: true, mode: 0o700 });
const { chromium } = createRequire(import.meta.url)(env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright-core");
const browser = await chromium.launch({ headless: true, executablePath: env.BOSS_TEST_BROWSER_EXECUTABLE });
const log = { origin, revision, passed: false, screens: [], denials: [] };
const failures = [];
let stage = "sign-in";

async function signIn(id) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.setDefaultTimeout(host ? 30000 : 10000);
  await page.route("**/*", route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    failures.push("external request");
    return route.abort();
  });
  page.on("pageerror", () => failures.push("browser error"));
  // Check the revision before typing any code, even on the first load.
  const response = await page.goto(origin + "/");
  assert.equal(response.status(), 200);
  assert.equal(page.url(), origin + "/");
  const current = response.headers()["x-portal-revision"];
  assert.ok(current);
  log.revision ??= current;
  assert.equal(current, log.revision);
  page.on("response", response => {
    if (response.status() >= 400 || response.headers()["x-portal-revision"] !== log.revision) {
      failures.push("unexpected response");
    }
  });
  assert.equal(await page.title(), "BOSS | Private preview");
  assert.ok(codes[id]);
  await page.getByLabel("Test account").fill(id);
  await page.getByLabel("Access code").fill(codes[id]);
  await page.getByRole("button", { name: /Sign in/ }).click();
  await page.locator("nav.rail").waitFor();
  return page;
}

async function shot(page, name) {
  stage = name;
  await page.locator(".merchant").waitFor();
  await page.waitForLoadState("load");
  assert.equal(new URL(page.url()).origin, origin);
  assert.equal(await page.locator("input[name=passcode]").count(), 0);
  assert.match(await page.locator("main").innerText(), /Preview only · Payments off/);
  for (const width of [320, 390, 768, 1366]) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
    await page.mouse.move(0, 0);
    await page.evaluate(async () => { await document.fonts.ready; window.scrollTo(0, 0); });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    if (width === 390 || width === 1366) {
      const file = name + "-" + width + ".png";
      await page.screenshot({ path: resolve(out, file), fullPage: true });
      log.screens.push(file);
    }
  }
}

async function denied(page, owner) {
  const response = await page.request.get(origin + "/?view=merchant&owner=" + owner, { maxRedirects: 0 });
  assert.equal(response.status(), 403);
  assert.equal(response.headers()["x-portal-revision"], log.revision);
  log.denials.push(owner);
}

try {
  const page = await signIn("org-admin");
  stage = "organization admin";
  await page.getByRole("navigation", { name: "Portal" }).getByRole("link", { name: "Staff dashboard" }).click();
  await page.getByRole("link", { name: "View settlements" }).click();
  await denied(page, "team-owls");
  await shot(page, "01-settlements");
  await page.getByRole("link", { name: /Start merchant setup|Edit setup/ }).click();
  await page.getByRole("checkbox").check();
  await shot(page, "02-profile");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("radio", { name: /7164/ }).check();
  await shot(page, "03-bank");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("checkbox").check();
  assert.match(await page.locator(".setup-form").innerText(), /7164/);
  await shot(page, "04-review");
  await page.getByRole("button", { name: "Finish preview" }).click();
  await page.locator(".settlement-bank").waitFor();
  await page.reload();
  const bank = await page.locator(".settlement-bank").innerText();
  for (const value of ["7164", "Complete", "Not connected"]) assert.ok(bank.includes(value));
  await shot(page, "05-dashboard");
  await page.locator("summary").filter({ hasText: "Tournament fees" }).click();
  const details = await page.locator("details[open]").innerText();
  for (const value of ["LD-1222", "LD-1216", "$1,409.20", "$1,771.75"]) assert.ok(details.includes(value));
  await shot(page, "06-fund-detail");
  await page.getByRole("button", { name: "Sign out" }).click();
  stage = "team administrator";
  const team = await signIn("team-admin");
  await team.goto(origin + "/?view=teams&team=owls&tab=Team+funds");
  await team.getByRole("link", { name: "View settlements" }).click();
  await denied(team, "org-district");
  const content = await team.locator(".merchant").innerText();
  assert.match(content, /6293/);
  assert.doesNotMatch(content, /7164|Lake District/);
  await shot(team, "07-team");
  await team.getByRole("button", { name: "Sign out" }).click();
  assert.deepEqual(failures, []);
  log.passed = true;
  console.log("Merchant preview passed", origin, log.revision, log.screens.length, "screens");
} catch {
  console.error("Merchant preview failed during", stage);
  process.exitCode = 1;
} finally {
  writeFileSync(resolve(out, "checks.json"), JSON.stringify(log, null, 2));
  await browser.close();
}
