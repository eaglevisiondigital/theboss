import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ProfitCalculator } from "../src/components/fundraising/profit-calculator";
import { PublicHeader } from "../src/components/public-header";
import { CARD_PRICE, CARD_TIERS, MAX_CARDS, projectCardSales } from "../src/lib/fundraising/card-projection";

test("the first tier begins at one card and higher starting counts stay unspecified", () => {
  assert.equal(CARD_PRICE, 25);
  assert.deepEqual(CARD_TIERS.map(tier => tier.perCard), [10, 12, 14, 16, 18]);
  assert.deepEqual(CARD_TIERS.map(tier => tier.minimumCards), [1, null, null, null, null]);
});

test("card sales and profit at each rate are distinct for the same volume", () => {
  const projection = projectCardSales("37");
  assert.equal(projection?.sales, 925);
  assert.deepEqual(projection?.comparisons, [
    { perCard: 10, profit: 370 },
    { perCard: 12, profit: 444 },
    { perCard: 14, profit: 518 },
    { perCard: 16, profit: 592 },
    { perCard: 18, profit: 666 },
  ]);
});

test("zero cards give zero sales and profit, and one card starts at ten dollars", () => {
  const zero = projectCardSales("0");
  assert.equal(zero?.sales, 0);
  assert.deepEqual(zero?.comparisons.map(row => row.profit), [0, 0, 0, 0, 0]);
  const single = projectCardSales("01");
  assert.equal(single?.sales, 25);
  assert.equal(single?.comparisons[0].profit, 10);
});

test("the three example budgets use only the starting rate", () => {
  for (const [people, cardsEach, budget] of [[20, 5, 1000], [25, 8, 2000], [10, 6, 600]]) {
    assert.equal(projectCardSales(String(people * cardsEach))?.comparisons[0].profit, budget);
  }
});

test("empty, negative, fractional and malformed counts give no estimate", () => {
  for (const input of ["", " ", "-1", "+1", "3.5", "1e2", "12 cards", "0x10", "NaN", "Infinity"]) {
    assert.equal(projectCardSales(input), null, input);
  }
});

test("the largest supported count preserves whole dollar precision", () => {
  const projection = projectCardSales(String(MAX_CARDS));
  assert.ok(projection);
  assert.equal(BigInt(projection.sales), BigInt(MAX_CARDS) * 25n);
  assert.equal(BigInt(projection.comparisons[4].profit), BigInt(MAX_CARDS) * 18n);
  assert.equal(projectCardSales(String(MAX_CARDS + 1)), null);
});

test("public navigation links to the organizer page and keeps sign-in available", () => {
  const html = renderToStaticMarkup(createElement(PublicHeader));
  assert.match(html, /href="\/organizers">For Organizers<\/a>/);
  assert.match(html, /href="\/login">Sign In/);
});

test("the calculator labels the live estimate and shows conditional comparisons only", () => {
  const markup = renderToStaticMarkup(createElement(ProfitCalculator));
  const amounts = markup.match(/<sup>\$<\/sup>(?=\d)/g) ?? [];
  assert.ok(amounts.length >= 14);
  assert.equal(amounts.length, markup.match(/\$/g)?.length);
  const html = markup.replaceAll("<sup>$</sup>", "$");
  assert.match(html, /<label for="cards-sold">Cards sold<\/label>/);
  assert.match(html, /<output for="cards-sold" aria-live="polite"[^>]*>Projected profit at \$10 per card<strong>\$1,000/);
  assert.match(html, /\$25 per card · \$2,500 in sales/);
  assert.match(html, /Your agreement sets the sales targets for higher tiers/);
  assert.match(html, /one rate to every card/);
  assert.equal(html.match(/scope="row"/g)?.length, 5);
  assert.doesNotMatch(html, /<form|type="submit"|\u2014/);
});
