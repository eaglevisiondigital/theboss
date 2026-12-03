import { catalog, formatPrice } from "@/lib/commerce/catalog";

export function TeamGearCatalog({ team }: { team: string }) {
  return <section className="admin-section" aria-labelledby="team-gear-title">
    <h1 id="team-gear-title">Team gear for {team}</h1>
    <p>Browse sample BOSS gear and prices.</p>
    <div className="discount-grid">
      {catalog.map(product => <article className="coordination-card" key={product.slug}>
        <h2>{product.name}</h2>
        <p>{product.description}</p>
        <ul>{product.variants.map(variant => <li key={variant.sku}>{variant.label} · {formatPrice(variant.priceMinor)}</li>)}</ul>
      </article>)}
    </div>
  </section>;
}
