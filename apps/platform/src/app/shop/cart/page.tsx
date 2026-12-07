import { cookies } from "next/headers";
import Link from "next/link";
import { cartCookieName, getCartLines, maxQuantity, readCart } from "@/lib/commerce/cart";
import { formatPrice } from "@/lib/commerce/catalog";
import { updateMerchQuantity } from "../actions";
import styles from "../shop.module.css";

export default async function CartPage() {
  const cart = getCartLines(readCart((await cookies()).get(cartCookieName)?.value));
  return (
    <>
      <Link className={styles.back} href="/shop">Continue browsing</Link>
      <h1>Cart</h1>
      {cart.length === 0 ? <p className={styles.cartNote}>Your cart is empty.</p> : (
        <>
          <ul className={styles.cartList}>
            {cart.map(({ product, variant, quantity, totalMinor, attribution }) => (
              <li key={variant.sku} data-catalog-variant={attribution.variantId}>
                <div>
                  <h2>{product.name}</h2>
                  <p>{variant.label} · {formatPrice(variant.priceMinor)} each</p>
                </div>
                <form action={updateMerchQuantity} className={styles.quantity}>
                  <input type="hidden" name="variant" value={variant.sku} />
                  <label htmlFor={variant.sku}>Quantity</label>
                  <input
                    id={variant.sku}
                    type="number"
                    name="quantity"
                    min={0}
                    max={maxQuantity}
                    defaultValue={quantity}
                    required
                    aria-label={`Quantity for ${product.name}, ${variant.label}`}
                  />
                  <button className="button button-small button-outline" type="submit">Update</button>
                </form>
                <form action={updateMerchQuantity}>
                  <input type="hidden" name="variant" value={variant.sku} />
                  <input type="hidden" name="quantity" value="0" />
                  <button className="button button-small button-outline" type="submit" aria-label={`Remove ${product.name}, ${variant.label}`}>Remove</button>
                </form>
                <strong>{formatPrice(totalMinor)}</strong>
              </li>
            ))}
          </ul>
          <div className={styles.summary}>
            <p>Sample subtotal <strong>{formatPrice(cart.reduce((sum, line) => sum + line.totalMinor, 0))}</strong></p>
            <Link className="button button-primary" href="/shop/checkout">View checkout status</Link>
          </div>
        </>
      )}
    </>
  );
}
