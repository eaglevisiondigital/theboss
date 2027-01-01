import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("family readers see a pending message until there is a certified game", async () => {
  const hooks = registerHooks({
    load: (url, context, next) => url.endsWith("/stats.module.css")
      ? { format: "commonjs", source: "module.exports = {}", shortCircuit: true }
      : next(url, context),
  });
  try {
    const { StatsReview } = await import("../src/app/app/stats/review");
    const reader = { role: "reader", org: "org", game: "game" } as const;
    for (const initial of [null, { role: "reader" as const, official: null }]) {
      const html = renderToStaticMarkup(createElement(StatsReview, { ...reader, initial }));
      assert.match(html, /No certified game yet/);
      assert.doesNotMatch(html, /Export certified game|Attach recording|Shot review|Family playback/);
    }
  } finally {
    hooks.deregister();
  }
});
