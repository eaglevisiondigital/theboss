import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PlatformLandingPage from "../src/app/page";

test("both public sign-in links keep their labels and use decorative arrows without font support", () => {
  const html = renderToStaticMarkup(createElement(PlatformLandingPage));
  const links = [...html.matchAll(/<a [^>]*href="\/login"[^>]*>(.*?)<\/a>/gs)].map(match => match[1]);
  assert.deepEqual(links.map(link => link.replace(/<[^>]+>/g, "").trim()), ["Sign In", "Sign in to The Boss"]);
  for (const link of links) {
    assert.match(link, /<svg[^>]*aria-hidden="true"[^>]*>.*<path /s);
  }
});
