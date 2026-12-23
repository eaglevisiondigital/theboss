// Run against a fresh synthetic portal. No real accounts, redemptions or transactions.
/* global document, window, URL, console */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import process from "node:process";

const env = process.env;
const host = env.CODEX_PREVIEW_HOST;
const port = Number(env.PORT ?? 3000);
if (host && host !== "deploy-preview-66--thebossplatform.netlify.app") throw Error("Unexpected preview host.");
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error("Invalid port.");
const origin = host ? "https://" + host : "http://127.0.0.1:" + port;
const revision = env.EXPECTED_PORTAL_REVISION ?? (host ? "" :
  execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim());
if (!/^[a-f0-9]{40}$/.test(revision)) throw Error("Supply the expected full portal revision.");
const out = resolve(env.BOSS_TEST_OUTPUT ?? ".next/portal-discounts");
mkdirSync(out, { recursive: true, mode: 0o700 });
const report = resolve(out, "checks.json");
if (existsSync(report)) throw Error("Use a fresh BOSS_TEST_OUTPUT.");
const log = { origin, revision, passed: false, checks: [], shots: [], denials: [] };
let stage = "browser setup";
function check(next) {
  log.checks.push(stage);
  stage = next;
}

const desktop = { width: 1320, height: 960 };
const mobile = { width: 390, height: 844 };
const staff = "/?view=staff&scope=platform-admin";
const deals = "/?view=discounts&tab=deals";
const travel = deals + "&category=Travel";
const favorites = "/?view=discounts&tab=favorites";
const merchant = "Prairie Lodge " + randomUUID().slice(0, 5).toUpperCase();
const saving = "15% off a two-night stay";
const vendor = "Away games";
const own = '[aria-label="BOSS deals"]';
const samples = '[aria-label="Vendor catalog"]';
const rule = "One year of access with a Discounts purchase or $25+ in support.";

function verify(response, status = 200) {
  assert.equal(new URL(response.url()).origin, origin);
  assert.equal(response.status(), status);
  assert.equal(response.headers()["x-portal-revision"], revision);
}
async function visit(page, path) {
  const response = await page.goto(origin + path);
  verify(response);
  assert.equal(page.url(), origin + path);
}
async function click(page, control) {
  const [response] = await Promise.all([page.waitForNavigation({ waitUntil: "load" }), control.click()]);
  verify(response);
  const previous = response.request().redirectedFrom();
  if (previous) verify(await previous.response(), 303);
  assert.equal(new URL(page.url()).origin, origin);
}
async function login(browser, id) {
  check("verify preview and sign in as " + id);
  const page = await browser.newPage({ viewport: desktop, serviceWorkers: "block" });
  page.setDefaultTimeout(host ? 30000 : 15000);
  await page.context().route("**/*", route => new URL(route.request().url()).origin === origin ?
    route.continue() : route.abort());
  await visit(page, "/");
  assert.equal(await page.title(), "BOSS | Private preview");
  const form = page.locator('form[method="post"][action="/"]');
  assert.equal(await form.count(), 1);
  const code = JSON.parse(readFileSync(resolve(env.PORTAL_KEYS_DIR ?? ".next/portal-preview", "accounts.json"), "utf8"))[id];
  assert.ok(typeof code === "string" && code.length === (host ? 43 : 32));
  await form.locator("[name=account]").fill(id);
  await form.locator("[name=passcode]").fill(code);
  await click(page, form.locator("button[value=login]"));
  assert.equal(await page.locator("nav.rail").count(), 1);
  return page;
}
async function denied(page, path, form) {
  const url = origin + path;
  const response = form ? await page.request.post(url, { form, headers: { origin }, maxRedirects: 0 }) :
    await page.request.get(url, { maxRedirects: 0 });
  verify(response, 403);
  log.denials.push({ path, method: form ? "POST" : "GET", status: response.status() });
}
async function shot(page, name, size, pair) {
  check("capture " + name);
  await page.setViewportSize(size);
  await page.mouse.move(1, 1);
  await page.evaluate(async () => { await document.fonts.ready; window.scrollTo(0, 0); });
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  if (height > size.height) await page.setViewportSize({ width: size.width, height });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), size.width);
  assert.equal(await page.locator("[name=passcode]").count(), 0);
  const boxes = [];
  if (pair) {
    for (const selector of pair) {
      const box = await page.locator(selector).boundingBox();
      assert.ok(box && box.width > 0 && box.height > 0);
      boxes.push(box);
    }
    const [a, b] = boxes;
    if (size.width === desktop.width) assert.ok(a.x + a.width < b.x && Math.abs(a.y - b.y) < 2);
    else assert.ok(a.y + a.height < b.y && Math.abs(a.x - b.x) < 2);
  }
  const url = page.url();
  assert.equal(new URL(url).origin, origin);
  const png = await page.screenshot({ fullPage: true });
  verify(await page.request.get(url.split("#")[0], { maxRedirects: 0 }));
  const file = name + ".png";
  writeFileSync(resolve(out, file), png, { mode: 0o600 });
  log.shots.push({ file, path: url.slice(origin.length), width: size.width, height, boxes });
  await page.setViewportSize(desktop);
}

async function account(page, source, day) {
  check("one year from " + source);
  await visit(page, "/?view=discounts&tab=account");
  assert.equal(await page.locator(".deal-access span").innerText(), rule);
  assert.ok((await page.locator(".deal-page").innerText()).includes(source === "purchase" ?
    "You purchased a year of access." : "You gave at least $25 to support kids."));
  assert.deepEqual(await page.locator("dd time").allTextContents(),
    ["December " + day + ", 2026", "December " + day + ", 2027"]);
  await shot(page, "access-" + source, mobile);
}
async function separate(page, showOwn, showVendor) {
  const left = await page.locator(own).innerText();
  const right = await page.locator(samples).innerText();
  assert.equal(left.includes(merchant), showOwn);
  assert.equal(right.includes(vendor), showVendor);
  assert.ok(!left.includes(vendor) && !right.includes(merchant));
  if (showOwn) assert.ok(left.includes(saving));
}

async function walkthrough(browser) {
  const admin = await login(browser, "platform-admin");
  const member = await login(browser, "supporter-bucks");
  const buyer = await login(browser, "parent");
  const viewer = await login(browser, "supporter");
  await account(member, "support", 1);
  await account(buyer, "purchase", 15);

  check("create BOSS Travel deal");
  await visit(admin, staff);
  const create = admin.locator("#own-deals > .deal-editor");
  await create.locator("summary").click();
  await create.locator("[name=name]").fill(merchant);
  await create.locator("[name=saving]").fill("10% off a two-night stay");
  await create.locator("[name=category]").selectOption("Travel");
  await click(admin, create.locator("button"));
  const row = admin.locator("#own-deals article").filter({ hasText: merchant });
  assert.ok((await row.innerText()).includes("10% off a two-night stay"));
  const id = await row.locator("details [name=dealId]").inputValue();
  assert.match(id, /^own-[a-f0-9-]{36}$/);
  const detail = deals + "&offer=" + id;
  const favorite = { action: "favorite", offer: id };

  check("edit only the BOSS offer");
  await row.locator("summary").click();
  await row.locator("[name=saving]").fill(saving);
  await click(admin, row.locator("details button"));
  assert.ok((await row.innerText()).includes(saving));
  assert.ok(!(await admin.locator("#vendors").innerText()).includes(merchant));
  assert.ok((await admin.locator("#vendors").innerText()).includes(vendor));
  const adminPair = ["#own-deals", "#vendors"];
  await shot(admin, "admin-desktop", desktop, adminPair);
  await shot(admin, "admin-mobile", mobile, adminPair);

  check("both collections for supporting and purchasing members");
  await visit(member, deals);
  assert.equal(await member.locator(".deal-access span").innerText(), rule);
  await separate(member, true, true);
  await shot(member, "member-desktop", desktop, [own, samples]);
  await visit(buyer, travel);
  await separate(buyer, true, true);
  await shot(buyer, "travel-desktop", desktop, [own, samples]);
  await shot(buyer, "travel-mobile", mobile, [own, samples]);

  check("ungranted accounts cannot use Discounts and members cannot manage offers");
  await denied(viewer, deals);
  await denied(viewer, detail);
  await denied(viewer, deals, favorite);
  await denied(member, staff);
  await denied(member, staff, { action: "tool-offer-status", dealId: id, version: "2", next: "pause" });

  check("save a BOSS favorite");
  await click(member, member.locator(own + " a").filter({ hasText: merchant }));
  assert.equal(await member.locator(".deal-page .eyebrow").textContent(), "BOSS deals");
  await click(member, member.getByRole("button", { name: "Save to favorites" }));
  await visit(member, favorites);
  assert.ok((await member.locator(own).innerText()).includes(merchant));
  await visit(buyer, favorites);
  assert.ok(!(await buyer.locator("main").innerText()).includes(merchant));

  check("pausing removes listings, detail and favorite access without hiding the vendor");
  await click(admin, row.locator("button[value=pause]"));
  assert.ok((await row.innerText()).includes("Paused"));
  await visit(member, travel);
  await separate(member, false, true);
  await visit(member, favorites);
  assert.ok(!(await member.locator("main").innerText()).includes(merchant));
  await denied(member, detail);
  await denied(member, deals, favorite);

  check("resume restores saved offer");
  await click(admin, row.locator("button[value=resume]"));
  await visit(member, favorites);
  assert.ok((await member.locator(own).innerText()).includes(merchant));
  await visit(member, detail);
  assert.ok((await member.locator(".deal-page").innerText()).includes("Remove from favorites"));

  check("hide only the Travel vendor category");
  const source = admin.locator('#vendors article:has(input[name=category][value="Travel"])');
  const select = source.locator("select");
  const original = await select.inputValue();
  assert.notEqual(original, "Hidden");
  async function setSource(value) {
    await source.locator("summary").click();
    await select.selectOption(value);
    await click(admin, source.locator("button"));
    assert.equal(await select.inputValue(), value);
  }
  await setSource("Hidden");
  try {
    await visit(member, travel);
    await separate(member, true, false);
    await denied(member, deals + "&offer=away");
    await denied(member, deals, { action: "favorite", offer: "away" });
    await shot(member, "vendor-hidden", desktop, [own, samples]);
  } finally {
    await setSource(original);
  }
  check("restored Travel source leaves the BOSS deal unchanged");
  await visit(member, travel);
  await separate(member, true, true);
  log.checks.push(stage);
}

const { chromium } = createRequire(import.meta.url)(env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright-core");
const browser = await chromium.launch({ executablePath: env.BOSS_TEST_BROWSER_EXECUTABLE, headless: true });
try {
  await walkthrough(browser);
  log.passed = true;
  console.log("Discounts walk passed", origin, revision, log.shots.length, "screenshots");
} catch {
  // Playwright exceptions can echo form values. Report only fixed step names.
  log.failedAt = stage;
  console.error("Discounts walk failed at", stage);
  process.exitCode = 1;
} finally {
  await browser.close();
  writeFileSync(report, JSON.stringify(log, null, 2) + "\n", { mode: 0o600 });
}
