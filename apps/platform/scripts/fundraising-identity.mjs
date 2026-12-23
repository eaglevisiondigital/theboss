// From apps/platform, run node --import tsx scripts/fundraising-identity.mjs.
// Local rendering only. BOSS_TEST_OUTPUT optionally collects synthetic screenshots.
/* global document */
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import process from "node:process";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GroupedMoneyBoard } from "../src/components/money-board/portal.tsx";

const { chromium } = createRequire(import.meta.url)(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright");
const output = process.env.BOSS_TEST_OUTPUT;
const campaign = { name: "Spring travel", organization_name: "East Falcons", currency: "USD" };
const initial = {
  title: "Travel board", goal_minor: 100000, currency: "USD", reservation_seconds: 600,
  start_minor: 500, increment_minor: 500, tile_count: 6, progress: { net_raised_minor: 0, claimed_count: 0 },
  tiles: Array.from({ length: 6 }, (_, i) => ({
    id: String(i + 1), ordinal: i + 1, amount_minor: 500 * (i + 1), state: "available",
  })),
};

test("campaign and approved participant names stay visible across the phone breakpoint", async t => {
  let css = await readFile("src/app/globals.css", "utf8") + await readFile("src/components/money-board/approved.css", "utf8");
  for (const weight of [400, 500, 800, 900]) {
    const path = `/money-board/inter-${weight}.woff2`;
    css = css.replace(path, "data:font/woff2;base64," + await readFile("public" + path, "base64"));
  }
  if (output) await mkdir(output, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.BOSS_TEST_BROWSER_EXECUTABLE });
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true });
  for (const [label, name] of [["campaign", ""], ["participant", "Sam K."], ["long", "W".repeat(100)]]) {
    const data = { campaign, fundraiser: name ? { display_name: name } : null, supporters: [], leaderboard: [] };
    const markup = renderToStaticMarkup(createElement(GroupedMoneyBoard, { initial, data, path: "a".repeat(48) }));
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style>${markup}`);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator(".hero .intro").textContent(), "0 of 6 tiles claimed");
    const identity = page.locator(".hero .eyebrow");
    for (const width of [320, 390, 600, 601, 768, 1280]) {
      await t.test(`${label} at ${width}px`, async () => {
        await page.setViewportSize({ width, height: 844 });
        if (output) await page.screenshot({ path: join(output, `${label}-${width}.png`) });
        assert.ok(await identity.isVisible(), "Fundraiser identity is hidden");
        const text = await identity.textContent();
        for (const value of [campaign.organization_name, campaign.name, name].filter(Boolean)) {
          assert.ok(text.includes(value), `Missing ${value}`);
        }
        const rect = await identity.boundingBox();
        assert.ok(rect.x >= 0 && rect.x + rect.width <= width, "Name extends past the screen");
        assert.ok(await identity.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight),
          "Name is clipped");
      });
    }
  }
});
