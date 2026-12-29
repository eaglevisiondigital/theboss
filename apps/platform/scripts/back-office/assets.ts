import { readFileSync } from "node:fs";
import type { Asset } from "./app";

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
  add("/assets/hero-team-single-b.webp", "scripts/back-office/hero-team-single-b.webp", "image/webp");
  const css = ["portal", "groups", "fundraiser-pages", "staff"].map(name =>
    readFileSync("scripts/back-office/" + name + ".css"));
  assets.set("/portal.css", { type: "text/css", body: new Uint8Array(Buffer.concat(css)) });
  return assets;
}
