"use client";

import { useEffect, useState } from "react";
import { maxQuantity } from "@/lib/commerce/cart";
import { formatPrice } from "@/lib/commerce/catalog";
import {
  changeGearQuantity, gearOrders, quoteGear, recordGearOrder, type Assortment, type GearCart, type GearOrder,
} from "@/lib/engage-family/gear-orders";

type Props = { team: string; shop: Assortment; scope: string };

export function GearShop({ team, shop, scope }: Props) {
  const [cart, setCart] = useState<GearCart>({ teamId: shop.teamId, lines: [] });
  const [orders, setOrders] = useState<GearOrder[]>([]);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    try {
      setOrders(gearOrders(window.sessionStorage, scope, shop.teamId));
    } catch {
      setNotice("This tab could not read your saved orders.");
    }
  }, [scope, shop.teamId]);

  const quote = quoteGear(shop, cart);
  function save() {
    try {
      setOrders(recordGearOrder(window.sessionStorage, scope, shop, cart, crypto.randomUUID()));
      setCart({ teamId: shop.teamId, lines: [] });
      setNotice("Unpaid order saved in this tab.");
    } catch {
      setNotice("Order could not be saved. Your cart is still here.");
    }
  }

  return <section className="engage-stack" aria-labelledby="team-gear-title">
    <header className="engage-banner">
      <h1 id="team-gear-title">Team gear for {team}</h1>
      <p>Orders stay in this tab until you close it. No payment or shipment starts here.</p>
    </header>
    <div className="discount-grid">
      {shop.items.map(item => {
        const quantity = cart.lines.find(line => line.sku === item.sku)?.quantity ?? 0;
        return <article className="coordination-card engage-stack" key={item.sku}>
          <h2>{item.name}</h2>
          <p>{item.variant} · {formatPrice(item.priceMinor)}</p>
          <label className="form-field">Quantity in cart
            <select aria-label={`Quantity for ${item.name}, ${item.variant}`} value={quantity}
              onChange={event => {
                setCart(changeGearQuantity(shop, cart, item.sku, Number(event.currentTarget.value)));
                setNotice("");
              }}>
              {Array.from({ length: maxQuantity + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </article>;
      })}
    </div>
    <section className="coordination-card engage-stack" aria-labelledby="gear-cart">
      <h2 id="gear-cart">Your cart</h2>
      {quote ? <OrderSummary order={quote} /> : <p>{cart.lines.length ? "Check your selections." : "Choose a quantity to add gear."}</p>}
      <button type="button" className={quote ? "button button-primary" : "button button-outline"} disabled={!quote} onClick={save}>Save unpaid order</button>
      <p role="status" hidden={!notice}>{notice}</p>
    </section>
    {orders.length > 0 && <section className="coordination-card engage-stack">
      <h2>Saved orders</h2>
      {orders.map(order => <details key={order.id}>
        <summary>Unpaid · {order.recordedAt.slice(0, 16).replace("T", " ")} UTC · {formatPrice(order.subtotalMinor)}</summary>
        <p className="coordination-hint">Order {order.id}</p>
        <OrderSummary order={order} />
      </details>)}
    </section>}
  </section>;
}

function OrderSummary({ order }: { order: Pick<GearOrder, "lines" | "subtotalMinor"> }) {
  return <>
    <ul>{order.lines.map(line => <li key={line.sku}>
      {line.quantity} × {line.name} · {line.variant} · {formatPrice(line.priceMinor * line.quantity)}
    </li>)}</ul>
    <p aria-live="polite">Subtotal {formatPrice(order.subtotalMinor)}</p>
  </>;
}
