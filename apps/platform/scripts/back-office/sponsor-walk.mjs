/* global document */
// Fresh local TEST accounts only. Use --reopen after a server restart to
// verify the saved tier change and removal without submitting another edit.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import process from "node:process";
import { URL, URLSearchParams } from "node:url";

const { PORTAL_KEYS_DIR, EXPECTED_PORTAL_REVISION: revision } = process.env;
assert.ok(PORTAL_KEYS_DIR && !process.env.CODEX_PREVIEW_HOST && !process.env.NETLIFY &&
  !process.env.VERCEL && process.env.NODE_ENV !== "production", "Use a dedicated local TEST server.");
assert.match(revision ?? "", /^[0-9a-f]{40}$/);
const port = Number(process.env.PORT ?? 3100);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
const origin = new URL("http://127.0.0.1:" + port).origin;
const output = resolve(process.env.BOSS_TEST_OUTPUT ?? ".next/sponsor-walk");
await mkdir(output, { recursive: true, mode: 0o700 });
const save = (file, data) => writeFile(resolve(output, file), data, { mode: 0o600 });
const codes = JSON.parse(await readFile(resolve(PORTAL_KEYS_DIR, "accounts.json"), "utf8"));
const reopen = process.argv.includes("--reopen");
const log = { revision, origin, reopen, signedIn: [], submissions: [], reads: [], screenshots: [], errors: 0, passed: false };
const desktop = { width: 1366, height: 930 };
const manage = "/?page=sponsors&campaign=fall";
const initial = [
  ["Birch Street Books", "Bronze"], ["Cedar Hill Bakery", "Silver"],
  ["North Lake Cycles", "Gold"], ["Summit Athletics", "Platinum"],
];
const updated = [[initial[0][0], "Gold"], ...initial.slice(2)];
const { chromium } = createRequire(import.meta.url)(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright-core");
const browser = await chromium.launch({ headless: true, executablePath: process.env.BOSS_TEST_BROWSER_EXECUTABLE });

async function check(page, response, status = 200) {
  assert.equal(new URL(page.url()).origin, origin);
  assert.equal(response.status(), status, page.url());
  assert.equal(response.headers()["x-portal-revision"], revision);
  assert.doesNotMatch(await page.locator("body").innerText(), /\u2014/);
}

async function visit(page, path, status) {
  await check(page, await page.goto(origin + path), status);
  assert.equal(page.url(), origin + path);
}

async function submit(page, button) {
  const [response] = await Promise.all([page.waitForNavigation(), button.click()]);
  await check(page, response);
}

async function login(account) {
  const page = await browser.newPage({ viewport: desktop, serviceWorkers: "block" });
  page.on("pageerror", () => log.errors++);
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin) {
      if (request.method() === "GET") return route.continue();
      if (request.method() === "POST" && url.pathname === "/") {
        const actions = new URLSearchParams(request.postData()).getAll("action");
        if (actions.length === 1 && actions[0] === "login") return route.continue();
        if (!reopen && url.searchParams.get("page") === "sponsors" && url.searchParams.get("campaign") === "fall" &&
            actions.length === 1 && ["sponsor-add", "sponsor-update", "sponsor-remove"].includes(actions[0])) {
          log.submissions.push(actions[0]);
          return route.continue();
        }
      }
    }
    log.errors++;
    return route.abort();
  });
  await visit(page, "/");
  assert.ok(codes[account], "Missing synthetic account");
  await page.locator("input[name=account]").fill(account);
  await page.locator("input[name=passcode]").fill(codes[account]);
  await submit(page, page.locator("button[value=login]"));
  assert.equal(await page.locator("input[name=passcode]").count(), 0);
  log.signedIn.push(account);
  return page;
}

async function capture(page, label) {
  await page.mouse.move(0, 0);
  for (const width of [desktop.width, 390]) {
    await page.setViewportSize({ width, height: desktop.height });
    const actual = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.documentElement.scrollWidth;
    });
    assert.equal(actual, width, label + " overflows");
    const file = label + "-" + width + ".png";
    await save(file, await page.screenshot({ fullPage: true, animations: "disabled" }));
    log.screenshots.push(file);
    process.stdout.write(file + "\n");
  }
  await page.setViewportSize(desktop);
}

const rows = page => page.locator("main [data-sponsor]");
const sponsor = (page, name) => rows(page).filter({ hasText: name });

async function edit(page, action, name, tier) {
  const scope = action === "sponsor-add" ? page : sponsor(page, name);
  const form = scope.locator('form:has([name=action][value="' + action + '"])');
  assert.equal(await form.count(), 1, action);
  const details = form.locator("xpath=ancestor::details[1]");
  if (await details.count() && !await details.evaluate(node => node.open)) await details.locator("summary").first().click();
  if (action === "sponsor-add") await form.locator("input[name=name]").fill(name);
  if (tier) await form.locator("select[name=tier]").selectOption(tier.toLowerCase());
  assert.ok(await form.evaluate(node => node.checkValidity()));
  await submit(page, form.locator("button"));
}

async function verify(page, path, expected, label) {
  await visit(page, path);
  assert.equal(await rows(page).count(), expected.length, path);
  const visible = [];
  for (const [name, tier] of expected) {
    const item = sponsor(page, name);
    assert.equal(await item.count(), 1, name + " on " + path);
    const text = await item.innerText();
    assert.ok(text.includes(name), path);
    assert.deepEqual(text.match(/\b(?:bronze|silver|gold|platinum)\b/gi)?.map(t => t.toLowerCase()), [tier.toLowerCase()], path);
    visible.push({ name, tier });
  }
  for (const [name] of initial) {
    if (!expected.some(([item]) => item === name)) assert.ok(!(await page.locator("main").innerText()).includes(name));
  }
  log.reads.push({ path, visible });
  if (label) await capture(page, label);
}

try {
  const coordinator = await login("coordinator");
  const org = await login("org-admin");
  const parent = await login("parent");
  const views = [
    [coordinator, manage, "controls"], [org, "/?page=organization", "organization"],
    [coordinator, "/share/fall", "fundraiser"], [parent, "/share/fall/fall-owls-mia", "participant"],
  ];
  if (!reopen) {
    await verify(coordinator, manage, []);
    for (const [name, tier] of initial) await edit(coordinator, "sponsor-add", name, tier);
    for (const [page, path, label] of views) await verify(page, path, initial, label);
    await visit(coordinator, manage);
    await edit(coordinator, "sponsor-update", ...updated[0]);
    await edit(coordinator, "sponsor-remove", initial[1][0]);
    assert.deepEqual(log.submissions, [...Array(4).fill("sponsor-add"), "sponsor-update", "sponsor-remove"]);
  }
  for (const [page, path] of views) await verify(page, path, updated);
  await verify(coordinator, "/share/winter", []);
  await visit(parent, manage, 403);
  log.parentEditStatus = 403;
  assert.equal(log.errors, 0);
  log.passed = true;
} finally {
  await browser.close();
  await save(reopen ? "reopen.json" : "checks.json", JSON.stringify(log, null, 2) + "\n");
}
