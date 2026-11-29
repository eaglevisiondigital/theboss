import assert from "node:assert/strict";
import { test } from "node:test";
import { catalog, findCatalogVariant, findProduct, formatPrice } from "../src/lib/commerce/catalog";
import { addToCart, getCartLines, maxQuantity, readCart } from "../src/lib/commerce/cart";

test("catalog product and variant IDs are unique and resolve to native prices", () => {
  const variantIds = catalog.flatMap((product) => product.variants.map(({ sku }) => sku));
  assert.equal(new Set(variantIds).size, variantIds.length);
  assert.equal(findProduct("boss-tee")?.name, "BOSS Tee");
  assert.equal(findCatalogVariant("tee-black-m")?.variant.priceMinor, 2000);
  assert.equal(formatPrice(2000), "$20.00");
});

test("cart keeps variants separate and prices each from the native catalog", () => {
  const first = addToCart([], "boss-tee", "tee-black-m");
  const cart = addToCart(addToCart(first, "boss-tee", "tee-black-l"), "boss-tee", "tee-black-m");
  const lines = getCartLines(readCart(JSON.stringify(cart)));
  assert.deepEqual(lines.map(({ variant, quantity, totalMinor }) => [variant.sku, quantity, totalMinor]), [
    ["tee-black-m", 2, 4000],
    ["tee-black-l", 1, 2000],
  ]);
  assert.deepEqual(lines[0].attribution, {
    channel: "boss-commerce", productId: "boss-tee", variantId: "tee-black-m",
  });
  assert.equal(addToCart(cart, "boss-cap", "tee-black-m"), cart);
});

test("malformed, unknown, duplicate and client-supplied cart values cannot alter attribution or prices", () => {
  assert.deepEqual(readCart("not a cart"), []);
  const lines = getCartLines(readCart(JSON.stringify([
    { sku: "not-a-product", quantity: 1 },
    { sku: "cap-black", quantity: 1, priceMinor: 1, attribution: "external" },
    { sku: "cap-black", quantity: 2 },
    { sku: "cap-orange", quantity: maxQuantity + 1 },
  ])));
  assert.equal(lines.length, 1);
  assert.equal(lines[0].totalMinor, 1800);
  assert.equal(lines[0].attribution.channel, "boss-commerce");
  assert.equal(addToCart([{ sku: "cap-black", quantity: maxQuantity }], "boss-cap", "cap-black")[0].quantity, maxQuantity);
});
