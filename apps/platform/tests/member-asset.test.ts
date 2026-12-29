import assert from "node:assert/strict";
import { test } from "node:test";
import QRCode from "qrcode";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RedemptionAsset } from "../src/components/member/asset";
import type { Redemption } from "../src/lib/member/deals";

const receipt: Redemption = {
  id: "receipt", dealId: "deal", title: "Save on team gear", merchant: "Pine Street Sports",
  location: "Austin", variant: "Austin offer", mode: "show", asset: "ABC123DEF456",
  instructions: "Show this receipt to the cashier at Austin.", redeemedAt: "2026-12-29T10:00:00.000Z",
  limit: 3, remaining: 2, dailyLimit: 1, dailyRemaining: 0, replayed: false,
};

function render(changes: Partial<Redemption> & { expiresAt?: string }) {
  return renderToStaticMarkup(createElement(RedemptionAsset, { receipt: { ...receipt, ...changes } }));
}

test("standalone receipts keep the chosen instrument inside BOSS", () => {
  for (const mode of ["code", "barcode", "qr", "show"] as const) {
    const html = render({ mode });
    assert.ok(html.includes(receipt.instructions));
    assert.equal(html.includes(receipt.asset), mode === "code");
    assert.equal(html.includes("<svg"), mode === "barcode" || mode === "qr");
    assert.doesNotMatch(html, /href|src=|<a\b|<form|<script|https?:/i);
    assert.equal(html, render({ mode, replayed: true }));
  }
});

test("an active merchant receipt includes a manual fallback and the exact merchant instructions", () => {
  const expiresAt = new Date(Date.now() + 300_000).toISOString();
  for (const mode of ["code", "show", "barcode", "qr"] as const) {
    const html = render({ mode, expiresAt, instructions: "Counter #3: Enter the 12 characters for $5 off." });
    assert.ok(html.includes('data-expires="' + expiresAt + '"'));
    assert.match(html, /Counter #3: Enter the 12 characters for <sup>\$<\/sup>5 off\./);
    assert.ok(html.includes("<strong>" + receipt.asset + "</strong>"));
    assert.equal(html.includes("Code 128 barcode"), mode === "barcode");
    assert.equal(html.includes("QR code"), mode === "qr");
    assert.doesNotMatch(html, /href|src=|<form|<script/);
  }
  assert.ok(render({ expiresAt, instructions: "S".repeat(500) }).includes(receipt.asset));
});

test("expired or malformed merchant deadlines never display the token", () => {
  for (const expiresAt of [new Date(Date.now() - 1000).toISOString(), "invalid"]) {
    const html = render({ mode: "barcode", expiresAt });
    assert.match(html, /expired/);
    assert.doesNotMatch(html, /<svg|ABC123DEF456|bucks-asset/);
  }
});

test("redemption assets reject incomplete receipts, external destinations and markup", () => {
  for (const bad of [{ id: "" }, { redeemedAt: "" }, { asset: "ABC123" }, { asset: "https://x.co" },
    { instructions: "S".repeat(501) }, { asset: "TEST12345678" }, { asset: "AABBCCGGHHII" },
    { instructions: "Visit merchant.example for the deal." }, { instructions: '<a href="/">Scan</a>' },
    { instructions: "Go to https://example.invalid/" }]) {
    const html = render({ mode: "qr", ...bad });
    assert.match(html, /role="alert"/);
    assert.doesNotMatch(html, /<svg|href|ABC123|example|https?:/);
  }
});

test("QR renders the token matrix within a four-module white margin", () => {
  const html = render({ mode: "qr" });
  const { modules } = QRCode.create(receipt.asset, { errorCorrectionLevel: "M" });
  const size = modules.size + 8;
  assert.ok(html.includes(`viewBox="0 0 ${size} ${size}"`));
  const dark = new Set([...html.matchAll(/M(\d+ \d+)h1v1h-1Z/g)].map(match => match[1]));
  for (let y = 0; y < modules.size; y++) {
    for (let x = 0; x < modules.size; x++) {
      assert.equal(dark.delete(`${x + 4} ${y + 4}`), Boolean(modules.get(y, x)));
    }
  }
  assert.equal(dark.size, 0);
});

test("Code 128 set B encodes ABC123DEF456 with checksum 4 and ten-module quiet zones", () => {
  const html = render({ mode: "barcode" });
  assert.match(html, /viewBox="0 0 187 56"/);
  const bars = [...html.matchAll(/M(\d+) 4h([1-4])v48h-\2Z/g)].map(m => [Number(m[1]), Number(m[2])]);
  assert.equal(bars.length, 46);
  assert.equal(bars[0][0], 10);
  assert.equal(bars[45][0] + bars[45][1], 177);
  const runs = bars.map(([x, width], i) => {
    const next = bars[i + 1];
    return String(width) + (next ? String(next[0] - x - width) : "");
  }).join("");
  // Start B, 12 characters, modulo-103 check and stop.
  assert.equal(runs, [
    "211214", "111323", "131123", "131321", "123221", "223211", "221132", "112313",
    "132113", "132311", "221231", "213212", "223112", "121322", "2331112",
  ].join(""));
});
