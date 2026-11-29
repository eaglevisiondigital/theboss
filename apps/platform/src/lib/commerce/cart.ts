import { findCatalogVariant } from "./catalog";

export const cartCookieName = "boss_merch_preview_cart";
export const maxQuantity = 10;

type CartItem = { sku: string; quantity: number };

export function readCart(value: string | undefined): CartItem[] {
  if (!value || value.length > 2048) return [];
  try {
    const entries: unknown = JSON.parse(value);
    if (!Array.isArray(entries)) return [];

    const cart: CartItem[] = [];
    for (const entry of entries) {
      if (
        !entry ||
        typeof entry.sku !== "string" ||
        !findCatalogVariant(entry.sku) ||
        !Number.isInteger(entry.quantity) ||
        entry.quantity < 1 ||
        entry.quantity > maxQuantity ||
        cart.some((item) => item.sku === entry.sku)
      ) continue;
      cart.push({ sku: entry.sku, quantity: entry.quantity });
    }
    return cart;
  } catch {
    return [];
  }
}

export function addToCart(cart: CartItem[], slug: string, sku: string): CartItem[] {
  const match = findCatalogVariant(sku);
  if (match?.product.slug !== slug) return cart;

  const existing = cart.find((item) => item.sku === sku);
  if (!existing) return [...cart, { sku, quantity: 1 }];

  return cart.map((item) => item.sku === sku
    ? { ...item, quantity: Math.min(maxQuantity, item.quantity + 1) }
    : item);
}

export function getCartLines(cart: CartItem[]) {
  return cart.flatMap(({ sku, quantity }) => {
    const match = findCatalogVariant(sku);
    if (!match) return [];
    return [{
      ...match,
      quantity,
      totalMinor: match.variant.priceMinor * quantity,
      attribution: { channel: "boss-commerce", productId: match.product.slug, variantId: sku },
    }];
  });
}
