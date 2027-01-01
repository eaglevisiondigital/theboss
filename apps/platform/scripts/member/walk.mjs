/* global document, Event */
// Loopback only. Start this walk with fresh synthetic accounts and an empty registry.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import process from "node:process";
import { URL } from "node:url";

const { chromium } = createRequire(import.meta.url)(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright-core");
const port = Number(process.env.PORT ?? 3100);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535 && !process.env.CODEX_PREVIEW_HOST);
const origin = "http://127.0.0.1:" + port;
const merchantFeed = Boolean(process.env.BOSS_TEST_MERCHANT_SQL);
const keys = resolve(process.env.PORTAL_KEYS_DIR ?? ".next/member-review", "accounts.json");
const passcodes = JSON.parse(await readFile(keys, "utf8"));
const output = resolve(process.env.BOSS_TEST_OUTPUT ?? ".next/member-walk");
await mkdir(output, { recursive: true, mode: 0o700 });
const save = (file, data) => writeFile(resolve(output, file), data, { mode: 0o600 });
const cities = JSON.parse(await readFile("src/lib/member/cities.fixture.json", "utf8"));
const people = ["trial-one", "trial-two", "trial-three", "parent-empty", "spouse", "serving", "supporter", "supporter-bucks"];
assert.equal(cities.length, people.length);
assert.equal(new Set(cities.map(city => city.id)).size, people.length);
const report = {
  revision: process.env.EXPECTED_PORTAL_REVISION, merchantFeed, landings: [], signups: [], returns: [],
  alerts: [], wallet: {}, screenshots: [], errors: [], passed: false,
};
const browser = await chromium.launch({ headless: true, executablePath: process.env.BOSS_TEST_BROWSER_EXECUTABLE });
const trialForm = (page, action) => page.locator('form:has(input[name=action][value="trial-' + action + '"])');
const body = page => page.locator("body").innerText();

async function verify(page, response) {
  assert.equal(new URL(response.url()).origin, origin);
  assert.equal(response.status(), 200, "Unexpected response for " + new URL(response.url()).pathname);
  const revision = response.headers()["x-portal-revision"];
  report.revision ??= revision;
  assert.ok(revision && revision === report.revision, "Unexpected preview revision");
  assert.doesNotMatch(await body(page), /\u2014/);
}

async function visit(page, path) {
  await verify(page, await page.goto(origin + path));
  assert.equal(page.url(), origin + path);
}

async function click(page, target) {
  const [response] = await Promise.all([page.waitForNavigation(), target.click()]);
  await verify(page, response);
}

async function shot(page, name, width = page.viewportSize().width) {
  await page.setViewportSize({ width, height: 900 });
  await page.mouse.move(0, 0);
  const actual = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth;
  });
  assert.equal(actual, width, name + " overflows at " + width);
  const file = name + "-" + width + ".png";
  await save(file, await page.screenshot({ fullPage: true }));
  report.screenshots.push(file);
}

async function signIn(account, city, width = 1280) {
  assert.ok(passcodes[account], "Missing local TEST account " + account);
  const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: "block" });
  await page.route("**/*", route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    report.errors.push("Request outside loopback.");
    return route.abort();
  });
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("response", response => {
    if (response.status() >= 400) report.errors.push("HTTP " + response.status());
  });
  const path = city ? "/trial/" + city.id : "/";
  await visit(page, path);
  if (city) {
    const text = await page.locator(".trial-intro").innerText();
    assert.ok(text.includes(city.city) && text.includes(city.days + "-day"));
    assert.match(text, /cancel at any time/i);
    await shot(page, "landing-" + city.id);
    report.landings.push({ path, city: city.city, days: city.days });
  }
  await page.locator("input[name=account]").fill(account);
  await page.locator("input[name=passcode]").fill(passcodes[account]);
  await click(page, page.getByRole("button", { name: /Sign in/i }));
  assert.equal(page.url(), origin + path);
  assert.equal(await page.locator("input[name=passcode]").count(), 0);
  return page;
}

async function signOut(page) {
  await click(page, page.getByRole("button", { name: "Sign out" }));
  assert.equal(await page.locator("input[name=passcode]").count(), 1);
  await page.close();
}

async function submit(page, action, fields = {}) {
  const form = trialForm(page, action);
  for (const [name, value] of Object.entries(fields)) await form.locator('input[name="' + name + '"]').fill(value);
  await click(page, form.locator("button"));
}

function anniversary(start) {
  const date = new Date(start);
  const month = date.getUTCMonth();
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  if (date.getUTCMonth() !== month) date.setUTCDate(0);
  return date.toISOString();
}

// Signup and the TEST donation may share a calendar date. Check UTC
// timestamps to distinguish the two anniversaries even on the same day.
async function stamp(time) {
  const value = await time.getAttribute("datetime");
  assert.equal(new Date(value).toISOString(), value);
  assert.equal(await time.innerText(), value.slice(0, 10));
  return value;
}

async function membership(page, i, status) {
  const { city, days } = cities[i];
  const team = i % 2 === 0 ? "Owls Basketball" : "Lake District";
  if (!await page.locator(".trial-overview").count()) {
    // Multi-role accounts first see their regular dashboard, including their chosen team.
    assert.ok((await body(page)).includes(team));
    await click(page, page.locator('a[href="/membership"]'));
  }
  const overview = page.locator(".trial-overview");
  assert.equal(await overview.locator("h1").innerText(), team);
  assert.equal(await overview.locator(".badge").innerText(), status);
  assert.ok((await overview.locator(".eyebrow").textContent()).includes(city));
  const premium = status === "Premium active";
  const trialLabel = status === "Trial cancelled" ? "Original trial end" : days + "-day trial end";
  assert.deepEqual(await overview.locator("dt").allTextContents(), [
    "Trial start", trialLabel, "Qualifying gift deadline", ...(premium ? ["Premium activated", "Premium end"] : []),
  ]);
  const times = overview.locator("time");
  assert.equal(await times.count(), premium ? 5 : 3);
  const start = await stamp(times.nth(0));
  const trialEnd = await stamp(times.nth(1));
  assert.equal(await stamp(times.nth(2)), anniversary(start));
  const premiumAt = premium ? await stamp(times.nth(3)) : null;
  const benefitEnd = await stamp(times.nth(premium ? 4 : 2));
  assert.equal(trialEnd, new Date(Date.parse(start) + days * 86400000).toISOString());
  assert.equal(benefitEnd, anniversary(premiumAt ?? start));
  if (premium) assert.ok(premiumAt > start && premiumAt < anniversary(start));
  assert.match(await body(page), /Your first qualifying donation starts your benefit year/);
  assert.match(await body(page), /one full year of premium from the donation date/i);
  const prior = report.signups[i];
  if (prior) assert.deepEqual([start, trialEnd], [prior.start, prior.trialEnd]);
  return { account: people[i], city, days, team, status, start, trialEnd, premiumAt, benefitEnd };
}

async function signup(i) {
  const city = cities[i];
  const account = people[i];
  const page = await signIn(account, city, i % 2 ? 390 : 1280);
  const form = trialForm(page, "signup");
  assert.equal(await form.locator("input[name=campaignId]").inputValue(), city.id);
  assert.ok((await page.locator("h1").innerText()).includes(city.days + "-day"));
  assert.match(await body(page), /cancel at any time/i);
  assert.match(await body(page), /one full year from your first qualifying donation/i);
  const fields = { firstName: "Test", lastName: "Member " + (i + 1), email: account + "@example.invalid",
    mobile: "512555010" + i, zip: city.zip };
  const names = await form.locator("input,select,textarea").evaluateAll(inputs => inputs.map(input => input.name).sort());
  assert.deepEqual(names, ["action", "csrf", "trialRevision", "campaignId", "choiceId", "address",
    "emailAlerts", "textAlerts", ...Object.keys(fields)].sort());
  assert.equal(await form.locator("input[name=address]").getAttribute("required"), null);
  for (const name of ["emailAlerts", "textAlerts"]) assert.equal(await form.locator("input[name=" + name + "]").isChecked(), false);
  if (i < 2) await shot(page, "signup-" + city.id);
  await form.locator("select[name=choiceId]").selectOption({ label: i % 2 ? "Lake District" : "Owls Basketball" });
  if (i < 2) await form.locator(i === 0 ? "input[name=emailAlerts]" : "input[name=textAlerts]").check();
  await submit(page, "signup", fields);
  const result = await membership(page, i, "Active trial");
  assert.match(await body(page), /cancel at any time/i);
  report.signups.push(result);
  await shot(page, "home-" + city.id);
  await signOut(page);
  process.stdout.write(city.city + " · " + city.days + " days · " + result.team + "\n");
}

async function noProof(page) {
  assert.equal(await page.locator("#receipt,.bucks-asset,.bucks-qr,.bucks-barcode,[data-expires],[data-expiry],input[name=token]").count(), 0);
}

function usage(daily, total, redeemed) {
  const limits = merchantFeed ? [daily, total, 100] : [daily, total];
  return limits.map(limit => (limit - redeemed) + " of " + limit + " left");
}

async function wallet(page) {
  await click(page, page.locator('a[href="/wallet"]').first());
  assert.equal(page.url(), origin + "/wallet");
  const amount = async selector => {
    const text = await page.locator(".bucks-balance " + selector + " .money").textContent();
    assert.match(text, /^\$[\d,]+\.\d{2}$/);
    return Number(text.replace(/\D/g, ""));
  };
  const balance = await amount("> strong");
  const earned = await amount("dl > div:first-child");
  const spent = await amount("dl > div:last-child");
  assert.ok(earned > 0 && spent > 0);
  assert.equal(balance, earned - spent);
  assert.match(await page.locator("#history").innerText(), /Spent/);
  assert.match(await page.locator("#history").innerText(), /Earned/);
  const cards = page.locator(".bucks-card");
  assert.equal(await cards.count(), 4);
  assert.equal(await cards.locator(".bucks-mark svg").count(), 4);
  if (merchantFeed) {
    assert.equal(await cards.locator('.bucks-logo image[href^="data:image/webp;base64,"]').count(), 4);
    assert.equal(await cards.locator('.bucks-photo image[href^="data:image/webp;base64,"]').count(), 4);
  }
  await noProof(page);
  for (const width of [1280, 768, 390, 320]) await shot(page, "wallet", width);
  await page.context().setGeolocation({ latitude: 32.723, longitude: -97.445 });
  await page.context().grantPermissions(["geolocation"], { origin });

  const shoes = "10% off shoes";
  async function coupon(title, location) {
    const headline = merchantFeed ? title.replace(/ off .+$/, " off") : title;
    await click(page, cards.filter({ has: page.getByRole("heading", { name: headline, exact: true }) }));
    assert.match(new URL(page.url()).pathname, /^\/wallet\/deal\/[\da-f-]+$/);
    await noProof(page);
    assert.match(await page.locator(".bucks-terms").innerText(), /Valid from/);
    await page.locator("#distance-status").filter({ hasText: "Nearest first" }).waitFor();
    const places = page.locator(".bucks-place");
    if (title === shoes) {
      assert.equal(await places.count(), 2);
      assert.match(await places.first().innerText(), /West Fort Worth[\s\S]*0\.0 mi/);
      assert.match(await places.last().innerText(), /Downtown Dallas[\s\S]*[1-9]\d\.\d mi/);
      for (const [index, phone] of ["+18175550123", "+12145550122"].entries()) {
        const place = places.nth(index);
        assert.equal(await place.locator('a[href^="tel:"]').getAttribute("href"), "tel:" + phone);
        await place.locator("summary").click();
        const coords = await place.getAttribute("data-lat") + "," + await place.getAttribute("data-lon");
        const apple = new URL(await place.getByText("Apple Maps").getAttribute("href"));
        const google = new URL(await place.getByText("Google Maps").getAttribute("href"));
        assert.equal(apple.origin, "https://maps.apple.com");
        assert.equal(apple.searchParams.get("daddr"), coords);
        assert.equal(apple.searchParams.get("dirflg"), "d");
        assert.equal(google.origin, "https://www.google.com");
        assert.equal(google.searchParams.get("destination"), coords);
        assert.equal(google.searchParams.get("travelmode"), "driving");
      }
      if (location === "West Fort Worth") {
        for (const width of [1280, 768, 390, 320]) await shot(page, "locations", width);
      }
    }
    await click(page, places.filter({ hasText: location }).getByRole("link", { name: "View Coupon" }));
    assert.match(new URL(page.url()).pathname, merchantFeed ?
      /^\/wallet\/coupon\/[\da-f-]+:[\da-f-]+:1$/ : /^\/wallet\/coupon\/[\da-f-]+:[\da-f-]+$/);
    assert.ok((await page.locator(".bucks-variant").textContent()).includes(location));
    await noProof(page);
    assert.equal(await page.locator('a[href^="http"]').count(), 0);
  }

  const redemptions = [];
  async function redeem(mode, name, expectedUses) {
    await shot(page, "coupon-" + name);
    await noProof(page);
    assert.equal(await page.locator("input[name=dealId]").inputValue(), new URL(page.url()).pathname.split("/").at(-1));
    const couponMarkup = await page.content();
    const couponText = await body(page);
    await click(page, page.getByRole("button", { name: "Redeem", exact: true }));
    assert.match(new URL(page.url()).pathname, /^\/wallet\/receipt\/[\da-f-]+$/);
    assert.equal(await page.locator("#receipt h1").innerText(), "Deal redeemed");
    assert.match(await page.locator("#receipt").innerText(), /No charge/);
    assert.equal(await page.locator(".bucks-asset p").count(), 1);
    assert.ok(!couponText.includes(await page.locator(".bucks-asset p").innerText()), "Instructions visible before Redeem");
    if (mode === "code" || merchantFeed) {
      const code = await page.locator(".bucks-asset strong").innerText();
      assert.ok(/^[A-F0-9]{12}$/.test(code) && !couponMarkup.includes(code), "Missing or prematurely visible code");
    }
    if (mode === "qr" || mode === "barcode") assert.equal(await page.locator("svg.bucks-" + mode).count(), 1);
    if (mode === "show") assert.match(await page.locator(".bucks-asset").innerText(), /Show this receipt/);
    const uses = await page.locator(".bucks-uses > div span").allTextContents();
    assert.deepEqual(uses, expectedUses);
    const deadline = page.locator("#receipt time[data-expiry]");
    assert.equal(await deadline.count(), merchantFeed ? 1 : 0);
    await shot(page, "receipt-" + name);
    const record = { mode, name, uses };
    if (merchantFeed) {
      const issued = Date.parse(await page.locator("#receipt .bucks-confirm time").getAttribute("datetime"));
      const expires = Date.parse(await deadline.getAttribute("datetime"));
      assert.ok(expires > Date.now() && expires > issued && expires <= issued + 300000);
      assert.equal(Date.parse(await page.locator(".bucks-asset").getAttribute("data-expires")), expires);
      record.validSeconds = (expires - issued) / 1000;
      // Simulate returning to a backgrounded receipt at the deadline. Only
      // the browser clock changes. No database time or server state changes.
      await page.clock.setFixedTime(new Date(expires));
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      assert.match(await page.locator(".bucks-asset").innerText(), /code has expired/);
      assert.equal(await page.locator(".bucks-asset strong,.bucks-asset svg,.bucks-expiry").count(), 0);
      if (mode === "qr") await shot(page, "expired-receipt");
      await page.clock.setFixedTime(new Date());
    }
    redemptions.push(record);
    await click(page, page.getByRole("link", { name: "Back to wallet" }));
    assert.equal(await amount("> strong"), balance);
    assert.equal(await page.locator("#history li").filter({ hasText: "Deal redeemed" }).count(), redemptions.length);
    assert.match(await page.locator("#history li").first().innerText(), /Deal redeemed[\s\S]*No charge/);
  }

  await coupon(shoes, "West Fort Worth");
  assert.equal(await page.locator(".bucks-variant h2").innerText(), "Fort Worth trail shoes");
  const terms = page.locator(".bucks-uses > div span");
  assert.deepEqual(await terms.allTextContents(), usage(2, 4, 0));
  await visit(page, new URL(page.url()).pathname);
  assert.deepEqual(await terms.allTextContents(), usage(2, 4, 0));
  await redeem("code", "fort-worth", usage(2, 4, 1));
  await coupon(shoes, "Downtown Dallas");
  assert.equal(await page.locator(".bucks-variant h2").innerText(), "Dallas road shoes");
  assert.deepEqual(await terms.allTextContents(), usage(2, 4, 1));
  assert.equal(await page.locator(".bucks-dots .used").count(), 1);
  await redeem("code", "dallas", usage(2, 4, 2));
  await coupon(shoes, "Downtown Dallas");
  assert.deepEqual(await terms.allTextContents(), usage(2, 4, 2));
  assert.equal(await page.locator(".bucks-confirm").innerText(), "No uses left today");
  assert.equal(await page.locator(".bucks-confirm form").count(), 0);
  await shot(page, "daily-limit");
  await visit(page, "/wallet");
  await coupon("20% off team gear", "Austin");
  await redeem("show", "austin", usage(1, 1, 1));
  await coupon("20% off team gear", "Austin");
  assert.equal(await page.locator(".bucks-confirm").innerText(), "No uses left");
  assert.equal(await page.locator(".bucks-confirm form").count(), 0);
  await shot(page, "total-limit");
  await visit(page, "/wallet");
  await coupon("15% off breakfast", "Houston");
  await redeem("barcode", "houston", usage(2, 3, 1));
  await coupon("25% off backpacks", "El Paso");
  await redeem("qr", "el-paso", usage(1, 2, 1));
  report.wallet = { earned, spent, balance, variance: earned - spent - balance, redemptions };
  await shot(page, "wallet-after", 1280);
}

try {
  for (let i = 0; i < cities.length; i++) await signup(i);
  const admin = await signIn("platform-admin");
  await visit(admin, "/trial-admin");
  assert.equal(await admin.locator("tbody tr").count(), people.length);
  await shot(admin, "registry");
  await submit(admin, "deal", { id: "test-round-rock", title: "Round Rock breakfast", code: "TEST-BREAKFAST",
    latitude: "30.6922", longitude: "-97.7431" });

  for (let i = 0; i < people.length; i++) {
    const page = await signIn(people[i], null, 390);
    report.returns.push(await membership(page, i, "Active trial"));
    const alerts = page.locator(".trial-alert");
    assert.equal(await alerts.count(), i === 0 ? 1 : 0);
    report.alerts.push({ account: people[i], count: await alerts.count() });
    if (i === 0) {
      assert.match(await alerts.innerText(), /Round Rock breakfast[\s\S]*Email · 29\.\d miles/);
      assert.ok(!(await body(page)).includes("TEST-BREAKFAST"));
      await shot(page, "inside");
      await visit(page, "/wallet");
      await click(page, page.locator(".bucks-card").first());
      await click(page, page.getByRole("link", { name: "View Coupon" }).first());
      await noProof(page);
      assert.equal(await page.locator(".bucks-confirm").innerText(), "Premium membership required");
      assert.equal(await page.locator(".bucks-confirm form").count(), 0);
    }
    if (i === 1) {
      await shot(page, "outside");
      await page.getByText("Cancel trial", { exact: true }).click();
      await submit(page, "cancel");
      report.cancelled = await membership(page, i, "Trial cancelled");
      assert.equal(await trialForm(page, "preferences").count(), 0);
      await shot(page, "cancelled");
    }
    await signOut(page);
  }
  await visit(admin, "/trial-admin");
  const donation = trialForm(admin, "donation");
  assert.match(await donation.innerText(), /one full year of premium\. Later donations do not extend it\./);
  const choice = donation.locator("select[name=person]");
  const label = await choice.locator("option").filter({ hasText: "trial-one" }).innerText();
  assert.ok(label.includes("Owls Basketball"));
  await choice.selectOption({ label });
  const submittedAt = Date.now();
  await submit(admin, "donation", { amount: "25.00", reference: "TEST-MEMBER-25" });
  const recordedBy = Date.now();
  assert.match(await admin.locator("tbody tr").filter({ hasText: "trial-one" }).innerText(), /Premium active/);
  await signOut(admin);
  const premium = await signIn(people[0]);
  report.premium = await membership(premium, 0, "Premium active");
  const activation = Date.parse(report.premium.premiumAt);
  assert.ok(submittedAt <= activation && activation <= recordedBy);
  await shot(premium, "premium");
  await wallet(premium);
  await signOut(premium);
  const cancelled = await signIn(people[1]);
  await membership(cancelled, 1, "Trial cancelled");
  await signOut(cancelled);
  assert.deepEqual(report.errors, []);
  report.passed = true;
  process.stdout.write(JSON.stringify({ wallet: report.wallet, screenshots: report.screenshots.length, passed: true }) + "\n");
} finally {
  await browser.close();
  await save("checks.json", JSON.stringify(report, null, 2) + "\n");
}
