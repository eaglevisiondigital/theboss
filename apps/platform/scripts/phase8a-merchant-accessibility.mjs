// Run from apps/platform: node --import tsx scripts/phase8a-merchant-accessibility.mjs
// Set BOSS_TEST_PLAYWRIGHT_MODULE and BOSS_TEST_BROWSER_EXECUTABLE for local browser tooling.
// On an isolated X11 display with Orca running, set BOSS_TEST_ORCA_LOG to its --debug-file path.
/* global document, window */
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import process from "node:process";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, URL } from "node:url";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import {
  MerchantAccessibilityFixture, leadId, leadName, locationId, merchantId, portalPath, salesPath, terms,
} from "./phase8a-merchant-accessibility-fixture.ts";

const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("tsx/package.json"))("esbuild");
const { chromium } = require(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright");
const orcaLog = process.env.BOSS_TEST_ORCA_LOG;
const widths = [1280, 768, 390, 320];
const css = await readFile(new URL("../src/app/globals.css", import.meta.url), "utf8");
const fixture = await build({
  entryPoints: [fileURLToPath(new URL("./phase8a-merchant-accessibility-fixture.ts", import.meta.url))],
  bundle: true,
  write: false,
  platform: "browser",
  define: { "process.env.NODE_ENV": '"development"', "process.env": "{}" },
});

const proofCode = "a".repeat(64);
const rejectedCode = "b".repeat(64);
const commands = [];
const salesHeading = "Merchant sales workspace";
const portalHeading = "Merchant portal";

function fixturePage(salesPage) {
  const markup = renderToString(createElement(MerchantAccessibilityFixture, { salesPage }));
  const title = salesPage ? salesHeading : portalHeading;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${css}</style><div id="merchant-fixture">${markup}</div><script defer src="/fixture.js"></script></html>`;
}

const pages = { [salesPath]: fixturePage(true), [portalPath]: fixturePage(false) };
const server = createServer((request, response) => {
  switch (`${request.method} ${request.url}`) {
    case `GET ${salesPath}`:
    case `GET ${portalPath}`:
      response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      response.end(pages[request.url]);
      return;
    case "GET /fixture.js":
      response.writeHead(200, { "content-type": "text/javascript; charset=utf-8" });
      response.end(fixture.outputFiles[0].text);
      return;
    case "POST /app/merchants/mutate": {
      const chunks = [];
      request.on("data", chunk => chunks.push(chunk));
      request.on("end", () => {
        const command = JSON.parse(Buffer.concat(chunks));
        commands.push(command);
        const { action, input } = command;
        let receipt;
        if (action === "lead.activity" && input.lead_id === leadId) {
          receipt = { lead_id: leadId, resource_id: locationId };
        }
        if (input.merchant_id === merchantId && input.location_id === locationId && input.capability === proofCode) {
          if (action === "token.verify") receipt = { valid: true, terms, remaining_uses: 2 };
          if (action === "token.redeem") receipt = { redemption_id: leadId };
        }
        response.writeHead(receipt ? 200 : 422, { "content-type": "application/json" });
        response.end(JSON.stringify(receipt ? { ok: true, action, replayed: false, ...receipt } : {
          ok: false, outcome: "rejected", error: "Synthetic operation declined.",
        }));
      });
      return;
    }
    default:
      response.writeHead(404).end();
  }
});

await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(0, "127.0.0.1", resolve);
});
const origin = `http://127.0.0.1:${server.address().port}`;

async function expectFocus(locator) {
  await locator.and(locator.page().locator(":focus")).waitFor({ timeout: 3000 });
}

function salesLead(page) {
  return page.getByRole("article", { name: leadName });
}

function redemptionControls(page) {
  const console = page.getByRole("region", { name: "Merchant redemption console" });
  return {
    proof: console.getByLabel("One-time BOSS eligibility proof"),
    verify: console.getByRole("button", { name: "Verify current eligibility" }),
    heading: console.getByRole("heading", { name: terms.title }),
    confirm: console.getByRole("button", { name: "Confirm redemption once" }),
    cancel: console.getByRole("button", { name: "Cancel confirmation" }),
    status: console.getByRole("status"),
    review: console.getByRole("group", { name: terms.title }),
  };
}

async function tab(page, screenReader = false) {
  if (screenReader) execFileSync("xdotool", ["key", "--clearmodifiers", "Tab"]);
  else await page.keyboard.press("Tab");
}

async function verifyProof(page, controls, code = proofCode, screenReader = false) {
  await controls.proof.fill(code);
  await expectFocus(controls.proof);
  await tab(page, screenReader);
  await expectFocus(controls.verify);
  await page.keyboard.press("Enter");
}

async function speechSince(offset, expected) {
  const deadline = Date.now() + 5000;
  let speech;
  do {
    speech = (await readFile(orcaLog, "utf8")).slice(offset).split("\n").filter(line => line.includes("SPEECH OUTPUT:"));
    if (expected.every(pattern => speech.some(line => pattern.test(line)))) return;
    await delay(100);
  } while (Date.now() < deadline);
  assert.fail(`Orca speech did not include all expected announcements ${expected.join(", ")}\n${speech.slice(-20).join("\n")}`);
}

async function speechOffset() {
  return (await readFile(orcaLog, "utf8")).length;
}

try {
  await test("local synthetic Merchant and Sales accessibility", async t => {
    const browser = await chromium.launch({
      headless: !orcaLog,
      executablePath: process.env.BOSS_TEST_BROWSER_EXECUTABLE,
      args: ["--force-renderer-accessibility", "--disable-gpu"],
    });
    t.after(() => browser.close());

    async function open(context, path, width = 390, screenReader = false) {
      const offset = screenReader ? await speechOffset() : 0;
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      page.setDefaultTimeout(5000);
      const errors = [];
      const outside = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.route("**/*", async route => {
        if (new URL(route.request().url()).origin === origin) return route.continue();
        outside.push(route.request().url());
        return route.abort();
      });
      await page.goto(`${origin}${path}`);
      await page.locator("html[data-fixture-ready]").waitFor();
      context.after(async () => {
        await page.close();
        assert.deepEqual(errors, [], "browser errors");
        assert.deepEqual(outside, [], "requests outside the local fixture");
      });
      if (screenReader) {
        const title = await page.title();
        execFileSync("xdotool", ["search", "--onlyvisible", "--name", title, "windowfocus"]);
        await speechSince(offset, [new RegExp(`Finished loading ${title}`, "i")]);
      }
      return page;
    }

    for (const width of widths) {
      await t.test(`expanded Sales controls leave room for the focus outline at ${width}px`, async context => {
        const page = await open(context, salesPath, width);
        for (const label of ["Reassign opportunity", "Platform sales assignments"]) {
          const summary = page.getByText(label, { exact: true });
          await summary.press("Enter");
          await expectFocus(summary);
          const clearance = await summary.evaluate(element => {
            const next = element.closest("details[open]")?.querySelector("label");
            if (!next) throw new Error("Expected the first label in the expanded section");
            const style = element.ownerDocument.defaultView.getComputedStyle(element);
            const outline = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
            return next.getBoundingClientRect().top - element.getBoundingClientRect().bottom - outline;
          });
          assert.ok(clearance >= 0, `${label} overlaps its first field at ${width}px`);
        }
      });
      await t.test(`staff recognition is readable at ${width}px`, async context => {
        const page = await open(context, portalPath, width);
        await page.getByRole("link", { name: "Staff recognition" }).click();
        const panel = page.getByRole("region", { name: "Staff recognition" });
        const table = panel.getByRole("table", { name: "Staff recognition" });
        await table.getByRole("columnheader", { name: "Confirmed redemptions" }).waitFor();
        assert.deepEqual(await table.getByRole("rowheader").allTextContents(), ["Sam", "Riley"]);
        assert.deepEqual(await table.getByRole("cell").allTextContents(), ["32", "3"]);
        const bounds = await table.boundingBox();
        assert.ok(bounds && bounds.y >= 0 && bounds.y < 900 && bounds.x >= 0 && bounds.x + bounds.width <= width);
        assert.ok(await panel.evaluate(element => element.scrollWidth <= element.clientWidth));
      });

      await t.test(`populated Sales fits the measured ${width}px viewport`, async context => {
        const page = await open(context, salesPath, width);
        await page.getByText("Reassign opportunity", { exact: true }).press("Enter");
        await page.getByText("Platform sales assignments", { exact: true }).press("Enter");
        await page.getByLabel("New assigned rep ID").waitFor();
        await page.getByLabel("Verified person ID").waitFor();
        const geometry = await page.evaluate(() => ({
          viewport: window.innerWidth,
          client: document.documentElement.clientWidth,
          scroll: document.documentElement.scrollWidth,
          panelsFit: Array.from(document.querySelectorAll(".merchant-panel, .merchant-form input, .merchant-form select, .merchant-form textarea, .merchant-form button"))
            .filter(element => element.getClientRects().length)
            .every(element => {
              const { left, right } = element.getBoundingClientRect();
              return left >= 0 && right <= document.documentElement.clientWidth + 1;
            }),
        }));
        assert.equal(geometry.viewport, width);
        assert.ok(geometry.scroll <= geometry.client, JSON.stringify(geometry));
        assert.equal(geometry.panelsFit, true);
      });
    }

    await t.test("Sales keyboard order, activity submission, and disclosure transitions", async context => {
      const page = await open(context, salesPath, 320);
      const lead = salesLead(page);
      const note = lead.getByRole("textbox", { name: "Activity note" });
      const date = lead.getByLabel("Follow-up at (optional)");
      const record = lead.getByRole("button", { name: "Record sales activity" });
      const state = lead.getByRole("combobox", { name: "Pipeline state" });
      const start = commands.length;
      await page.keyboard.press("Tab");
      await expectFocus(page.getByRole("textbox", { name: "Prospect business name" }));
      await page.keyboard.press("Tab");
      await expectFocus(page.getByRole("combobox", { name: "Approved market" }));
      await note.focus();
      await page.keyboard.press("Shift+Tab");
      await expectFocus(lead.getByRole("combobox", { name: "Activity type" }));
      await page.keyboard.press("Tab");
      await expectFocus(note);
      await page.keyboard.type("Synthetic keyboard activity");
      await page.keyboard.press("Tab");
      await expectFocus(date);
      // Chromium tabs through the locale-specific segments of the native date-time field.
      for (let index = 0; index < 12 && await date.evaluate(element => element === document.activeElement); index += 1) {
        await page.keyboard.press("Tab");
      }
      await expectFocus(record);
      await page.keyboard.press("Enter");
      await page.getByRole("status").getByText("Change confirmed.").waitFor();
      await expectFocus(record);
      assert.deepEqual(commands.slice(start).map(({ action, input }) => ({ action, input })), [{
        action: "lead.activity", input: { lead_id: leadId, kind: "call", note: "Synthetic keyboard activity" },
      }]);
      await page.keyboard.press("Tab");
      await expectFocus(state);
      const reassign = lead.getByText("Reassign opportunity", { exact: true });
      await page.keyboard.press("Tab");
      await expectFocus(lead.getByRole("button", { name: "Update pipeline state" }));
      await page.keyboard.press("Tab");
      await expectFocus(lead.getByRole("button", { name: "Convert once to merchant prospect" }));
      await page.keyboard.press("Tab");
      await expectFocus(reassign);
      await page.keyboard.press("Space");
      await page.keyboard.press("Tab");
      await expectFocus(lead.getByRole("textbox", { name: "New assigned rep ID" }));
    });

    await t.test("Sales and Merchant expose screen-reader names, roles, and live feedback", async context => {
      const sales = await open(context, salesPath);
      const merchant = await open(context, portalPath);
      for (const [page, nodes] of [[sales, [["article", leadName], ["heading", "Assigned sales pipeline"], ["textbox", "Activity note"]]],
        [merchant, [["region", "Merchant redemption console"], ["textbox", "One-time BOSS eligibility proof"], ["button", "Verify current eligibility"]]]]) {
        const session = await page.context().newCDPSession(page);
        const result = await session.send("Accessibility.getFullAXTree");
        for (const [role, name] of nodes) {
          assert.ok(result.nodes.some(node => node.role?.value === role && node.name?.value === name), `${role} ${name}`);
        }
        assert.ok(result.nodes.some(node => node.role?.value === "status" && node.properties?.some(property => property.name === "live" && property.value.value === "polite")));
        await session.detach();
      }
      assert.match(await redemptionControls(merchant).proof.getAttribute("aria-describedby"), /\S/);
    });

    await t.test("Verify rejection keeps the proof focused and exposes the reason", async context => {
      const page = await open(context, portalPath);
      const controls = redemptionControls(page);
      await verifyProof(page, controls, rejectedCode);
      await controls.status.getByText("Eligibility could not be verified.").waitFor();
      await expectFocus(controls.proof);
      assert.equal(await controls.proof.inputValue(), rejectedCode);
      assert.equal(await controls.review.count(), 0);
    });

    await t.test("Verify success focuses reviewed terms with Confirm and Cancel next", async context => {
      const page = await open(context, portalPath);
      const controls = redemptionControls(page);
      assert.equal(await controls.review.count(), 0);
      await verifyProof(page, controls);
      await expectFocus(controls.heading);
      await controls.review.getByText("Remaining uses: 2").waitFor();
      assert.equal(await controls.verify.isDisabled(), true);
      assert.equal(await page.getByRole("status").getByText("Change confirmed.").count(), 0);
      await tab(page);
      await expectFocus(controls.confirm);
      await page.keyboard.press("Tab");
      await expectFocus(controls.cancel);
    });

    async function checkResolution(context, confirm, screenReader = false) {
      const page = await open(context, portalPath, 390, screenReader);
      const controls = redemptionControls(page);
      const status = confirm ? "Redemption confirmed once." : "Confirmation canceled.";
      const start = commands.length;
      const offset = screenReader ? await speechOffset() : 0;
      await verifyProof(page, controls, proofCode, screenReader);
      await expectFocus(controls.heading);
      if (screenReader) await speechSince(offset, [/Synthetic bakery offer heading 4/i]);
      await tab(page, screenReader);
      await expectFocus(controls.confirm);
      if (screenReader) await speechSince(offset, [/Confirm redemption once button/i]);
      if (!confirm) {
        await tab(page, screenReader);
        await expectFocus(controls.cancel);
        if (screenReader) await speechSince(offset, [/Cancel confirmation button/i]);
      }
      const resolutionOffset = screenReader ? await speechOffset() : 0;
      await page.keyboard.press("Space");
      await controls.status.getByText(status).waitFor();
      await expectFocus(controls.proof);
      assert.equal(await controls.proof.inputValue(), "");
      assert.equal(await controls.review.count(), 0);
      assert.equal(await page.getByRole("status").getByText("Change confirmed.").count(), 0);
      assert.deepEqual(commands.slice(start).map(({ action }) => action), confirm ? ["token.verify", "token.redeem"] : ["token.verify"]);
      if (screenReader) await speechSince(resolutionOffset, [confirm ? /Redemption confirmed once\./i : /Confirmation canceled\./i]);
    }

    await t.test("Confirm submits one synthetic action and returns to a cleared proof", context => checkResolution(context, true));
    await t.test("Cancel returns to a cleared proof without submitting a confirmation", context => checkResolution(context, false));

    if (orcaLog) {
      await t.test("Orca reads Sales headings, activity controls, and the live confirmation", async context => {
        const page = await open(context, salesPath, 390, true);
        const lead = salesLead(page);
        const offset = await speechOffset();
        await page.getByRole("textbox", { name: "Prospect business name" }).focus();
        await speechSince(offset, [/Prospect business name/i]);
        await tab(page, true);
        await expectFocus(page.getByRole("combobox", { name: "Approved market" }));
        await speechSince(offset, [/Approved market combo box/i]);
        await lead.getByRole("textbox", { name: "Activity note" }).fill("Synthetic screen-reader activity");
        await speechSince(offset, [/Activity note entry/i]);
        await lead.getByRole("button", { name: "Record sales activity" }).focus();
        await speechSince(offset, [/Record sales activity button/i]);
        await page.keyboard.press("Enter");
        await page.getByRole("status").getByText("Change confirmed.").waitFor();
        await speechSince(offset, [/Change confirmed\./i]);
        execFileSync("xdotool", ["key", "--clearmodifiers", "h"]);
        await speechSince(offset, [/(?:Assigned sales pipeline heading 2|follow up heading 4)/i]);
      });
      await t.test("Orca announces Verify rejection and returns to the named proof", async context => {
        const page = await open(context, portalPath, 390, true);
        const controls = redemptionControls(page);
        const offset = await speechOffset();
        await verifyProof(page, controls, rejectedCode, true);
        await expectFocus(controls.proof);
        await speechSince(offset, [/Eligibility could not be verified\./i]);
      });
      await t.test("Orca announces verified terms and Confirm completion", context => checkResolution(context, true, true));
      await t.test("Orca announces verified terms and Cancel completion", context => checkResolution(context, false, true));
    }
  });
} finally {
  await new Promise(resolve => server.close(resolve));
}
