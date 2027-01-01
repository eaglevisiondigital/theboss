/* global document */
// Fresh TEST accounts only. Verify the exact review and revision before filling credentials.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import process from "node:process";
import { URL, URLSearchParams } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright-core");
const port = Number(process.env.PORT ?? 3100);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
const host = process.env.CODEX_PREVIEW_HOST;
const expected = process.env.EXPECTED_PORTAL_REVISION;
const pinned = process.argv.includes("--trial-proof");
if (pinned) assert.ok(!host && process.env.PORTAL_KEYS_DIR, "Use a dedicated loopback trial proof.");
const schedule = JSON.parse(await readFile(new URL("./trial-schedule.fixture.json", import.meta.url), "utf8"));
if (host) {
  assert.equal(host, "deploy-preview-75--thebossplatform.netlify.app");
  assert.match(expected ?? "", /^[0-9a-f]{40}$/);
  assert.ok(process.env.PORTAL_KEYS_DIR, "Use dedicated PR preview test codes.");
}
const origin = host ? "https://" + host : "http://127.0.0.1:" + port;
const accounts = JSON.parse(await readFile(resolve(process.env.PORTAL_KEYS_DIR ?? ".next/back-office", "accounts.json"), "utf8"));
const output = resolve(process.env.BOSS_TEST_OUTPUT ?? ".next/back-office-trial-walk");
await mkdir(output, { recursive: true, mode: 0o700 });
const save = (file, data) => writeFile(resolve(output, file), data, { mode: 0o600 });
const browser = await chromium.launch({ headless: true, executablePath: process.env.BOSS_TEST_BROWSER_EXECUTABLE });
const desktop = { width: 1366, height: 930 };
const mobile = { width: 390, height: 844 };
const log = {
  origin, revision: expected, signedIn: [], screenshots: [], submissions: [],
  landings: [], memberships: [], registry: [], alerts: [], passed: false,
};
const errors = [];
const austin = {
  account: "trial-one", campaignId: "austin", city: "Austin", days: 30, team: "Owls Basketball", channel: "emailAlerts",
  fields: { firstName: "Blair", lastName: "West", email: "trial-one@example.invalid", mobile: "5125550101", zip: "78701" },
};
const dallas = {
  account: "trial-two", campaignId: "dallas", city: "Dallas", days: 90, team: "Lake District", channel: "textAlerts",
  fields: { firstName: "River", lastName: "Park", email: "trial-two@example.invalid", mobile: "2145550102", zip: "75201" },
};
const third = {
  account: "trial-three", campaignId: "round-rock", city: "Round Rock", days: 60, team: "Hawks Soccer", channel: null,
  fields: { firstName: "Harper", lastName: "Evans", email: "trial-three@example.invalid", mobile: "5125550103", zip: "78701" },
};
const deal = { id: "trial-round-rock", title: "Round Rock breakfast", code: "TEST-BREAKFAST",
  latitude: "30.6922", longitude: "-97.7431" };
const form = (page, action) => page.locator('form:has(input[name="action"][value="trial-' + action + '"])');
const body = page => page.locator("body").innerText();

async function newPage(viewport = desktop) {
  const context = await browser.newContext({ viewport, serviceWorkers: "block" });
  await context.route("**/*", route => {
    const request = route.request();
    if (request.method() === "POST") {
      const action = new URLSearchParams(request.postData()).get("action");
      if (action === "logout" || (pinned && !["login", "trial-signup", "trial-campaign"].includes(action))) {
        errors.push("Unexpected form submission");
        return route.abort();
      }
    }
    if (new URL(request.url()).origin === origin) return route.continue();
    errors.push("Request outside the selected preview.");
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(host ? 55000 : 30000);
  page.on("pageerror", error => errors.push(error.message));
  return page;
}

async function verify(page, response, label) {
  assert.equal(new URL(response.url()).origin, origin);
  assert.equal(response.status(), 200, label);
  const revision = response.headers()["x-portal-revision"];
  log.revision ??= revision;
  assert.ok(revision && revision === log.revision, "Unexpected portal revision for " + label);
  assert.doesNotMatch(await body(page), /\u2014/);
}

async function visit(page, path) {
  await verify(page, await page.goto(origin + path), path);
  assert.equal(page.url(), origin + path);
}

async function click(page, button, label) {
  const [response] = await Promise.all([page.waitForNavigation(), button.click()]);
  await verify(page, response, label);
}

async function signIn(account, start = "/", viewport = desktop) {
  assert.ok(accounts[account], "Missing TEST account " + account);
  const page = await newPage(viewport);
  await visit(page, start);
  const login = page.locator('form[method="post"][action="/"]:has(input[name=account])');
  assert.equal(await login.count(), 1);
  await login.locator("input[name=account]").fill(account);
  await login.locator("input[name=passcode]").fill(accounts[account]);
  await click(page, login.getByRole("button", { name: /Sign in/i }), account);
  assert.equal(await page.locator("input[name=passcode]").count(), 0);
  assert.equal(page.url(), origin + start);
  const displayName = await page.locator("header > span").textContent();
  const prior = log.signedIn.find(session => session.account === account);
  if (prior) assert.equal(displayName, prior.displayName);
  log.signedIn.push({ account, start, displayName });
  return page;
}

async function shot(page, name) {
  await page.mouse.move(0, 0);
  const width = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth;
  });
  assert.equal(width, page.viewportSize().width, name + " overflow");
  const file = name + "-" + width + ".png";
  await save(file, await page.screenshot({ fullPage: true }));
  log.screenshots.push({ file, path: new URL(page.url()).pathname });
  process.stdout.write(file + "\n");
}

async function submit(page, action, values = {}, beforeSubmit) {
  const target = form(page, action);
  assert.equal(await target.count(), 1);
  for (const [name, value] of Object.entries(values)) {
    await target.locator('input[name="' + name + '"]').fill(value);
  }
  if (beforeSubmit) await beforeSubmit();
  await click(page, target.locator("button"), action);
  log.submissions.push(action);
}

async function landing(id, city, days, viewport) {
  const page = await newPage(viewport);
  await visit(page, "/trial/" + id);
  const copy = await page.locator(".trial-intro").innerText();
  assert.ok(copy.includes(city) && copy.includes(days + "-day trial"));
  assert.match(copy, /Use your existing BOSS account/);
  assert.match(copy, /Your city campaign sets your trial length/);
  assert.match(copy, /cancel at any time/i);
  log.landings.push({ id, city, days, revision: log.revision });
  await shot(page, id + "-landing");
  await page.context().close();
}

function anniversary(start) {
  const date = new Date(start);
  const month = date.getUTCMonth();
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  if (date.getUTCMonth() !== month) date.setUTCDate(0);
  return date.toISOString();
}

// Signup and the TEST donation can fall on the same date. Compare the full
// UTC instants as well as the dates visible to the returning member.
async function stamp(time) {
  const value = await time.getAttribute("datetime");
  assert.equal(new Date(value).toISOString(), value);
  assert.equal(await time.innerText(), value.slice(0, 10));
  return value;
}

async function home(page, person, status, stage) {
  assert.equal(page.url(), origin + "/");
  const signedIn = log.signedIn.find(session => session.account === person.account);
  assert.equal(await page.locator("header > span").textContent(), signedIn.displayName);
  const overview = page.locator(".trial-overview");
  assert.equal(await overview.locator("h1").innerText(), person.team);
  assert.equal(await overview.locator(".badge").innerText(), status);
  assert.match(await overview.locator(".eyebrow").innerText(), new RegExp(person.city, "i"));
  const premium = status === "Premium active";
  const trialLabel = status === "Trial cancelled" ? "Original trial end" : person.days + "-day trial end";
  assert.deepEqual(await overview.locator("dt").allTextContents(), [
    "Trial start", trialLabel, "Qualifying gift deadline", ...(premium ? ["Premium activated", "Premium end"] : []),
  ]);
  const times = overview.locator("time");
  assert.equal(await times.count(), premium ? 5 : 3);
  const start = await stamp(times.nth(0));
  const trialEnd = await stamp(times.nth(1));
  const trialBenefitEnd = await stamp(times.nth(2));
  const premiumAt = premium ? await stamp(times.nth(3)) : null;
  const benefitEnd = premium ? await stamp(times.nth(4)) : trialBenefitEnd;
  assert.equal(trialBenefitEnd, anniversary(start));
  if (pinned) {
    assert.equal(start, schedule.start);
    assert.equal(trialEnd, schedule.ends[person.days]);
    assert.equal(trialBenefitEnd, schedule.signupAnniversary);
  }
  assert.match(await body(page), /Your first qualifying donation starts your benefit year/);
  assert.equal(trialEnd, new Date(Date.parse(start) + person.days * 86400000).toISOString());
  assert.equal(benefitEnd, anniversary(premiumAt ?? start));
  if (premium) assert.ok(premiumAt > start && premiumAt < anniversary(start));
  assert.match(await body(page), /one full year of premium from the donation date/i);
  const prior = log.memberships.findLast(m => m.account === person.account);
  if (prior) {
    assert.deepEqual([start, trialEnd, trialBenefitEnd], [prior.start, prior.trialEnd, prior.trialBenefitEnd]);
    if (stage === "new sign-in") assert.deepEqual([premiumAt, benefitEnd], [prior.premiumAt, prior.benefitEnd]);
  }
  log.memberships.push({ account: person.account, stage, status, city: person.city, team: person.team,
    campaignId: person.campaignId, days: person.days, start, trialEnd, trialBenefitEnd, premiumAt, benefitEnd });
}

async function signup(page, person) {
  const target = form(page, "signup");
  assert.match(await body(page), /cancel at any time/i);
  assert.match(await body(page), /Your trial and premium status stay on your existing BOSS account/);
  assert.match(await body(page), /Your city campaign sets your trial length/);
  assert.match(await body(page), /Choose an organization or team to support/);
  assert.match(await body(page), /one full year from your first qualifying donation/i);
  assert.ok((await page.locator("h1").innerText()).includes(person.days + "-day"));
  assert.equal(await target.locator("input[name=campaignId]").inputValue(), person.campaignId);
  const names = await target.locator("input, select").evaluateAll(fields => fields.map(f => f.name).sort());
  assert.deepEqual(names, ["action", "csrf", "trialRevision", "campaignId", "choiceId", "address", "emailAlerts",
    "textAlerts", ...Object.keys(person.fields)].sort());
  assert.equal(await target.locator("input[name=address]").getAttribute("required"), null);
  for (const name of ["emailAlerts", "textAlerts"]) {
    assert.equal(await target.locator("input[name=" + name + "]").isChecked(), false);
  }
  await target.locator("select[name=choiceId]").selectOption({ label: person.team });
  if (person.channel) await target.locator("input[name=" + person.channel + "]").check();
  await submit(page, "signup", person.fields, () => shot(page, person.account + "-signup"));
  await home(page, person, "Active trial", "signup");
  assert.match(await body(page), /cancel at any time/i);
  for (const name of ["emailAlerts", "textAlerts"]) {
    assert.equal(await form(page, "preferences").locator("input[name=" + name + "]").isChecked(), name === person.channel);
  }
  await shot(page, person.account + "-active");
}

async function checkAlerts(page, person, count) {
  const alerts = page.locator(".trial-alert");
  assert.equal(await alerts.count(), count);
  if (count) {
    assert.ok((await alerts.innerText()).includes(deal.title));
    assert.match(await alerts.locator("small").innerText(), /^Email · 29\.\d miles/);
  } else assert.match(await body(page), /No deal alerts yet/);
  log.alerts.push({ account: person.account, count, messages: await alerts.allInnerTexts() });
}

async function walk() {
  await landing("austin", austin.city, austin.days, desktop);
  const one = await signIn(austin.account);
  assert.equal(await form(one, "signup").count(), 0);
  assert.equal(await one.locator(".trial-overview").count(), 0);
  await shot(one, "trial-one-before");
  await visit(one, "/trial/austin");
  await signup(one, austin);

  await landing("dallas", dallas.city, dallas.days, mobile);
  const two = await signIn(dallas.account, "/trial/dallas", mobile);
  await signup(two, dallas);

  const admin = await signIn("platform-admin");
  await visit(admin, "/trial-admin");
  const roundRock = admin.locator('input.trial-path[value="/trial/round-rock"]');
  assert.equal(await roundRock.count(), 0, "Start with fresh TEST campaigns.");
  const campaign = form(admin, "campaign");
  await campaign.locator("select[name=days]").selectOption("60");
  await submit(admin, "campaign", { city: "Round Rock", id: "round-rock" });
  assert.equal(await roundRock.count(), 1);
  await landing(third.campaignId, third.city, third.days, mobile);

  if (pinned) {
    const three = await signIn(third.account, "/trial/" + third.campaignId, mobile);
    await signup(three, third);
    await visit(admin, "/trial-admin");
    assert.match(await body(admin), /One record per person across all cities/);
    const rows = admin.getByRole("table", { name: "Trial members" }).locator("tbody tr");
    assert.equal(await rows.count(), 3);
    for (const person of [austin, dallas, third]) {
      const row = rows.filter({ has: admin.getByRole("rowheader", { name: person.account, exact: true }) });
      assert.equal(await row.count(), 1);
      const cells = await row.locator("th,td").allTextContents();
      assert.deepEqual(cells, [person.account, person.city, person.campaignId, person.days + " days", person.team, "Active trial"]);
      log.registry.push(cells);
      const returning = await signIn(person.account);
      await home(returning, person, "Active trial", "new sign-in");
    }
    await shot(admin, "trial-admin");
    return;
  }
  await visit(admin, "/trial-admin");
  await submit(admin, "deal", deal);
  await shot(admin, "trial-admin");

  await visit(one, "/");
  await home(one, austin, "Active trial", "after deal");
  await checkAlerts(one, austin, 1);
  assert.ok(!(await one.content()).includes(deal.code), "Premium code visible during trial");
  await shot(one, "trial-one-alert");

  await visit(two, "/");
  await home(two, dallas, "Active trial", "after deal");
  await checkAlerts(two, dallas, 0);
  await shot(two, "trial-two-outside-radius");
  await two.getByText("Cancel trial", { exact: true }).click();
  await submit(two, "cancel");
  await home(two, dallas, "Trial cancelled", "cancel");
  assert.equal(await form(two, "preferences").count(), 0);
  await shot(two, "trial-two-cancelled");

  await visit(admin, "/trial-admin");
  const select = form(admin, "donation").locator("select[name=person]");
  const choice = select.locator("option").filter({ hasText: austin.account });
  assert.equal(await choice.count(), 1);
  const label = await choice.textContent();
  assert.ok(label.includes(austin.team));
  await select.selectOption({ label });
  await submit(admin, "donation", { amount: "25.00", reference: "TEST-TRIAL-75" });
  await shot(admin, "trial-admin-after-donation");
  await visit(one, "/");
  await home(one, austin, "Premium active", "TEST donation");
  assert.ok(!(await one.content()).includes(deal.code));
  await submit(one, "redeem");
  assert.deepEqual(await one.locator(".trial-code").allTextContents(), [deal.code]);
  await shot(one, "trial-one-premium");

  const returningOne = await signIn(austin.account, "/", mobile);
  await home(returningOne, austin, "Premium active", "new sign-in");
  assert.ok(!(await returningOne.content()).includes(deal.code));
  await shot(returningOne, "trial-one-return");
  const returningTwo = await signIn(dallas.account);
  await home(returningTwo, dallas, "Trial cancelled", "new sign-in");
  assert.equal(await returningTwo.locator(".trial-code").count(), 0);
  await shot(returningTwo, "trial-two-return");
}

try {
  await walk();
  assert.deepEqual(errors, []);
  log.passed = true;
} finally {
  await browser.close();
  await save("checks.json", JSON.stringify(log, null, 2) + "\n");
}
