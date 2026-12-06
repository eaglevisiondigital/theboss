import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Brand } from "../src/components/brand";
import { PublicHeader } from "../src/components/public-header";

test("the Boss Plus preview uses the approved mark without changing the home link", () => {
  const workspace = renderToStaticMarkup(createElement(Brand, { href: "/app", previewSurface: "bossplus" }));
  assert.match(workspace, /<a[^>]*aria-label="The Boss home"[^>]*href="\/app"/);
  assert.match(workspace, /<img[^>]*alt=""[^>]*src="\/brand\/boss-plus-approved\.png"/);
  assert.match(workspace, />THE BOSS<\/a>/);
  assert.doesNotMatch(workspace, /srcset=|\/_next\/image/);

  const publicHeader = renderToStaticMarkup(createElement(PublicHeader, { previewSurface: "bossplus" }));
  assert.match(publicHeader, /<a[^>]*aria-label="The Boss home"[^>]*href="\/"[^>]*><img/);
  assert.match(publicHeader, /href="\/login"/);
});

test("the ordinary, platform preview, and unknown surface retain text branding", () => {
  for (const previewSurface of [undefined, "platform", "unknown"]) {
    const html = renderToStaticMarkup(createElement(Brand, { previewSurface }));
    assert.match(html, /class="brand"[^>]*aria-label="The Boss home"[^>]*href="\/"[^>]*>THE BOSS<\/a>/);
    assert.doesNotMatch(html, /<img|boss-plus-approved/);
  }
});

test("the Boss Plus mark matches the bytes of the pinned owner-approved asset", async () => {
  const asset = await readFile(new URL("../public/brand/boss-plus-approved.png", import.meta.url));
  assert.equal(createHash("sha256").update(asset).digest("hex"),
    "eff7f7505194b7d3bab8ed5dac891272c077eb355ce978e6263192d2c84043ba");
});
