/* global document, getComputedStyle */
// Run from apps/platform with node --import tsx scripts/back-office/mission-mobile-proof.mjs.
// Serve only the static components and bundled assets. Never create a session or submit a form.
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import process from "node:process";
import { URL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright-core");
const { createElement: el } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { portalAssets } = require("./assets.ts");
const { Document } = require("../../src/components/back-office/shell.tsx");
const { MissionPage } = require("../../src/components/back-office/missions.tsx");
const { SupportBoard } = require("../../src/components/back-office/support-board.tsx");
const { safeBoard, safeCart } = require("../../src/lib/money-board/contracts.ts");

const root = resolve(process.env.BOSS_TEST_OUTPUT ?? ".next/mission-mobile-proof");
const baseline = process.env.BOSS_BOARD_BASE ?? "fe85309da95c9b634724f296d0730be1ba804e63";
assert.match(baseline, /^[0-9a-f]{40}$/);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const revision = git("rev-parse", "HEAD");
const baseCSS = git("show", baseline + ":apps/platform/scripts/back-office/board.css");
const assets = portalAssets();
const css = assets.get("/portal.css").body;
const local = name => readFile(new URL("./" + name, import.meta.url), "utf8");
const missionCSS = await local("missions.css");
const managerCSS = await local("board-manager.css");
const boardCSS = await local("board.css");
const id = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");

function fixture(large) {
  const increment = large ? 99_999_999 : 5555;
  const tiles = Array.from({ length: large ? 4 : 18 }, (_, i) => ({
    id: id(i + 1), ordinal: i + 1, amount_minor: increment * (i + 1), display_name: null,
    state: ["claimed", "reserved", "payment_pending"][i] ?? "available",
  }));
  const data = safeBoard({
    version: 2, board_id: id(30), generation_id: id(31), title: "Community service trip",
    reservation_seconds: 540, max_tiles: 10, currency: "USD", tiles, payment_available: false,
    goal_minor: tiles.reduce((sum, t) => sum + t.amount_minor, 0), start_minor: increment,
    increment_minor: increment, tile_count: tiles.length, progress: {
      scope: "money_board", claimed_count: 1, reserved_count: 2, available_count: tiles.length - 3,
      verified_gross_minor: increment, confirmed_corrections_minor: 0, net_raised_minor: increment,
      pending_checkout_minor: 3 * increment,
    },
  });
  const item = tiles[3];
  const selection = safeCart({
    version: 1, state: "selection", currency: "USD", max_tiles: 10, payment_available: false,
    items: [{ tile_id: item.id, ordinal: item.ordinal, amount_minor: item.amount_minor, available: true }],
    subtotal_minor: item.amount_minor, max_total_minor: 1_000_000_000,
    reservation_expires_at: null, session_expires_at: "2027-01-31T12:00:00Z",
  });
  assert.ok(data && selection);
  const mission = {
    type: "missions-trip", name: data.title, individual: "Alex Lee", destination: "Hill Country",
    why: "Help repair classrooms at a community center.", purpose: "Building supplies and travel.",
    endsOn: "2027-01-31", goalCents: data.goal_minor, tileCount: tiles.length,
    startCents: increment, incrementCents: increment, holdSeconds: data.reservation_seconds,
  };
  const csrf = "synthetic";
  const board = el(SupportBoard, { id: id(30), csrf, data, selection });
  return "<!doctype html>" + renderToStaticMarkup(el(Document, null,
    el(MissionPage, { name: "TEST supporter", csrf, mission }, board)));
}

const browser = await chromium.launch({ executablePath: process.env.BOSS_TEST_BROWSER_EXECUTABLE });
const results = { baseline, revision, checks: [] };
try {
  const page = await browser.newPage({ serviceWorkers: "block" });
  const blocked = [];
  const origin = "http://127.0.0.1:3100";
  const pages = new Map([["/standard", fixture(false)], ["/large", fixture(true)]]);
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin && request.method() === "GET") {
      const html = pages.get(url.pathname);
      if (html) return route.fulfill({ contentType: "text/html", body: html });
      const asset = assets.get(url.pathname);
      if (asset) return route.fulfill({ contentType: asset.type, body: Buffer.from(asset.body) });
    }
    blocked.push(url.pathname);
    return route.abort();
  });
  for (const phase of ["before", "after"]) {
    const dir = resolve(root, phase);
    await mkdir(dir, { recursive: true });
    const styles = missionCSS + (phase === "before" ? baseCSS : boardCSS) + managerCSS;
    assets.set("/portal.css", { type: "text/css", body: Buffer.concat([css, Buffer.from(styles)]) });
    for (const variant of pages.keys()) {
      await page.goto(origin + variant);
      for (const width of [320, 360, 390, 430, 600, 601, 768, 1366]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
        const metrics = await page.evaluate(async () => {
          await document.fonts.ready;
          const board = document.querySelector(".support-board");
          const tiles = board.querySelector(".board-tiles");
          const buttons = [...tiles.querySelectorAll("button")];
          const amountFits = [...board.querySelectorAll(".money")].every(money => {
            const box = money.closest("button,.board-cart,.board-progress").getBoundingClientRect();
            const amount = money.getBoundingClientRect();
            return amount.left >= box.left && amount.right <= box.right;
          });
          return {
            columns: getComputedStyle(tiles).gridTemplateColumns.split(" ").length,
            width: board.getBoundingClientRect().width, pageWidth: document.documentElement.scrollWidth,
            amountFits, tileHeight: buttons[0].offsetHeight,
            allTargetsFit: buttons.every(b => b.clientWidth >= 44 && b.clientHeight >= 44 && b.scrollWidth <= b.clientWidth),
            labels: buttons.slice(0, 5).map(b => b.querySelector(":scope > span").textContent),
            pendingOutline: getComputedStyle(buttons[2]).outline,
            claimedCheck: getComputedStyle(buttons[0].querySelector(":scope > span"), "::after").content,
            claimedBackground: getComputedStyle(buttons[0]).backgroundColor,
            selectedBackground: getComputedStyle(buttons[3]).backgroundColor,
            availableColor: getComputedStyle(buttons.at(-1).querySelector(":scope > span")).color,
            chevron: getComputedStyle(buttons.at(-1).querySelector(":scope > span"), "::after").borderRightWidth,
            cartLinkHeight: board.querySelector(".board-cart a").getBoundingClientRect().height,
          };
        });
        const shot = await page.screenshot({ fullPage: true });
        const file = variant.slice(1) + "-" + width + ".png";
        await writeFile(resolve(dir, file), shot);
        const hash = createHash("sha256").update(shot).digest("hex");
        results.checks.push({ phase, variant, width, file, hash, metrics });
        if (phase === "after") {
          const before = results.checks.find(r => r.phase === "before" && r.file === file);
          assert.deepEqual(metrics.labels, before.metrics.labels);
          if (width > 600) assert.equal(hash, before.hash, file);
          else {
            assert.equal(metrics.columns, variant === "/standard" ? 3 : 2, file);
            assert.ok(metrics.allTargetsFit && metrics.amountFits, file);
            assert.equal(metrics.pageWidth, width, file);
            assert.ok(Math.abs(metrics.width - width) < 1, file);
            assert.ok(metrics.tileHeight <= 64 && metrics.cartLinkHeight >= 44, file);
            assert.match(metrics.claimedCheck, /✓/);
            assert.equal(metrics.claimedBackground, "rgb(200, 204, 206)");
            assert.match(metrics.pendingOutline, /rgb\(255, 79, 0\).*solid 2px/);
            assert.equal(metrics.selectedBackground, "rgb(255, 79, 0)");
            if (variant === "/standard") {
              assert.equal(metrics.availableColor, "rgb(8, 103, 60)");
              assert.equal(metrics.chevron, "2px");
            }
          }
        }
      }
    }
  }
  assert.deepEqual(blocked, []);
  results.passed = true;
} finally {
  await browser.close();
  await writeFile(resolve(root, "checks.json"), JSON.stringify(results, null, 2) + "\n");
}
