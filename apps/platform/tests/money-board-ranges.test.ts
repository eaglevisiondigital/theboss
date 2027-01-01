import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RangePicker } from "../src/components/money-board/range-picker";

test("the selected range and menu show raised dollar signs while retaining precise labels", () => {
  const label = "$25.01–$49.01";
  const last = "$1,000.01–$1,250.01";
  const html = renderToStaticMarkup(createElement(RangePicker, {
    items: [{ page: 0, label }, { page: 1, label: last }],
    current: 0, total: 2, onSelect: () => {},
  }));
  assert.equal(html.match(/<sup class="range-dollar">\$<\/sup>/g)?.length, 6);
  assert.ok(html.includes('aria-label="Amount range: $25.01–$49.01. Choose a range"'));
  for (const text of [label, last]) assert.ok(html.includes('aria-label="' + text + '"'));
  assert.match(html.replace(/<[^>]+>/g, ""), /\$25\.01–\$49\.01.*\$1,000\.01–\$1,250\.01/);
});

test("other currency ranges and an empty selection introduce no dollar signs", () => {
  for (const items of [[], [{ page: 0, label: "€1.20–€8.99" }]]) {
    const html = renderToStaticMarkup(createElement(RangePicker, {
      items, current: 0, total: items.length, onSelect: () => {},
    }));
    assert.doesNotMatch(html, /range-dollar|\$/);
    if (items.length) assert.ok(html.includes(">€1.20–€8.99<"));
  }
});
