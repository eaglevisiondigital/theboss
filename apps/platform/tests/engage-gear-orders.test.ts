import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GearShop } from "../src/components/engage-family/gear-shop";
import { changeGearQuantity, gearOrders, quoteGear, recordGearOrder, teamAssortment } from "../src/lib/engage-family/gear-orders";

const teamId = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";
const orderId = "00000000-0000-4000-8000-000000000003";
const jersey = { sku: "owls-m", name: "Owls jersey", variant: "Orange / M", priceMinor: 1995 };
const large = { ...jersey, sku: "owls-l", variant: "Orange / L", priceMinor: 2195 };
const cap = { sku: "hawks", name: "Hawks cap", variant: "Black", priceMinor: 1495 };
const source = JSON.stringify({ [teamId]: [{ ...jersey, note: "internal" }, large], [other]: [cap] });
const shop = teamAssortment(teamId, source)!;
const empty = { teamId, lines: [] };
const cart = changeGearQuantity(shop, changeGearQuantity(shop, empty, jersey.sku, 2), large.sku, 1);

function tab() {
  const entries = new Map<string, string>();
  return {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { entries.set(key, value); },
  };
}

test("gear projects only this team's configured products and renders a local cart without tender", () => {
  assert.deepEqual(shop, { teamId, items: [jersey, large] });
  assert.deepEqual(teamAssortment(other, source)?.items, [cap]);
  const html = renderToStaticMarkup(createElement(GearShop, { shop, team: "Owls", scope: "tab" }));
  assert.match(html, /Owls jersey/);
  assert.match(html, /Orange \/ M · \$19.95/);
  assert.match(html, /Your cart/);
  assert.match(html, /Save unpaid order/);
  assert.doesNotMatch(html, /Hawks|internal|Wallet|checkout|<form/i);
});

test("an absent, invalid or ambiguous team assortment cannot accept orders", () => {
  assert.equal(teamAssortment(teamId), null);
  assert.equal(teamAssortment(teamId, "bad-json"), null);
  assert.equal(teamAssortment(orderId, source), null);
  for (const items of [[], [jersey, jersey], [{ ...jersey, priceMinor: 1.5 }], [{ ...jersey, priceMinor: -1 }]]) {
    assert.equal(teamAssortment(teamId, JSON.stringify({ [teamId]: items })), null);
  }
});

test("variants stay separate, changing quantity reprices and zero removes the line", () => {
  assert.equal(quoteGear(shop, cart)?.subtotalMinor, 6185);
  const adjusted = changeGearQuantity(shop, cart, jersey.sku, 1);
  assert.equal(quoteGear(shop, adjusted)?.subtotalMinor, 4190);
  assert.equal(quoteGear(shop, changeGearQuantity(shop, adjusted, large.sku, 0))?.subtotalMinor, 1995);
  assert.equal(changeGearQuantity(shop, cart, cap.sku, 1), cart);
  assert.equal(changeGearQuantity(shop, cart, jersey.sku, 11), cart);
});

test("supplied prices and payment fields are ignored, wrong teams and malformed lines fail closed", () => {
  const line = { sku: jersey.sku, quantity: 1, priceMinor: 1, status: "paid" };
  const quote = quoteGear(shop, { teamId, lines: [line] });
  assert.deepEqual(quote?.lines, [{ ...jersey, quantity: 1 }]);
  assert.equal(quoteGear(shop, { ...cart, teamId: other }), null);
  for (const lines of [[], [line, line], [{ ...line, sku: cap.sku }], [{ ...line, quantity: 0 }], [{ ...line, quantity: 1.1 }]]) {
    assert.throws(() => recordGearOrder(tab(), "scope", shop, { teamId, lines }, orderId));
  }
  const excessive = { teamId, items: [{ ...jersey, priceMinor: Number.MAX_SAFE_INTEGER }] };
  assert.equal(quoteGear(excessive, { teamId, lines: [{ sku: jersey.sku, quantity: 2 }] }), null);
});

test("tab receipts isolate actors and teams, pin previous prices, and deduplicate repeated submissions", () => {
  const storage = tab();
  const [first] = recordGearOrder(storage, "A", shop, cart, orderId);
  assert.equal(first.status, "unpaid");
  assert.equal(first.subtotalMinor, 6185);
  assert.deepEqual(recordGearOrder(storage, "A", shop, cart, orderId), [first]);
  assert.deepEqual(gearOrders(storage, "B", teamId), []);
  assert.throws(() => gearOrders(storage, "A", other));
  const changed = { ...shop, items: [{ ...jersey, priceMinor: 2000 }, large] };
  assert.throws(() => recordGearOrder(storage, "A", changed, cart, orderId));
  recordGearOrder(storage, "A", changed, cart, crypto.randomUUID());
  assert.deepEqual(gearOrders(storage, "A", teamId).map(order => order.subtotalMinor), [6195, 6185]);
});

test("malformed or paid records never turn into valid gear orders", () => {
  const storage = tab();
  const [first] = recordGearOrder(storage, "A", shop, cart, orderId);
  for (const field of [{ status: "paid" }, { subtotalMinor: 0 }, { lines: [] }, { lines: [null] }]) {
    storage.setItem("A", JSON.stringify([{ ...first, ...field }]));
    assert.throws(() => gearOrders(storage, "A", teamId));
  }
});
