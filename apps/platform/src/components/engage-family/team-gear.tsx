import { bucksMoney } from "@/lib/boss-bucks/money";
import { catalog, formatPrice } from "@/lib/commerce/catalog";

function GearPrice({ minor }: { minor: number }) {
  const price = formatPrice(minor);
  if (!price.startsWith("$")) return price;
  return <span style={{ whiteSpace: "nowrap" }}>
    <sup style={{ fontSize: "0.5em", verticalAlign: "super", lineHeight: 0 }}>$</sup>{price.slice(1)}
  </span>;
}

export function TeamGearCatalog({ team, previewSurface }: { team: string; previewSurface?: string }) {
  const preview = previewSurface === "platform";
  return <section className={preview ? "admin-section game-list-section" : "admin-section"} aria-labelledby="team-gear-title">
    <h1 id="team-gear-title">Team gear for {team}</h1>
    <p>Browse sample BOSS gear and prices.{preview && " Choose a style to preview the price. Ordering is disabled."}</p>
    <div className="discount-grid">
      {catalog.map(product => <article className={preview ? "coordination-card form-field" : "coordination-card"} key={product.slug}>
        <h2>{product.name}
          {preview && product.variants.every(item => item.priceMinor === product.variants[0].priceMinor) &&
            <> · <GearPrice minor={product.variants[0].priceMinor} /></>}
        </h2>
        <p className={preview ? "coordination-hint" : undefined}>{product.description}</p>
        {preview ? <label className="form-field">
          <span>{product.name} variant and price</span>
          <select defaultValue={product.variants[0].sku}>
            {product.variants.map(variant => <option key={variant.sku} value={variant.sku}>
              {variant.label} · {bucksMoney(variant.priceMinor, "USD")}
            </option>)}
          </select>
        </label> : <ul>{product.variants.map(variant => <li key={variant.sku}>{variant.label} · <GearPrice minor={variant.priceMinor} /></li>)}</ul>}
      </article>)}
    </div>
  </section>;
}
