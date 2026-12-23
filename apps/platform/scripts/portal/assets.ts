import { readFileSync } from "node:fs";
import type { Asset } from "./app";

// One allowlist for both adapters. Bodies, including the original brand mark, are served unchanged.
export function portalAssets() {
  const assets = new Map<string, Asset>();
  function add(path: string, file: string, type: string) {
    assets.set(path, { type, body: new Uint8Array(readFileSync(file)) });
  }
  add("/brand/boss-plus-approved.png", "public/brand/boss-plus-approved.png", "image/png");
  for (const weight of [400, 500, 800, 900]) {
    const name = "/inter-" + weight + ".woff2";
    add(name, "public/money-board" + name, "font/woff2");
  }
  for (const file of ["family-hub-approved.png", "boss-bucks-wallet-approved.png", "boss-bucks-discounts.jpeg", "money-board.jpeg", "hero-team-single-b.webp"]) {
    const path = "/assets/" + file;
    add(path, "scripts/portal" + path, "image/" + file.split(".").pop());
  }
  const css = ["portal", "discounts", "funds", "team", "board", "merchant"].map(name => readFileSync("scripts/portal/" + name + ".css", "utf8")).join("\n");
  assets.set("/portal.css", { type: "text/css", body: new TextEncoder().encode(css) });
  return assets;
}
