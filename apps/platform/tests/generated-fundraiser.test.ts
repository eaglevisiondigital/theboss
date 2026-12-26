import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Next compiles CSS modules at build time. For the Node renderer, pass class
// names through unchanged and keep the actual component and links under test.
async function loadPage() {
  const hook = registerHooks({
    load(url, context, nextLoad) {
      if (!url.endsWith("/GeneratedFundraiser.module.css")) return nextLoad(url, context);
      return {
        format: "commonjs",
        source: "module.exports = new Proxy({}, {get: (_, name) => name === '__esModule' ? false : name})",
        shortCircuit: true,
      };
    },
  });
  try {
    return await import("../src/components/intake/GeneratedFundraiser");
  } finally {
    hook.deregister();
  }
}

const page = {
  id: "river",
  endsOn: "2027-01-30",
  intake: {
    orgType: "school_team" as const,
    name: "River Valley Runners",
    why: "Travel to the district meet.",
    goal: 2000,
    endsOn: "2027-01-15",
    photo: null,
    youtube: ["https://www.youtube.com/watch?v=abcdefghijk"],
    support: [30, 50, 80],
    board: { enabled: true, count: 3, step: 5 },
    purpose: "designated" as const,
  },
  participants: [{ id: "a", name: "Taylor" }, { id: "b", name: "Avery" }],
};

test("org and participant pages share intake details, current end date, tiers and a $10 Money Board", async () => {
  const { GeneratedFundraiser } = await loadPage();
  for (const participant of [null, ...page.participants]) {
    const html = renderToStaticMarkup(createElement(GeneratedFundraiser, { data: page, participant }));
    assert.match(html, /boss-plus-approved\.png/);
    assert.match(html, /River Valley Runners/);
    assert.match(html, /Travel to the district meet/);
    assert.match(html, /\$2,000 campaign goal/);
    assert.match(html, /2027-01-30/);
    assert.match(html, /href="https:\/\/www.youtube.com\/watch\?v=abcdefghijk"/);
    assert.equal(html.match(/Donations over \$25 come with a free year of Boss Bucks discount benefits, our thank-you gift\./g)?.length, 3);
    assert.deepEqual(Array.from(html.matchAll(/<span>(\$[\d,]+)<\/span><small>AVAILABLE/g), m => m[1]), ["$10", "$15", "$20"]);
    for (const price of ["$30", "$50", "$80", "$250", "$500", "$750"]) {
      assert.ok(html.includes(`<span>${price}</span>`));
    }
    assert.match(html, /\$1,000<\/span>/);
    assert.doesNotMatch(html, /<form|checkout|<input/i);
    if (participant) {
      assert.ok(html.includes(participant.name));
      assert.match(html, /href="\/give\/river"/);
      assert.doesNotMatch(html, /Participant pages/);
    } else {
      for (const { id } of page.participants) assert.ok(html.includes(`href="/give/river/${id}"`));
    }
  }
});

test("disabling the board preserves direct support and sponsor choices", async () => {
  const { GeneratedFundraiser } = await loadPage();
  const intake = { ...page.intake, board: { ...page.intake.board, enabled: false } };
  const html = renderToStaticMarkup(createElement(GeneratedFundraiser, {
    data: { ...page, intake }, participant: null,
  }));
  assert.doesNotMatch(html, /AVAILABLE/);
  assert.equal(html.match(/Donations over \$25/g)?.length, 2);
  assert.match(html, /Bronze/);
  assert.match(html, /Platinum/);
});
