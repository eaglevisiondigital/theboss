import Link from "next/link";
import styles from "../shop.module.css";

export default function CheckoutStatusPage() {
  return (
    <section className={styles.state}>
      <h1>Checkout is not live</h1>
      <p>This is a storefront preview with sample prices. Payments and orders are unavailable.</p>
      <Link href="/shop/cart" className="button button-outline">Back to cart</Link>
    </section>
  );
}
