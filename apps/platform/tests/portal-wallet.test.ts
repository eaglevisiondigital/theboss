import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Board } from "../src/components/portal/board";
import { Discounts, validOffer } from "../src/components/portal/discounts";
import { portalScreen } from "../src/components/portal/shell";
import { portalAccess } from "../src/lib/portal/access";
import { discountGrant } from "../src/lib/portal/bucks";
import { categories, offers } from "../src/lib/portal/catalog";
import { portalPreviewTime } from "../src/lib/portal/fixtures";
import { initialBook } from "../src/lib/portal/registrations";
import { initialTools, teamDirectory } from "../src/lib/portal/team-tools";

const grant = discountGrant("supporter-bucks", "support", 2500, portalPreviewTime)!;
function wallet(params: string, tools = initialTools(), favorites: string[] = []) {
  return renderToStaticMarkup(createElement(Discounts, { query: new URLSearchParams(params), favorites, grant, tools }));
}

function board(params = "", hasDiscounts = true) {
  return renderToStaticMarkup(createElement(Board, { query: new URLSearchParams(params), hasDiscounts }));
}

function screen(person: string, params: string, tools = initialTools()) {
  const access = portalAccess(teamDirectory(tools), person, new Date(portalPreviewTime))!;
  const view = portalScreen({ access, query: new URLSearchParams(params), tools, book: initialBook(),
    responses: [], favorites: [], origin: "https://preview.invalid" });
  return view && renderToStaticMarkup(view);
}

test("catalog has local, national, travel, cash back and gift card filters without mixing nearby and online offers", () => {
  const local = wallet("tab=near");
  const online = wallet("tab=deals&mode=online");
  for (const offer of offers) {
    assert.equal(local.includes(offer.name), !offer.online);
    assert.equal(online.includes(offer.name), offer.online);
    assert.ok(validOffer(offer.id));
  }
  for (const category of categories) {
    const results = wallet(new URLSearchParams({ tab: "deals", category }).toString());
    for (const o of offers) assert.equal(results.includes(o.name), category === o.category);
  }
  assert.match(wallet("tab=deals&q=bbq"), /Cox Bros/);
  assert.doesNotMatch(wallet("tab=deals&q=bbq"), /Burger King/);
  assert.match(wallet("tab=favorites", initialTools(), ["away"]), /Away games/);
  assert.doesNotMatch(wallet("tab=favorites", initialTools(), ["away"]), /Practice gear/);
  assert.match(wallet("tab=account"), /December 22, 2027/);
  assert.doesNotMatch(local + online, /Vendor configuration|Partner sample|BOSS catalog|https?:\/\//);
});

test("catalog additions respect category visibility, direct offers and favorite authorization", () => {
  const tools = initialTools();
  tools.catalog.push({ id: "camp", category: "Travel", city: "", online: true, name: "Team stay", saving: "10% off" });
  assert.ok(validOffer("camp", tools));
  assert.match(wallet("tab=deals&category=Travel&mode=online", tools), /Team stay/);
  assert.match(wallet("tab=deals&offer=camp", tools), /Save to favorites/);
  assert.match(wallet("tab=deals&offer=camp", tools, ["camp"]), /Remove from favorites/);
  tools.vendors.find(s => s.category === "Travel")!.source = "Hidden";
  assert.equal(validOffer("camp", tools), false);
  assert.equal(wallet("tab=deals&offer=camp", tools), "");
  assert.doesNotMatch(wallet("tab=favorites", tools, ["camp"]), /Team stay/);
  assert.equal(validOffer("cox", tools), true);
  assert.equal(validOffer("__proto__", tools), false);
});

test("Discounts and Money Board use distinct routes, full-screen layouts and independent authorization", () => {
  const deals = screen("supporter-bucks", "view=discounts")!;
  assert.match(deals, /boss-bucks-discounts.jpeg/);
  assert.doesNotMatch(deals, /class="shell|Sign out|money-board.jpeg|<footer/);
  for (const label of ["Home", "Deals", "Near Me", "Favorites", "Account", "Search deals", "Browse deals"]) {
    assert.ok(deals.includes('aria-label="' + label + '"'));
  }
  for (const id of ["kid", "supporter", "coach", "parent-empty"]) {
    assert.equal(screen(id, "view=discounts"), null);
    assert.equal(screen(id, "view=board"), null);
  }
  assert.equal(screen("supporter-bucks", "view=board"), null);
  assert.match(screen("parent", "view=board&drive=owls-fall&kid=mia")!, /money-board.jpeg/);
  assert.equal(screen("parent", "view=board&drive=owls-fall&kid=leo"), null);
  const tools = initialTools();
  tools.drives.find(d => d.id === "owls-fall")!.active = false;
  assert.equal(screen("parent", "view=board&drive=owls-fall&kid=mia", tools), null);
});

test("the approved board has six rows, three disabled claims, matching progress and no payment command", () => {
  const body = board("drive=owls-fall&kid=mia");
  assert.match(body, /\$8,425/);
  assert.match(body, /\$15,000/);
  assert.match(body, /56% funded/);
  assert.doesNotMatch(body, /56\.1|Jump to Amount|method="post"|checkout|<footer/);
  const tiles = [...body.matchAll(/<strong>\$([\d,]+)<\/strong> (Available|Claimed by [^<]+)/g)];
  assert.deepEqual(tiles.map(t => Number(t[1].replace(",", ""))),
    [5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 300, 500, 750, 1000, 1500]);
  assert.deepEqual(tiles.filter(t => t[2] !== "Available").map(t => t.slice(1)),
    [["20", "Claimed by The Johnson Family"], ["50", "Claimed by Coach Miller"], ["250", "Claimed by Anonymous"]]);
  assert.equal([...body.matchAll(/<button type="button" disabled/g)].length, 3);
  assert.equal([...body.matchAll(/drive=owls-fall&amp;kid=mia&amp;amount=/g)].length, 15);
  assert.match(body, /More amounts below/);
  assert.doesNotMatch(board("", false), /view=discounts/);
});

test("board choices, search, supplemental amounts and spin remain synthetic", () => {
  assert.match(board("amount=1000"), /\$1,000/);
  assert.match(board("amount=20"), /unavailable/);
  assert.match(board("amount=-1"), /unavailable/);
  assert.match(board("mode=choose"), /Choose an amount/);
  assert.match(board("mode=more"), /\$2,000/);
  assert.match(board("mode=search&q=1,500"), /\$1,500/);
  assert.match(board("mode=search&q=001"), /No matching amounts/);
  assert.equal(board("mode=pay"), "");
  const spin = board("mode=spin");
  assert.match(spin, /Your spin/);
  assert.match(spin, /no payment is taken/);
  assert.doesNotMatch(spin, /class="mb-value">\$(20|50|250)</);
});
