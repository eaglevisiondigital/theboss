import Link from "next/link";
import type { Market, Offer } from "@/lib/merchants/contracts";
import { discountsDealsPath, discountsPath } from "@/lib/discounts/discovery";

export function DiscountsHome({ offers, markets, marketId, organizationId, teamId, unavailable }: {
  offers: Offer[];
  markets: Market[];
  marketId?: string;
  organizationId?: string;
  teamId?: string;
  unavailable?: boolean;
}) {
  const [featured, ...additional] = offers;
  const browseParams = new URLSearchParams();
  if (marketId) browseParams.set("market_id", marketId);
  if (organizationId) browseParams.set("org", organizationId);
  if (teamId) browseParams.set("team", teamId);
  const browseHref = browseParams.size ? discountsDealsPath + "?" + browseParams : discountsDealsPath;

  function card(offer: Offer, featured = false) {
    const params = new URLSearchParams(browseParams);
    if (offer.merchant_id) params.set("merchant_id", offer.merchant_id);
    if (offer.location_id) params.set("location_id", offer.location_id);
    return (
      <Link key={`${offer.revision_id ?? offer.id}-${offer.location_id}`}
        className={featured ? "discounts-featured" : "discounts-deal"}
        href={discountsDealsPath + "?" + params}>
        {featured && <span className="discounts-featured-label">Featured deal</span>}
        <strong>{offer.merchant_name}</strong>
        {offer.location_name && <span>{offer.location_name}</span>}
        <b>{offer.terms.title}</b>
        {offer.usage_limit === null && <span className="discounts-unlimited">
          <span aria-hidden="true">∞</span> Unlimited use
        </span>}
      </Link>
    );
  }

  return (
    <>
      <h1 className="discounts-sr-only">Boss Bucks Discounts</h1>
      {featured && card(featured, true)}
      {additional.length > 0 && <section className="discounts-more" aria-labelledby="discounts-more-heading">
        <div className="discounts-more-heading">
          <h2 id="discounts-more-heading">More great deals</h2>
          <Link href={browseHref}>See all <span aria-hidden="true">›</span></Link>
        </div>
        <div className="discounts-deal-grid">{additional.map(offer => card(offer))}</div>
      </section>}
      {markets.length > 0 && <form className="discounts-market" action={discountsPath} method="get">
        {organizationId && <input type="hidden" name="org" value={organizationId} />}
        {teamId && <input type="hidden" name="team" value={teamId} />}
        <label>Market
          <select name="market_id" required defaultValue={marketId ?? ""}>
            <option value="">Choose a market</option>
            {markets.map(market => <option key={market.id} value={market.id}>
              {market.market} · {market.region}, {market.country}
            </option>)}
          </select>
        </label>
        <button type="submit" className="discounts-browse-link">Show offers</button>
      </form>}
      <section className="discounts-browse" aria-labelledby="discounts-browse-heading">
        <div>
          <h2 id="discounts-browse-heading">Save more every day</h2>
          {!featured && <p>{unavailable ? "Deals are temporarily unavailable." : marketId
            ? "No eligible offers to feature in this market."
            : markets.length ? "Choose a covered market to see participating offers." : "No current coverage is available in this selection."}</p>}
        </div>
        <Link className="discounts-browse-link" href={browseHref}>Browse deals <span aria-hidden="true">›</span></Link>
      </section>
    </>
  );
}
