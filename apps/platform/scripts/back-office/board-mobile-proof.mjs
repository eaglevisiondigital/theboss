/* global DOMMatrix, document, window, getComputedStyle, innerWidth, innerHeight */
// Isolated rendering of the actual grouped board with the platform stylesheet.
// From apps/platform, run once with --original and BOSS_TEST_OUTPUT set to a baseline folder.
// Run again with a fresh BOSS_TEST_OUTPUT and BOSS_BOARD_BASELINE set to the baseline folder.
// Add --sidebar-only to both runs for the 840 through 890 px comparison alone.
// All requests are intercepted. Only a synthetic cart read is allowed.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import process from "node:process";
import { build } from "esbuild";

const { chromium } = createRequire(import.meta.url)(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright-core");
const dir = resolve(process.env.BOSS_TEST_OUTPUT ?? ".next/board-mobile");
const baseline = process.env.BOSS_BOARD_BASELINE;
const original = process.argv.includes("--original");
const base = process.env.BOSS_BOARD_BASE ?? "098f5a56f2956c9281363b319d3428e9c271eb47";
assert.match(base, /^[0-9a-f]{40}$/);
const revision = execFileSync("git", ["rev-parse", original ? base : "HEAD"], { encoding: "utf8" }).trim();
await mkdir(dir, { recursive: true, mode: 0o700 });
const css = (
  await Promise.all(
    ["src/app/globals.css", "src/components/money-board/approved.css"].map((path) =>
      original
        ? execFileSync("git", ["show", revision + ":apps/platform/" + path], { encoding: "utf8" })
        : readFile(path, "utf8"),
    ),
  )
).join("\n");
const result = await build({
  bundle: true,
  write: false,
  platform: "browser",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  stdin: {
    resolveDir: process.cwd(),
    loader: "tsx",
    contents: `
    import {createRoot} from "react-dom/client";
    import {GroupedMoneyBoard} from "./src/components/money-board/portal";
    import {safeBoard, safeCart} from "./src/lib/money-board/contracts";
    const {initial,data,cart} = window.fixture;
    if(!safeBoard(initial) || !safeCart(cart)) throw Error("Bad fixture");
    createRoot(document.body).render(<><a className="skip-link" href="#main-content">Skip to content</a>
      <GroupedMoneyBoard initial={initial} data={data} path="local-board"/></>);`,
  },
});
const uuid = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const origin = "http://127.0.0.1:3196";
const html =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><body><script src="/board.js"></script></body></html>';
function fixture(mode) {
  const large = mode === "large";
  const hold = mode === "hold";
  const increment = large ? 1234567 : 500;
  const tiles = Array.from({ length: 50 }, (_, i) => ({
    ordinal: i + 1,
    id: uuid(i + 1),
    amount_minor: (i + 1) * increment,
    state:
      i === 3 || i === 10
        ? "claimed"
        : i === 4 || (hold && !i)
          ? "reserved"
          : i === 5
            ? "payment_pending"
            : "available",
    display_name: i === 3 ? "Oak Street Family" : i === 10 ? "River & Jane" : null,
  }));
  const net = large ? 875432198 : 842500;
  const initial = {
    version: 2,
    board_id: uuid(600),
    generation_id: uuid(601),
    title: "Community field trip",
    payment_available: false,
    goal_minor: large ? 999999999 : 1500000,
    start_minor: increment,
    increment_minor: increment,
    tile_count: 300,
    currency: "USD",
    reservation_seconds: 600,
    max_tiles: 50,
    tiles,
    progress: {
      scope: "money_board",
      verified_gross_minor: net,
      confirmed_corrections_minor: 0,
      net_raised_minor: net,
      claimed_count: 10,
      reserved_count: hold ? 3 : 2,
      available_count: hold ? 287 : 288,
      pending_checkout_minor: 6 * increment,
    },
  };
  const items =
    mode === "board" ? [] : [{ tile_id: uuid(1), ordinal: 1, amount_minor: increment, available: !hold }];
  const cart = {
    version: 1,
    state: hold ? "reserved" : "selection",
    currency: "USD",
    items,
    max_tiles: 50,
    max_total_minor: 1000000000,
    subtotal_minor: items.length ? increment : 0,
    session_expires_at: "2035-01-01",
    reservation_expires_at: hold ? "2030-01-01T00:10:00Z" : null,
    payment_available: false,
  };
  const data = {
    campaign: {
      name: "Community field trip",
      organization_name: "Lake District",
      allow_anonymous: true,
      allow_fee_cover: true,
      currency: "USD",
    },
    supporters: [
      {
        display_name: large ? "AnExtraordinarilyLongSupporterNameWithoutSpaces" : "West Family",
        amount_minor: increment,
      },
    ],
  };
  return { initial, cart, data };
}
const browser = await chromium.launch({
  headless: true,
  // Repaint the entire surface for byte comparisons, including dialog backdrops.
  args: ["--disable-partial-raster"],
  executablePath: process.env.BOSS_TEST_BROWSER_EXECUTABLE,
});
const log = { revision, baseline: original, checks: [], screenshots: [], exactMatches: [], iconOnly: [], wrappedNames: [], progress: [], wrappedCards: [], violations: [] };
const previous = baseline ? JSON.parse(await readFile(resolve(baseline, "results.json"), "utf8")) : null;
if (previous) assert.equal(previous.revision, base);
async function render(width, height, mode) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: width <= 600,
    hasTouch: width <= 600,
    serviceWorkers: "block",
  });
  const data = fixture(mode);
  await page.clock.setFixedTime(new Date("2030-01-01T00:00:00Z"));
  await page.addInitScript((value) => {
    window.fixture = value;
  }, data);
  page.on("pageerror", (e) => log.violations.push(e.message));
  await page.route("**/*", async (route) => {
    const request = route.request();
    const path = request.url().slice(origin.length);
    if (request.url().startsWith(origin + "/")) {
      if (request.method() === "GET") {
        if (path === "/") return route.fulfill({ body: html, contentType: "text/html" });
        if (path === "/board.js")
          return route.fulfill({ body: result.outputFiles[0].text, contentType: "application/javascript" });
        if (path === "/style.css") return route.fulfill({ body: css, contentType: "text/css; charset=utf-8" });
        if (/^\/money-board\/inter-(400|500|800|900)\.woff2$/.test(path))
          return route.fulfill({ path: "public" + path, contentType: "font/woff2" });
      }
      if (
        path === "/fundraise/local-board/cart" &&
        request.method() === "POST" &&
        request.postDataJSON().action === "open"
      ) {
        return route.fulfill({ json: { cart: data.cart } });
      }
    }
    log.violations.push("Unexpected request");
    return route.abort();
  });
  await page.goto(origin);
  await page
    .locator(mode === "board" ? ".tile:enabled" : "#sticky-cart:not([hidden])")
    .first()
    .waitFor({ state: "attached", timeout: 7000 });
  await page.evaluate(async () => {
    document.body.getBoundingClientRect();
    await document.fonts.ready;
  });
  return page;
}
async function shot(page, name) {
  await page.mouse.move(0, 0);
  // Let the fixed navigation finish painting after viewport changes.
  await page.evaluate(() => new Promise((done) => window.requestAnimationFrame(() => window.requestAnimationFrame(done))));
  const file = name + "-" + page.viewportSize().width + ".png";
  const bytes = await page.screenshot({ animations: "disabled", caret: "hide" });
  await writeFile(resolve(dir, file), bytes);
  log.screenshots.push(file);
  const { width } = page.viewportSize();
  const sidebar = width >= 851 && width <= 871;
  const prior = (previous ?? log).checks.find((row) => row.width === width && row.name === name);
  const selectors = (prior?.crowdedTiles ?? []).map((n) => `.money-board .tile[data-ordinal="${n}"]::after`);
  const withoutIcons = () => page.screenshot({
    animations: "disabled", caret: "hide",
    style: selectors.join(",") + " { visibility: hidden !important; }",
  });
  if (original && sidebar && selectors.length) {
    await writeFile(resolve(dir, "no-icons-" + file), await withoutIcons());
  }
  if (!previous) return;
  if (bytes.equals(await readFile(resolve(baseline, file)))) {
    log.exactMatches.push(file);
    return;
  }
  if (width >= 601 && width <= 736 && prior?.overflow > 0 && ["large", "long-amounts", "supporters"].includes(name)) {
    // Revert just the wrapping layout and return to the same scroll target.
    const grid = await page.addStyleTag({ content: ".money-board .hero { display: grid; }" });
    if (name === "long-amounts") await page.evaluate(() => document.querySelector(".tiles").scrollIntoView());
    if (name === "supporters") await page.evaluate(() => document.querySelector(".activity").scrollIntoView({ block: "center" }));
    const control = await page.screenshot({ animations: "disabled", caret: "hide" });
    await grid.evaluate((node) => node.remove());
    assert.ok(control.equals(await readFile(resolve(baseline, file))), "Change outside progress layout: " + file);
    await writeFile(resolve(dir, "control-" + file), control);
    log.wrappedCards.push(file);
    return;
  }
  if (prior?.amountOverrun > 0 && ["large", "long-amounts", "supporters"].includes(name)) {
    // A taller activity row also scales the gradient behind the board.
    // Restore just the original name layout and require the entire frame to match.
    const originalName = await page.addStyleTag({
      content: ".money-board .activity li > div > strong { display:inline; overflow-wrap:normal; }",
    });
    if (name === "supporters") {
      await page.evaluate(() => document.querySelector(".activity").scrollIntoView({ block: "center" }));
    }
    const control = await page.screenshot({ animations: "disabled", caret: "hide" });
    await originalName.evaluate((node) => node.remove());
    assert.ok(control.equals(await readFile(resolve(baseline, file))), "Change outside supporter wrapping: " + file);
    await writeFile(resolve(dir, "control-" + file), control);
    log.wrappedNames.push(file);
    return;
  }
  // Hide only the icons that lacked clearance in the original render.
  assert.ok(sidebar && selectors.length, "Unexpected change: " + file);
  const expected = await readFile(resolve(baseline, "no-icons-" + file));
  assert.ok((await withoutIcons()).equals(expected), "Change outside icons: " + file);
  log.iconOnly.push(file);
}
function measure() {
  const el = (s) => document.querySelector(s);
  const rect = (s) => el(s).getBoundingClientRect();
  const grid = rect(".tiles"),
    nav = rect(".bottom-nav");
  const bottom = Math.min(rect(".more-cue").top, el("#sticky-cart").hidden ? nav.top : rect("#sticky-cart").top);
  const clipped = [
    ...document.querySelectorAll(
      ".tile-amount,.tile-state,.raised,.goal strong,.mode-content,.activity li,.page-jump,.pagination,.range-caption,.spin-panel,.sticky-cart,.review-total",
    ),
  ].filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1);
  const labels = [...document.querySelectorAll(".tile")];
  const conflicts = labels.filter((tile) => {
    const icon = getComputedStyle(tile, "::after");
    if (icon.content === "none") return false;
    const amount = tile.querySelector(".tile-amount");
    const range = document.createRange();
    range.selectNodeContents(amount);
    const text = range.getBoundingClientRect(),
      box = tile.getBoundingClientRect();
    const dy = icon.transform === "none" ? 0 : new DOMMatrix(icon.transform).m42;
    const iconTop = box.top + tile.clientTop + parseFloat(icon.top) + dy;
    const iconLeft = box.right - tile.clientLeft - parseFloat(icon.right) - parseFloat(icon.width);
    return text.bottom > iconTop && text.top < iconTop + parseFloat(icon.height) && text.right > iconLeft - 2;
  });
  const checkboxes = [...document.querySelectorAll("dialog[open] input[type=checkbox]")];
  const checkboxFits = checkboxes.every(
    (input) => input.clientWidth <= 24 && input.closest("label").clientHeight >= 44,
  );
  const navTargets = [...el(".bottom-nav").children].every(
    (link) => link.clientWidth >= 44 && link.clientHeight >= 44,
  );
  const brand = rect(".brand");
  const contribution = el(".activity li > b");
  const row = contribution.parentElement;
  const amount = contribution.getBoundingClientRect();
  const details = row.querySelector("div");
  const contentRight = row.getBoundingClientRect().right - row.clientLeft - parseFloat(getComputedStyle(row).paddingRight);
  const tileTargets = labels.every((t) => t.clientHeight >= 44 && t.clientWidth >= 44);
  const available = el('.tile[data-state="available"]');
  const claimed = el('.tile[data-state="claimed"]');
  const stateMarks =
    getComputedStyle(available, "::after").content.includes("›") &&
    getComputedStyle(claimed, "::after").content.includes("✓") &&
    getComputedStyle(claimed).opacity === "1" &&
    getComputedStyle(el('.tile[data-state="payment_pending"]')).borderColor === "rgb(255, 79, 0)";
  return {
    viewport: innerWidth,
    amountOverrun: Math.max(0, amount.right - Math.min(contentRight, innerWidth)),
    supporterFits: details.scrollWidth <= details.clientWidth && details.getBoundingClientRect().right < amount.left,
    stateMarks,
    tileTargets,
    checkboxFits,
    navTargets,
    overflow: Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) - innerWidth,
    columns: getComputedStyle(el(".tiles")).gridTemplateColumns.split(" ").length,
    gridTop: Math.round(grid.top),
    rows: labels.filter(
      (t) =>
        t.getBoundingClientRect().top >= 0 &&
        t.getBoundingClientRect().bottom <= bottom + 0.5 &&
        t.getBoundingClientRect().left === grid.left,
    ).length,
    clipped: [...new Set(clipped.map((e) => e.className))],
    iconConflicts: conflicts.length,
    crowdedTiles: conflicts.map((tile) => tile.dataset.ordinal),
    navVisible: nav.bottom <= innerHeight + 1 && nav.top >= 0,
    navLinks: el(".bottom-nav").children.length,
    brandOffset: Math.round(brand.x + brand.width / 2 - innerWidth / 2),
    minPagerTarget: Math.round(
      Math.min(
        ...[...document.querySelectorAll(".pagination button")].map((e) => e.getBoundingClientRect().width),
      ),
    ),
    progressOverlap:
      rect(".progress-track").top >= Math.max(rect(".raised").bottom, rect(".goal strong").bottom)
        ? 0
        : Math.max(
            0,
            Math.round(rect(".raised").right - rect(".progress-track").left),
            Math.round(rect(".progress-track").right - rect(".goal strong").left),
          ),
    cartOverlap: el("#sticky-cart").hidden ? 0 : Math.max(0, Math.round(rect("#sticky-cart").bottom - nav.top)),
    dialogOverflow: el("dialog").open ? el("dialog").scrollWidth - el("dialog").clientWidth : 0,
  };
}
function measureProgress() {
  const card = document.querySelector(".progress-card");
  const box = card.getBoundingClientRect();
  const texts = [...card.querySelectorAll("strong, span")].map((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect();
  });
  const visible = texts.length === 6 && texts.every((r) =>
    r.width > 0 && r.height > 0 && r.left >= Math.max(0, box.left) && r.right <= Math.min(innerWidth, box.right) &&
    r.top >= Math.max(0, box.top) && r.bottom <= Math.min(innerHeight, box.bottom));
  const overlap = texts.some((r, i) => texts.slice(i + 1).some((s) =>
    r.left < s.right && r.right > s.left && r.top < s.bottom && r.bottom > s.top));
  return {
    width: innerWidth, visible, overlap,
    overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth, box.right - innerWidth,
      -box.left, card.scrollWidth - card.clientWidth),
  };
}
try {
  const sidebarOnly = process.argv.includes("--sidebar-only");
  if (sidebarOnly || !process.argv.includes("--quick")) {
    // Show all 50 tiles, including the last rows below a normal fold.
    const height = 1600;
    const page = await render(840, height, "board");
    for (let width = 840; width <= 890; width++) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.querySelector(".tiles").scrollIntoView({ block: "center" }));
      const metrics = await page.evaluate(measure);
      assert.equal(metrics.columns, width <= 850 ? 5 : 4);
      assert.equal(metrics.rows, Math.ceil(50 / metrics.columns), JSON.stringify(metrics));
      assert.equal(metrics.overflow, 0);
      if (!original) assert.equal(metrics.iconConflicts, 0, JSON.stringify({ width, ...metrics }));
      log.checks.push({ width, height, name: "sidebar", ...metrics });
      await shot(page, "sidebar");
    }
    await page.close();
  }
  for (const [width, height] of [
    [320, 568],
    [360, 800],
    [375, 812],
    [390, 844],
    [412, 915],
    [430, 932],
    [599, 900],
    [600, 900],
    [601, 900],
    [602, 900],
    [713, 900],
    [714, 900],
    [768, 1024],
    [1280, 900],
    [1366, 900],
    [1440, 900],
  ]) {
    if (sidebarOnly) break;
    if (process.argv.includes("--quick") && ![320, 390, 430].includes(width)) continue;
    const modes = [599, 602, 713, 714].includes(width) ? ["board"] : ["board", "cart", "large", "hold"];
    for (const mode of modes) {
      const page = await render(width, height, mode);
      const check = async (name) => {
        const metrics = await page.evaluate(measure);
        log.checks.push({ width, height, name, ...metrics });
        if (width <= 601 || width === 1366 || ["board", "grid", "supporters"].includes(name)) await shot(page, name);
      };
      await check(mode);
      if (mode === "board" && width >= 599 && width <= 850) {
        await page.evaluate(() => document.querySelector(".tiles").scrollIntoView());
        await check("grid");
        if (width === 601) {
          // Exercise a live resize as well as clean page loads at these widths.
          for (const target of [658, 714, 601]) {
            await page.setViewportSize({ width: target, height });
            const metrics = await page.evaluate(measure);
            if (!original) assert.equal(metrics.iconConflicts, 0);
            if (!original && target === 714) {
              const badge = await page.locator('.tile[data-state="claimed"]').first()
                .evaluate((t) => getComputedStyle(t, "::after").width);
              assert.equal(badge, "24px", "Claimed icon did not return to its original size");
            }
          }
        }
        await page.evaluate(() => window.scrollTo(0, 0));
      }
      if (mode === "board") {
        await page.locator("#spin-mode").click();
        await check("spin");
        await page.locator("#donate-mode").click();
        await page.locator("#jump-toggle").click();
        await check("jump");
        await page.locator("#range").click();
        await page.locator(".range-popover").waitFor();
        await check("range");
        await page.keyboard.press("Escape");
        await page.locator(".pagination").scrollIntoViewIfNeeded();
        await page.evaluate(() => document.querySelector(".pagination").scrollIntoView({ block: "center" }));
        await check("paging");
        await page.evaluate(() => document.querySelector(".activity").scrollIntoView({ block: "center" }));
        await check("activity");
      }
      if (mode === "large") {
        if (width === 601) {
          for (let target = 601; target <= 736; target++) {
            await page.setViewportSize({ width: target, height });
            const row = await page.evaluate(measureProgress);
            log.progress.push(row);
            assert.equal(row.width, target);
            if (!original) assert.ok(row.visible && !row.overlap && !row.overflow, JSON.stringify(row));
          }
          await page.setViewportSize({ width, height });
        }
        await page.evaluate(() => document.querySelector(".tiles").scrollIntoView());
        await check("long-amounts");
        await page.evaluate(() => document.querySelector(".activity").scrollIntoView({ block: "center" }));
        await check("supporters");
      }
      if (mode === "cart" || mode === "hold") {
        await page.locator(".sticky-cart button:visible, .cart-panel .primary:visible").click();
        await page.locator("dialog[open]").waitFor();
        if (mode === "hold") await page.getByRole("timer").getByText("10:00").waitFor({ timeout: 3000 });
        await check(mode === "cart" ? "review" : "reserved");
        if (mode === "hold") {
          await page.evaluate(() => document.querySelector("dialog form").scrollIntoView({ block: "center" }));
          await check("options");
        }
      }
      await page.close();
    }
    process.stdout.write(width + " checked\n");
  }
  assert.deepEqual(log.violations, []);
  if (!original)
    for (const row of log.checks.filter((r) => r.width <= 600)) {
      assert.equal(row.viewport, row.width, JSON.stringify(row));
      assert.ok(
        Math.abs(row.brandOffset) <= 1 &&
          row.minPagerTarget >= 44 &&
          row.navTargets &&
          row.tileTargets &&
          row.checkboxFits &&
          row.stateMarks,
        JSON.stringify(row),
      );
      assert.equal(row.progressOverlap, 0, JSON.stringify(row));
      if (row.name === "board") assert.ok(row.rows >= (row.width === 390 ? 6 : 2), JSON.stringify(row));
      assert.equal(row.overflow, 0, JSON.stringify(row));
      assert.equal(row.columns, 3);
      assert.deepEqual(row.clipped, [], JSON.stringify(row));
      assert.equal(row.iconConflicts, 0, JSON.stringify(row));
      assert.ok(
        row.navVisible && row.navLinks === 5 && row.cartOverlap === 0 && row.dialogOverflow === 0,
        JSON.stringify(row),
      );
    }
  if (!original) {
    for (const row of log.checks) {
      assert.equal(row.amountOverrun, 0, JSON.stringify(row));
      assert.ok(row.supporterFits, JSON.stringify(row));
      if (row.name === "supporters") {
        assert.ok(row.navVisible && !row.cartOverlap, JSON.stringify(row));
        assert.equal(row.overflow, 0, JSON.stringify(row));
      }
    }
    for (const row of log.checks.filter((r) => r.width > 600 && r.width <= 850)) {
      assert.equal(row.columns, 5);
      assert.equal(row.iconConflicts, 0, JSON.stringify(row));
      assert.ok(!row.clipped.includes("tile-amount"), JSON.stringify(row));
    }
    log.passed = true;
  }
} finally {
  await browser.close();
  await writeFile(resolve(dir, "results.json"), JSON.stringify(log, null, 2) + "\n");
}
