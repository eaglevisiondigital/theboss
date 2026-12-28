/* global document */
// Fresh synthetic fixtures only. Hosted runs require the precise PR host and candidate revision.
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import process from "node:process";
import { URL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright-core");
const port = Number(process.env.PORT ?? 3100);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
const host = process.env.CODEX_PREVIEW_HOST;
const expected = process.env.EXPECTED_PORTAL_REVISION;
if (host) {
  assert.equal(host, "deploy-preview-75--thebossplatform.netlify.app");
  assert.match(expected ?? "", /^[0-9a-f]{40}$/);
  assert.ok(process.env.PORTAL_KEYS_DIR, "Use dedicated PR preview test codes.");
}
const origin = host ? "https://" + host : "http://127.0.0.1:" + port;
const accounts = JSON.parse(await readFile(resolve(process.env.PORTAL_KEYS_DIR ?? ".next/back-office", "accounts.json"), "utf8"));
const output = resolve(process.env.BOSS_TEST_OUTPUT ?? ".next/back-office-walk");
await mkdir(output, { recursive: true, mode: 0o700 });
const browser = await chromium.launch({ headless: true, executablePath: process.env.BOSS_TEST_BROWSER_EXECUTABLE });
const log = { origin, revision: expected, signedIn: [], screenshots: [], submissions: [], exports: [], denied: [], passed: false };
const errors = [];
const desktop = { width: 1366, height: 930 };
const mobile = { width: 390, height: 844 };
const button = (scope, action) => scope.locator('button[name="action"][value="' + action + '"]');
const body = page => page.locator("body").innerText();

function verify(response, status, label) {
  assert.equal(new URL(response.url()).origin, origin);
  assert.equal(response.status(), status, label);
  const revision = response.headers()["x-portal-revision"];
  log.revision ??= revision;
  assert.ok(revision && revision === log.revision, "Unexpected portal revision for " + label);
}

async function visit(page, path) {
  const response = await page.goto(origin + path);
  verify(response, 200, path);
  assert.doesNotMatch(await body(page), /\u2014/);
}

async function signIn(account, viewport = desktop) {
  assert.ok(accounts[account], "Missing local account " + account);
  const context = await browser.newContext({ viewport, serviceWorkers: "block" });
  await context.route("**/*", route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    errors.push("Unexpected request outside the selected preview.");
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(host ? 35000 : 8000);
  page.on("pageerror", error => errors.push(error.message));
  await visit(page, "/");
  await page.fill("input[name=account]", account);
  await page.fill("input[name=passcode]", accounts[account]);
  const [response] = await Promise.all([page.waitForNavigation(), page.getByRole("button", { name: /Sign in/i }).click()]);
  verify(response, 200, account);
  assert.equal(await page.locator("input[name=passcode]").count(), 0);
  log.signedIn.push(account);
  return page;
}

async function shot(page, name, viewport = page.viewportSize()) {
  await page.setViewportSize(viewport);
  await page.mouse.move(0, 0);
  const width = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth;
  });
  assert.equal(width, viewport.width, name + " overflow");
  assert.doesNotMatch(await body(page), /\u2014/);
  const file = name + "-" + width + ".png";
  await page.screenshot({ path: resolve(output, file), fullPage: true });
  log.screenshots.push({ file, path: page.url().slice(origin.length) });
  process.stdout.write(file + "\n");
}

async function denied(page, account, paths) {
  for (const path of paths) {
    const response = await page.request.get(origin + path, { maxRedirects: 0 });
    verify(response, 403, account + " " + path);
    assert.doesNotMatch(await response.text(), /Mia Lane|Avery King|Leo Lane|Boss Bucks|\$/);
    log.denied.push({ account, path, status: response.status() });
  }
}

async function submit(page, action, scope = page) {
  const [response] = await Promise.all([page.waitForNavigation(), button(scope, action).click()]);
  verify(response, 200, action);
  assert.doesNotMatch(await body(page), /\u2014/);
  log.submissions.push(action);
}

async function csv(page, kind, checks) {
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator('a[href*="export=' + kind + '"]').click()]);
  const data = await readFile(await download.path(), "utf8");
  for (const expected of checks) assert.ok(data.includes(expected), kind + " should contain " + expected);
  assert.doesNotMatch(data, /\u2014|example\.invalid/);
  log.exports.push({ kind, rows: data.trimEnd().split("\n").length - 1 });
}

function shift(value, days) {
  return new Date(Date.parse(value) + days * 86400000).toISOString().slice(0, 10);
}

async function campaign(page) {
  await visit(page, "/?page=overview&campaign=fall");
  for (const label of ["By participant", "By team", "By product", "By day"]) {
    assert.ok(await page.getByRole("table", { name: label }).isVisible(), label);
  }
  assert.deepEqual(await page.locator(".metrics").first().locator(".money").allTextContents(), ["$570.00", "$25.00"]);
  await shot(page, "coordinator-earnings");
  await csv(page, "earnings", ["Fall drive", "Mia Lane", "Owls Basketball", "Gross", "Refunds"]);
  const open = async () => {
    const summary = page.getByText("Campaign controls", { exact: true });
    if (!await summary.evaluate(element => element.parentElement.open)) await summary.click();
  };
  await open();
  const start = page.locator("input[name=start]");
  const earlier = shift(await start.inputValue(), -1);
  await start.fill(earlier);
  await submit(page, "dates");
  assert.ok((await body(page)).includes(earlier));
  await open();
  const end = page.locator("form").filter({ has: button(page, "extend") }).locator("input[name=end]");
  const later = shift(await end.getAttribute("min"), 3);
  await end.fill(later);
  await submit(page, "extend");
  assert.ok((await body(page)).includes(later));
  await submit(page, "pause");
  await denied(page, "coordinator", ["/share/fall"]);
  assert.ok(await button(page, "resume").isVisible());
  await submit(page, "resume");
  assert.ok(await button(page, "pause").isVisible());
  await open();
  await page.fill("input[name=name]", "Practice drive");
  await submit(page, "duplicate");
  await page.selectOption("select[name=campaign]", { label: "Practice drive" });
  await page.getByRole("button", { name: "View", exact: true }).click();
  assert.equal(await page.locator("h1").textContent(), "Practice drive");
  assert.ok(await button(page, "resume").isVisible());
  assert.equal(await page.locator(".metrics .money").first().textContent(), "$0.00");
  await page.getByRole("link", { name: "Payouts", exact: true }).click();
  assert.match(await body(page), /Waiting for a campaign agreement/);
  assert.equal(await button(page, "agreement.calculate").count(), 0);

  await visit(page, "/?page=roster&campaign=fall");
  await page.fill("input[name=name]", "River Reed");
  await page.selectOption("select[name=team]", "Hawks Soccer");
  await page.fill("input[name=jersey]", "09");
  await submit(page, "add");
  await page.setInputFiles("input[name=file]", {
    name: "synthetic.csv", mimeType: "text/csv",
    buffer: Buffer.from('name,team,jersey\r\n"West, Rowan",Owls Basketball,17\r\nTaylor Fox,Hawks Soccer,\r\n'),
  });
  await submit(page, "import");
  await csv(page, "roster", ["River Reed", "09", "West, Rowan", "Taylor Fox", "Hawks Soccer"]);
  await shot(page, "coordinator-roster");

  await visit(page, "/?page=challenges&campaign=fall");
  const create = page.locator("form").filter({ has: button(page, "create") });
  await create.locator("input[name=title]").fill("Winter sprint");
  await create.locator("input[name=prize]").fill("Team shirt");
  await submit(page, "create");
  const challenge = page.locator("section").filter({ has: page.getByRole("heading", { name: "Winter sprint" }) }).last();
  await challenge.locator("input[name=prize]").fill("Team cap");
  await submit(page, "edit", challenge);
  await submit(page, "close", challenge);
  await challenge.locator("select[name=participantId]").selectOption({ label: "River Reed · Hawks Soccer" });
  await challenge.locator("input[name=outcome]").fill("Presented at practice");
  await submit(page, "outcome", challenge);
  assert.match(await challenge.innerText(), /Team cap[\s\S]+River Reed[\s\S]+Presented at practice/);
  await shot(page, "coordinator-prizes");

  await visit(page, "/?page=share&campaign=fall");
  const links = await page.locator('a[href*="/share/fall"]').evaluateAll(nodes => nodes.map(n => n.href));
  assert.equal(links.length, 7);
  assert.equal(new Set(links).size, 7);
  assert.equal(await page.locator('img[src^="data:image/svg+xml"]').evaluateAll(images =>
    images.filter(img => img.complete && img.naturalWidth > 0).length), links.length);
  await shot(page, "coordinator-share");
  await page.getByRole("link", { name: "Message in Boss Engage" }).click();
  assert.match(await body(page), /Boss Engage/i);
  await shot(page, "coordinator-engage-handoff");
  for (const [i, link] of links.slice(0, 2).entries()) {
    assert.equal(new URL(link).origin, origin);
    await visit(page, new URL(link).pathname);
    assert.match(await body(page), /Fall drive/i);
    assert.equal(await page.locator(".money").first().textContent(), i ? "$200.00" : "$570.00");
    await shot(page, i ? "participant-share" : "campaign-share");
  }
}

async function agreements(page) {
  await visit(page, "/?page=payouts&campaign=fall");
  assert.match(await body(page), /No payout calculated yet/);
  assert.equal(await button(page, "agreement.approve").count(), 0);
  await page.getByText("Edit campaign agreement", { exact: true }).click();
  await page.fill("input[name=reference]", "TEST-WALK-01");
  await page.fill('input[name="direct.team.amount"]', "80.25");
  await page.selectOption('select[name="direct.rep.kind"]', "dollars");
  await page.fill('input[name="direct.rep.amount"]', "0.10");
  await submit(page, "agreement.save");
  assert.match(await body(page), /TEST-WALK-01/);
  assert.match(await body(page), /80\.25%/);
  await submit(page, "agreement.calculate");
  assert.ok(await button(page, "agreement.approve").isVisible());
  await submit(page, "agreement.approve");
  assert.equal(await button(page, "agreement.save").count(), 0);
  await page.fill("input[name=receipt]", "TEST-ONLY-01");
  await submit(page, "agreement.record");
  assert.match(await body(page), /Test receipt TEST-ONLY-01/);
  await csv(page, "payouts", ["TEST-WALK-01", "calculated", "approved", "paid", "TEST-ONLY-01", "Wallet issued"]);
  await shot(page, "coordinator-payout-history");
}

async function books(coordinator, coach) {
  await visit(coordinator, "/?page=books&team=owls");
  const camp = coordinator.locator("article").filter({ hasText: "Shooting camp" });
  await camp.getByText("Record payment").click();
  await camp.locator("select[name=method]").selectOption("Cash App");
  await camp.locator("input[name=note]").fill("Sample receipt 41");
  await submit(coordinator, "offline", camp);
  assert.match(await camp.innerText(), /Cash App[\s\S]*Sample receipt 41/);
  await shot(coordinator, "coordinator-team-books");

  await visit(coach, "/?page=books&team=owls");
  assert.match(await body(coach), /Team Boss Bucks[\s\S]*\$25\.00/);
  assert.doesNotMatch(await body(coach), /Record payment|Sample receipt 41/);
  await shot(coach, "coach-team-books");
  await visit(coach, "/?page=books&team=hawks");
  assert.match(await body(coach), /Soccer season/);
  assert.doesNotMatch(await body(coach), /Shooting camp/);

  const teamAdmin = await signIn("team-admin", mobile);
  assert.match(await body(teamAdmin), /Owls Basketball[\s\S]*Sample receipt 41/);
  assert.doesNotMatch(await body(teamAdmin), /Hawks Soccer|Leaderboard/);
  await denied(teamAdmin, "team-admin", ["/?page=books&team=hawks", "/?page=overview", "/?page=payouts"]);
  await shot(teamAdmin, "team-admin-receipt");
  const parent = await signIn("parent", mobile);
  await visit(parent, "/share/fall/fall-owls-mia");
  assert.match(await body(parent), /Mia Lane/);
  assert.doesNotMatch(await body(parent), /Avery King/);
  await visit(parent, "/?page=discounts");
  assert.match(await body(parent), /Discount membership/);
  assert.equal(await parent.locator(".money").count(), 0);
  await shot(parent, "parent-discounts");
  await visit(parent, "/?page=family");
  assert.doesNotMatch(await body(parent), /Avery King|Shooting camp|Team books|Sample receipt 41/);
  const allocations = parent.locator('details[name="allocation"]');
  assert.equal(await allocations.count(), 3);
  for (const group of await allocations.all()) {
    if (!await group.evaluate(node => node.open)) await group.locator("summary").click();
    const totals = await group.locator("tbody tr").evaluateAll(rows => rows.reduce((sum, row) =>
      sum.map((value, index) => value + Number(row.cells[index + 1].innerText.replace(/[$,]/g, ""))), [0, 0, 0]));
    assert.deepEqual(totals, [325, 25, 300]);
  }
  await shot(parent, "parent-allocations");
  const fee = parent.locator("article").filter({ hasText: "Basketball season" });
  await submit(parent, "bucks", fee);
  assert.match(await fee.innerText(), /Boss Bucks[\s\S]*\$45\.00/);
  assert.equal(await button(fee, "bucks").count(), 0);
  assert.match(await body(parent), /\$255\.00/);
  await shot(parent, "parent-after-registration", desktop);
  await denied(parent, "parent", ["/share/fall", "/share/fall/fall-owls-avery", "/?page=books", "/?page=overview", "/?page=roster&export=roster", "/?page=payouts"]);
  await visit(coach, "/?page=books&team=owls");
  assert.equal(await coach.locator(".metric .money").first().textContent(), "$70.00");
  assert.match(await body(coach), /Awaiting fundraiser end/);
  await visit(coordinator, "/?page=overview&campaign=fall");
  await coordinator.getByText("Campaign controls", { exact: true }).click();
  await submit(coordinator, "end");
  assert.equal(await button(coordinator, "pause").count(), 0);
  await denied(coordinator, "coordinator", ["/share/fall"]);
  await visit(coach, "/?page=books&team=owls");
  assert.match(await body(coach), /Pending transfer/);
  await shot(coach, "coach-team-transfer", desktop);
}

try {
  const coordinator = await signIn("coordinator");
  await campaign(coordinator);
  await agreements(coordinator);
  const coach = await signIn("coach", mobile);
  await visit(coach, "/?page=roster&campaign=clinic");
  assert.match(await body(coach), /Owls Basketball/);
  assert.doesNotMatch(await body(coach), /Hawks Soccer/);
  await shot(coach, "coach-single-team");
  await visit(coach, "/?page=overview&campaign=fall");
  await shot(coach, "coach-earnings");
  await visit(coach, "/?page=payouts&campaign=fall");
  assert.match(await body(coach), /TEST-ONLY-01/);
  assert.equal(await coach.locator('button[value^="agreement."]').count(), 0);
  await denied(coach, "coach", ["/?page=family", "/?page=books&team=bears", "/?page=settlement"]);
  await books(coordinator, coach);
  for (const role of ["kid", "merchant", "org-admin", "school-admin", "platform-admin"]) {
    const page = await signIn(role, mobile);
    const heading = { kid: "My BOSS", merchant: "My BOSS", "org-admin": "Organization dashboard",
      "school-admin": "School dashboard", "platform-admin": "Platform dashboard" };
    assert.equal(await page.locator("h1").textContent(), heading[role]);
    if (role === "org-admin") {
      await visit(page, "/?page=settlement");
      assert.match(await body(page), /No settlements\.[\s\S]*No chargebacks\./);
    }
    assert.doesNotMatch(await body(page), /Leo Lane|Avery King|My Funds|Team funds|\$/i);
    if (role !== "kid") assert.doesNotMatch(await body(page), /Mia Lane/);
    await shot(page, role);
    await denied(page, role, ["/?page=overview", "/?page=books", "/?page=family", "/?page=payouts&export=payouts"]);
  }
  assert.deepEqual(errors, []);
  log.passed = true;
} finally {
  await browser.close();
  await writeFile(resolve(output, "checks.json"), JSON.stringify(log, null, 2) + "\n");
}
