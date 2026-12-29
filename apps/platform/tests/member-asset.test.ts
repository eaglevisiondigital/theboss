import assert from "node:assert/strict";
import { test } from "node:test";
import QRCode from "qrcode";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RedemptionAsset } from "../src/components/member/asset";
import type { Redemption } from "../src/lib/member/deals";

const receipt: Redemption = {
  id: "receipt", dealId: "deal", title: "Save on team gear", merchant: "Pine Street Sports",
  location: "Austin", variant: "Austin offer", mode: "show", asset: "ABC123XYZ789",
  instructions: "Show this receipt to the cashier at Austin.", redeemedAt: "2026-12-29T10:00:00.000Z",
  limit: 3, remaining: 2, dailyLimit: 1, dailyRemaining: 0, replayed: false,
};

function render(changes: Partial<Redemption>) {
  return renderToStaticMarkup(createElement(RedemptionAsset, { receipt: { ...receipt, ...changes } }));
}

test("only code mode prints the BOSS token and every mode keeps redemption inside BOSS", () => {
  for (const mode of ["code", "barcode", "qr", "show"] as const) {
    const html = render({ mode });
    assert.ok(html.includes(receipt.instructions));
    assert.equal(html.includes(receipt.asset), mode === "code");
    assert.equal(html.includes("<svg"), mode === "barcode" || mode === "qr");
    assert.doesNotMatch(html, /href|src=|<a\b|<form|<script|https?:/i);
    assert.equal(html, render({ mode, replayed: true }));
  }
});

test("redemption assets reject incomplete receipts, external destinations and markup", () => {
  for (const bad of [{ id: "" }, { redeemedAt: "" }, { asset: "ABC123" }, { asset: "https://x.co" },
    { instructions: "Visit merchant.example for the deal." }, { instructions: '<a href="/">Scan</a>' },
    { instructions: "Go to https://example.invalid/" }]) {
    const html = render({ mode: "qr", ...bad });
    assert.match(html, /role="alert"/);
    assert.doesNotMatch(html, /<svg|href|ABC123|example|https?:/);
  }
});

test("QR renders the token matrix within a four-module white margin", () => {
  const html = render({ mode: "qr" });
  const { modules } = QRCode.create(receipt.asset, { errorCorrectionLevel: "Q" });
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

test("Code 39 frames ABC123XYZ789 with start, stop, separators and ten-module quiet zones", () => {
  const html = render({ mode: "barcode" });
  assert.match(html, /viewBox="0 0 201 56"/);
  const bars = [...html.matchAll(/M(\d+) 4h([12])v48h-\2Z/g)].map(m => [Number(m[1]), Number(m[2])]);
  assert.equal(bars.length, 70);
  assert.equal(bars[0][0], 10);
  assert.equal(bars[69][0] + bars[69][1], 191);
  // Known Code 39 symbol masks. One bit for each wide bar or wide gap.
  const masks = [];
  for (let i = 0; i < bars.length; i += 5) {
    let mask = 0;
    for (let j = i; j < i + 5; j++) {
      const [x, width] = bars[j];
      mask = 2 * mask + width - 1;
      if (j + 1 === bars.length) break;
      const gap = bars[j + 1][0] - x - width;
      if (j === i + 4) assert.equal(gap, 1);
      else mask = 2 * mask + gap - 1;
    }
    masks.push(mask);
  }
  assert.deepEqual(masks, [0x094, 0x109, 0x049, 0x148, 0x121, 0x061, 0x160,
    0x091, 0x190, 0x0d0, 0x025, 0x124, 0x064, 0x094]);
});
