import { maxQuantity } from "../commerce/cart";
import { isRecord, uuid } from "../communications/input";

type Item = Readonly<{ sku: string; name: string; variant: string; priceMinor: number }>;
export type Assortment = Readonly<{ teamId: string; items: readonly Item[] }>;
export type GearCart = Readonly<{ teamId: string; lines: readonly { sku: string; quantity: number }[] }>;
type OrderLine = Item & { quantity: number };
export type GearOrder = Readonly<{
  teamId: string;
  id: string;
  recordedAt: string;
  status: "unpaid";
  lines: readonly OrderLine[];
  subtotalMinor: number;
}>;

function label(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 100;
}

function readItem(value: unknown): Item | null {
  if (!isRecord(value) || typeof value.sku !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(value.sku)
    || !label(value.name) || !label(value.variant) || typeof value.priceMinor !== "number"
    || !Number.isSafeInteger(value.priceMinor) || value.priceMinor < 0) return null;
  return { sku: value.sku, name: value.name, variant: value.variant, priceMinor: value.priceMinor };
}

// Only the authorized team's projection leaves the server. No fallback to another team's list.
export function teamAssortment(teamId: string, source?: string): Assortment | null {
  if (!uuid(teamId) || !source) return null;
  try {
    const all: unknown = JSON.parse(source);
    if (!isRecord(all)) return null;
    const choices = all[teamId];
    if (!Array.isArray(choices) || !choices.length) return null;
    const items: Item[] = [];
    for (const choice of choices) {
      const item = readItem(choice);
      if (!item || items.some(row => row.sku === item.sku)) return null;
      items.push(item);
    }
    return { teamId, items };
  } catch {
    return null;
  }
}

function validQuantity(quantity: unknown): quantity is number {
  return typeof quantity === "number" && Number.isInteger(quantity) && quantity >= 1 && quantity <= maxQuantity;
}

export function changeGearQuantity(shop: Assortment, cart: GearCart, sku: string, quantity: number): GearCart {
  if (cart.teamId !== shop.teamId || !shop.items.some(item => item.sku === sku)
    || (quantity !== 0 && !validQuantity(quantity))) return cart;
  const lines = cart.lines.filter(line => line.sku !== sku);
  if (quantity) lines.push({ sku, quantity });
  return { teamId: shop.teamId, lines };
}

function total(lines: readonly OrderLine[]) {
  const subtotalMinor = lines.reduce((sum, item) => sum + item.quantity * item.priceMinor, 0);
  return Number.isSafeInteger(subtotalMinor) ? subtotalMinor : null;
}

// The cart contributes only SKU and quantity. Product, price and team come from the assortment.
export function quoteGear(shop: Assortment, cart: GearCart) {
  if (shop.teamId !== cart.teamId || !cart.lines.length || cart.lines.length > shop.items.length) return null;
  const lines: OrderLine[] = [];
  for (const { sku, quantity } of cart.lines) {
    const item = shop.items.find(entry => entry.sku === sku);
    if (!item || !validQuantity(quantity) || lines.some(line => line.sku === sku)) return null;
    lines.push({ ...item, quantity });
  }
  const subtotalMinor = total(lines);
  return subtotalMinor === null ? null : { teamId: shop.teamId, lines, subtotalMinor };
}

type TabStorage = Pick<Storage, "getItem" | "setItem">;

// Local receipts have no fulfillment or payment authority. Preserve the original price on redisplay.
export function gearOrders(storage: TabStorage, scope: string, teamId: string): GearOrder[] {
  const raw = storage.getItem(scope);
  if (!raw) return [];
  const data: unknown = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error("Unreadable gear orders");
  return data.map(row => {
    if (!isRecord(row) || row.teamId !== teamId || row.status !== "unpaid" || !uuid(row.id)
      || !label(row.recordedAt) || !Number.isFinite(Date.parse(row.recordedAt))
      || !Array.isArray(row.lines) || !row.lines.length) throw new Error("Unreadable gear order");
    const lines = row.lines.map(line => {
      const item = readItem(line);
      if (!item || !validQuantity(line.quantity)) throw new Error("Unreadable gear line");
      return { ...item, quantity: line.quantity };
    });
    const subtotalMinor = total(lines);
    if (subtotalMinor === null || subtotalMinor !== row.subtotalMinor) throw new Error("Invalid gear subtotal");
    return { teamId, id: row.id, status: "unpaid", recordedAt: row.recordedAt, lines, subtotalMinor };
  });
}

export function recordGearOrder(storage: TabStorage, scope: string, shop: Assortment, cart: GearCart, orderId: string) {
  const quote = quoteGear(shop, cart);
  if (!quote || !uuid(orderId)) throw new Error("Check the team and cart");
  const prior = gearOrders(storage, scope, shop.teamId);
  const existing = prior.find(order => order.id === orderId);
  if (existing) {
    if (JSON.stringify(existing.lines) !== JSON.stringify(quote.lines)) throw new Error("Order already recorded");
    return prior;
  }
  const order: GearOrder = { ...quote, id: orderId, status: "unpaid", recordedAt: new Date().toISOString() };
  const orders = [order, ...prior];
  storage.setItem(scope, JSON.stringify(orders));
  return orders;
}
