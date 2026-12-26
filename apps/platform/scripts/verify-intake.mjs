// Run with node --import tsx. Requires the optional browser tools already used by platform QA.
/* global document, getComputedStyle, URL, fetch, console */
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { PREVIEW_HOSTS } from "../src/lib/preview-surfaces.ts";
import { benefitsLine, intakePath } from "../src/lib/intake/model.ts";

const { chromium } = createRequire(import.meta.url)(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright");
const env = process.env;
const origin = new URL(env.BOSS_PREVIEW_CHECK_ORIGIN);
const local = origin.protocol === "http:" && ["127.0.0.1", "localhost"].includes(origin.hostname);
assert.ok(origin.href === origin.origin + "/" && (local || origin.origin === "https://" + PREVIEW_HOSTS.platform));
const output = env.BOSS_TEST_OUTPUT;
assert.ok(output && env.BOSS_PREVIEW_ORG_A_PASSWORD && /^[\w-]{43}$/.test(env.BOSS_PREVIEW_OWNER_TOKEN ?? ""));
const owner = { username: "owner", password: env.BOSS_PREVIEW_OWNER_TOKEN, origin: origin.origin };
const visitor = env.BOSS_PREVIEW_VISITOR_COOKIE;
if (!local) {
  // Never forward app credentials to a missing site or an unexpected build.
  const perimeter = await fetch(new URL("/preview-build", origin), { redirect: "manual" });
  assert.ok([302, 303, 307, 401, 403].includes(perimeter.status));
  assert.doesNotMatch(perimeter.headers.get("www-authenticate") ?? "", /BOSS /);
  assert.ok(visitor && !/\r|\n|sb-.*auth-token|supabase-auth-token/i.test(visitor));
  assert.match(env.BOSS_PREVIEW_EXPECTED_DEPLOY ?? "", /^[a-f0-9]{24}$/);
}
const headers = local ? {} : { Cookie: visitor };
const url = new URL("/preview-build", origin);
const challenge = await fetch(url, { headers, redirect: "manual" });
assert.equal(challenge.status, 401);
assert.match(challenge.headers.get("www-authenticate") ?? "", /Basic realm="BOSS platform preview"/);
const build = await fetch(url, { redirect: "manual", headers: {
  ...headers, Authorization: "Basic " + Buffer.from("owner:" + owner.password).toString("base64"),
} });
assert.equal(build.status, 200);
assert.match(build.headers.get("cache-control") ?? "", /no-store/);
const version = await build.json();
assert.match(env.BOSS_PREVIEW_EXPECTED_COMMIT ?? "", /^[a-f0-9]{40}$/);
assert.deepEqual(version, { surface: "platform", commit: env.BOSS_PREVIEW_EXPECTED_COMMIT,
  deploy: local ? "local" : env.BOSS_PREVIEW_EXPECTED_DEPLOY });
console.log(origin.origin, version);
await mkdir(output, { recursive: true, mode: 0o700 });
const browser = await chromium.launch({ executablePath: env.BOSS_TEST_BROWSER_EXECUTABLE });
const title = "Cedar Ridge Track";
const names = ["Jordan R.", "Alex T.", "Morgan J."];
const date = days => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
async function openBrowser() {
  const context = await browser.newContext({ baseURL: origin.origin, httpCredentials: owner });
  if (!local) await context.addCookies(visitor.split(/;\s*/).map(pair => {
    const i = pair.indexOf("=");
    assert.ok(i > 0);
    return { name: pair.slice(0, i), value: pair.slice(i + 1), url: origin.href, secure: true, httpOnly: true };
  }));
  await context.route("**/*", route => new URL(route.request().url()).origin === origin.origin
    ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  return page;
}
async function capture(page, name) {
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  await page.screenshot({ path: join(output, name + ".png"), fullPage: true });
}
try {
  const page = await openBrowser();
  const supporter = await openBrowser();
  await page.goto(intakePath);
  assert.equal(new URL(page.url()).pathname, "/login");
  assert.equal(new URL(page.url()).origin, origin.origin);
  await page.fill("#email", "org-a@r10-preview.example.invalid");
  await page.fill("#password", env.BOSS_PREVIEW_ORG_A_PASSWORD);
  await page.click('form[action="/auth/login"] button');
  await page.waitForURL(origin.origin + intakePath);
  await page.getByRole("heading", { name: "Synthetic Org A", exact: true }).waitFor();
  const form = page.locator('form[action$="/intake/create"]');
  await form.locator('[name="orgType"]').selectOption("school_team");
  for (const [key, value] of Object.entries({ name: title, goal: "3200", endsOn: date(21),
    why: "Help our runners cover bus fares and race entry fees for the district meet.",
    youtube: "https://youtu.be/abcdefghijk", support: "10, 25, 50, 100", count: "12", step: "5" })) {
    await form.locator('[name="' + key + '"]').fill(value);
  }
  // Use only approved artwork. Default to the local mark for a self-contained check.
  await form.locator('input[accept*="image/jpeg"]').setInputFiles(
    env.BOSS_TEST_TEAM_PHOTO || "public/brand/boss-plus-approved.png"
  );
  await page.getByRole("img", { name: "Selected photo" }).waitFor();
  await form.locator('input[accept*="csv"]').setInputFiles({
    name: "team.csv", mimeType: "text/csv", buffer: Buffer.from("name\n" + names.slice(0, 2).join("\n")),
  });
  await page.getByText("2 participant pages", { exact: true }).waitFor();
  const roster = form.locator('[name="roster"]');
  assert.equal(await roster.inputValue(), names.slice(0, 2).join("\n"));
  await roster.fill(names.join("\n"));
  await capture(page, "intake");
  async function submit(action) {
    await Promise.all([page.waitForNavigation(), page.click('form[action$="/intake/' + action + '"] button[type="submit"]')]);
    assert.equal(new URL(page.url()).searchParams.has("problem"), false, action);
    await page.getByRole("heading", { name: title, exact: true }).waitFor();
  }
  await submit("create");
  const office = page.url();
  const id = new URL(office).searchParams.get("set");
  const paths = await page.locator('main a[href^="/give/"]').evaluateAll(links => links.map(link => link.pathname));
  assert.equal(paths[0], "/give/" + id);
  assert.equal(new Set(paths).size, 4);
  assert.equal(paths.length, 4);
  console.log("Office", office);
  await capture(page, "coordinator");
  await page.setViewportSize({ width: 390, height: 844 });
  await capture(page, "coordinator-mobile");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.reload();
  await supporter.goto(office);
  assert.equal(new URL(supporter.url()).pathname, "/login");
  for (const [index, path] of paths.entries()) {
    await supporter.setViewportSize({ width: index ? 390 : 1280, height: 900 });
    const response = await supporter.goto(path);
    assert.equal(response.status(), 200);
    assert.match(response.headers()["cache-control"], /no-store/);
    assert.equal(await supporter.locator("h1").innerText(), "Support " + (index ? names[index - 1] : title));
    assert.equal(await supporter.getByText(benefitsLine, { exact: true }).count(), 3);
    assert.equal(await supporter.locator('main a[href^="/give/"]').count(), index ? 1 : 3);
    assert.ok(await supporter.locator('main img').evaluate(img => img.naturalWidth > 0));
    const tiles = supporter.locator('[role="group"][aria-labelledby="tiles"] button');
    assert.equal(await tiles.count(), 12);
    assert.equal(await tiles.first().locator("span").innerText(), "$10");
    assert.equal(await tiles.first().locator("small").innerText(), "AVAILABLE");
    assert.equal(await tiles.first().locator("small").evaluate(el => getComputedStyle(el).color), "rgb(23, 138, 60)");
    assert.equal(await tiles.first().evaluate(el => getComputedStyle(el).textAlign), "left");
    if (index) assert.equal(await tiles.evaluateAll(items => new Set(items.map(el => el.offsetLeft)).size), 3);
    const choices = supporter.locator('[role="group"][aria-labelledby="amounts"] button');
    assert.deepEqual(await choices.allTextContents(), ["$10", "$25", "$50", "$100"]);
    const sponsors = supporter.locator('[role="group"][aria-labelledby="tiers"] button');
    assert.deepEqual(await sponsors.allTextContents(), ["Bronze$250", "Silver$500", "Gold$750", "Platinum$1,000"]);
    await capture(supporter, index ? "participant-" + index : "team");
    await tiles.first().click();
    assert.equal(await tiles.first().getAttribute("aria-pressed"), "true");
    await choices.last().click();
    assert.equal(await tiles.first().getAttribute("aria-pressed"), "false");
    await sponsors.first().click();
    assert.equal(await sponsors.first().getAttribute("aria-pressed"), "true");
    assert.equal(await choices.last().getAttribute("aria-pressed"), "false");
    console.log("Supporter", response.status(), supporter.url());
  }
  await supporter.setViewportSize({ width: 320, height: 740 });
  await supporter.goto(paths[0]);
  await capture(supporter, "team-mobile");
  await submit("pause");
  for (const path of paths) assert.equal((await supporter.goto(path)).status(), 404);
  await submit("resume");
  await page.fill('input[name="endsOn"]', date(42));
  await submit("extend");
  for (const path of paths) {
    assert.equal((await supporter.goto(path)).status(), 200);
    assert.equal(await supporter.locator("time").getAttribute("datetime"), date(42));
  }
  await submit("duplicate");
  assert.notEqual(page.url(), office);
  const copy = await page.locator('main a[href^="/give/"]').evaluateAll(links => links.map(link => link.pathname));
  assert.equal(copy.length, paths.length);
  assert.ok(copy.every(path => !paths.includes(path)));
  await page.check('form[action$="/end"] input[type="checkbox"]');
  await submit("end");
  for (const path of copy) assert.equal((await supporter.goto(path)).status(), 404);
  assert.equal((await supporter.goto(paths[0])).status(), 200);
  await page.goto(intakePath);
  assert.equal(await page.locator('main a[href$="?set=' + id + '"]').count(), 1);
  console.log("PASS pause, resume, extend, duplicate, end. Original remains active.");
} finally {
  await browser.close();
}
