import Link from "next/link";
import { DealCard } from "@/components/merchant-discounts/cards";
import { basePath } from "@/lib/merchant-discounts/contracts";
import { loadOffers } from "@/lib/merchant-discounts/data";
import { issue } from "../actions";
import styles from "../discounts.module.css";

export default async function Offers({ searchParams }: PageProps<"/app/merchants/discounts/offers">) {
  const query = await searchParams;
  const market = typeof query.market === "string" && query.market.length <= 100 ? query.market.trim() : "";
  const offset = typeof query.offset === "string" && /^\d{1,6}$/.test(query.offset) ? Number(query.offset) : 0;
  const data = await loadOffers({ ...(market && { market }), offset });
  if (!data) return <p role="alert">We could not load these TEST offers.</p>;
  const path = (start: number) => basePath + "/offers?" + new URLSearchParams({ market, offset: String(start) });
  return <>
    <h1>Member offers</h1>
    <form className={styles.controls} method="get">
      <label>Market
        <select name="market" defaultValue={market}>
          <option value="">All areas in your membership</option>
          {data.markets.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      <button type="submit" className="button button-primary">Show offers</button>
    </form>
    {!data.deals.length && <p role="status">{data.markets.length
      ? "No offers match this selection." : "A membership covering a participating market is required."}</p>}
    <div className={styles.grid}>
      {data.deals.map(deal => <DealCard key={deal.id + deal.location_id} deal={deal} action={issue}
        merchant={{ name: deal.merchant_name, logo: deal.logo }}
        location={{ ...deal, id: deal.location_id, name: deal.location_name }} />)}
    </div>
    <nav className={styles.controls} aria-label="Offer pages">
      {offset > 0 && <Link href={path(Math.max(0, offset - 12))}>Previous offers</Link>}
      {data.has_more && <Link href={path(offset + 12)}>More offers</Link>}
    </nav>
  </>;
}
