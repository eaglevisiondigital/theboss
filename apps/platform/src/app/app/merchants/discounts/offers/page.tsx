import Link from "next/link";
import { OfferDocumentNavigation, OfferLocations } from "@/components/merchant-discounts/locations";
import { uuid } from "@/lib/communications/input";
import { offerLocations } from "@/lib/merchant-discounts/locations";
import { DealCard } from "@/components/merchant-discounts/cards";
import { basePath } from "@/lib/merchant-discounts/contracts";
import { loadOffers } from "@/lib/merchant-discounts/data";
import { issue } from "../actions";
import styles from "../discounts.module.css";

export default async function Offers({ searchParams }: PageProps<"/app/merchants/discounts/offers">) {
  const query = await searchParams;
  const market = typeof query.market === "string" && query.market.length <= 100 ? query.market.trim() : "";
  const offset = typeof query.offset === "string" && /^\d{1,6}$/.test(query.offset) ? Number(query.offset) : 0;
  const path = (start: number) => basePath + "/offers?" + new URLSearchParams({ market, offset: String(start) });
  if (query.deal !== undefined || query.branch !== undefined) {
    if (!uuid(query.deal) || (query.branch !== undefined && !uuid(query.branch))) {
      return <p role="alert">Choose a valid offer and location.</p>;
    }
    const id = query.deal.toLowerCase();
    const branch = query.branch?.toLowerCase();
    const result = await offerLocations(id, branch, start => loadOffers({
      ...(market && { market }), offset: start, deal_id: id,
    }));
    const deal = result?.selected;
    const detailPath = path(offset) + "&deal=" + id;
    return <>
      <OfferDocumentNavigation />
      <a href={path(offset)}>Back to member offers</a>
      <h1>{result?.merchant ?? "Offer"} locations</h1>
      {!result ? <p role="alert">We could not load every location. <a href={detailPath}>Try again</a>.</p>
        : !result.places.length ? <p role="status">No eligible locations for this offer.</p> : <>
          {deal ? <DealCard deal={deal} action={issue} merchant={{ name: deal.merchant_name, logo: deal.logo }}
            location={{ ...deal, id: deal.location_id, name: deal.location_name }} />
            : branch && <p role="status">Choose another location. This one is no longer available.</p>}
          <OfferLocations places={result.places} path={detailPath} />
        </>}
    </>;
  }
  const data = await loadOffers({ ...(market && { market }), offset });
  if (!data) return <p role="alert">We could not load these TEST offers.</p>;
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
      {data.deals.map(deal => <div className={styles.group} key={deal.id + deal.location_id}>
        <a href={path(offset) + "&deal=" + deal.id}>Find the nearest {deal.merchant_name} location for this offer</a>
        <DealCard deal={deal} action={issue} merchant={{ name: deal.merchant_name, logo: deal.logo }}
          location={{ ...deal, id: deal.location_id, name: deal.location_name }} />
      </div>)}
    </div>
    <nav className={styles.controls} aria-label="Offer pages">
      {offset > 0 && <Link href={path(Math.max(0, offset - 12))}>Previous offers</Link>}
      {data.has_more && <Link href={path(offset + 12)}>More offers</Link>}
    </nav>
  </>;
}
