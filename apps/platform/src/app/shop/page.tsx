import Link from "next/link";
import { catalog, formatPrice } from "@/lib/commerce/catalog";
import styles from "./shop.module.css";

export default function CatalogPage() {
  return (
    <>
      <section className={styles.hero}>
        <h1>BOSS merch</h1>
        <p>Browse sample products and prices. Checkout is not live.</p>
      </section>
      <ul className={styles.catalog} aria-label="Products">
        {catalog.map((product) => (
          <li key={product.slug}>
            <Link className={styles.productCard} href={`/shop/products/${product.slug}`}>
              <div className={styles.swatch} data-color={product.color} aria-hidden="true">BOSS</div>
              <div className={styles.cardDetails}>
                <h2>{product.name}</h2>
                <p>{formatPrice(product.variants[0].priceMinor)}</p>
                <p className="muted">{product.variants.length} variants</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
