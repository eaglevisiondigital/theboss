import Link from "next/link";
import { notFound } from "next/navigation";
import { findProduct, formatPrice } from "@/lib/commerce/catalog";
import { addMerch } from "../../actions";
import styles from "../../shop.module.css";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = findProduct((await params).slug);
  if (!product) notFound();

  return (
    <>
      <Link className={styles.back} href="/shop">Back to catalog</Link>
      <section className={styles.productLayout}>
        <div className={styles.swatch} data-color={product.color} aria-hidden="true">BOSS</div>
        <div className={styles.details}>
          <h1>{product.name}</h1>
          <p>{product.description} This is a sample product.</p>
          <form action={addMerch} className={styles.buyForm}>
            <input type="hidden" name="product" value={product.slug} />
            <label htmlFor="variant">Variant</label>
            <select id="variant" name="variant" required defaultValue="">
              <option value="" disabled>Choose a variant</option>
              {product.variants.map((variant) => (
                <option key={variant.sku} value={variant.sku}>
                  {variant.label} · {formatPrice(variant.priceMinor)}
                </option>
              ))}
            </select>
            <button className="button button-primary" type="submit">Add to cart</button>
          </form>
        </div>
      </section>
    </>
  );
}
