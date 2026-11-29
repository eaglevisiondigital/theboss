import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { loadMerchants } from "@/lib/merchants/data";
import { merchantQuery } from "@/lib/merchants/input";
import { MerchantDirectory } from "@/components/merchants/discovery";
import { DiscountMerchants } from "@/components/discounts/discovery";
import { DiscountsFrame } from "@/components/discounts/frame";
import { browseRange, browseRanges, discountsDealsPath } from "@/lib/discounts/discovery";
import { loadDiscountDirectory } from "@/lib/discounts/discovery-data";
import { hasControlCharacters, uuid } from "@/lib/communications/input";

export const metadata: Metadata = { title: "Boss Bucks member deals", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function DealsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(discountsDealsPath);
  const input = await searchParams;
  const range = browseRange(input.range);
  const query = merchantQuery(input, "consumer");
  if (!query || (input.range !== undefined && !range)) return <p role="status">Review the discovery filters.</p>;
  const marketId = uuid(input.market_id) ? input.market_id : undefined;
  const city = typeof input.city === "string" ? input.city.trim() : "";
  const validCity = city.length > 0 && city.length <= 100 && !/[<>]/.test(city) && !hasControlCharacters(city);
  const [data, hits] = await Promise.all([
    loadMerchants(range ? { mode: "consumer", ...(marketId ? { market_id: marketId } : {}) } : query),
    range && marketId && (range !== "local" || validCity) ? loadDiscountDirectory({
      browse_scope: range, anchor_market: marketId, ...(range === "local" ? { home_city: city } : {}),
    }) : Promise.resolve(undefined),
  ]);

  return (
    <DiscountsFrame active="deals" organizationId={uuid(input.org) ? input.org : undefined}>
      <h1>Deals</h1>
      <section className="discount-panel" aria-labelledby="deals-coverage">
        <h2 id="deals-coverage">Browse by area</h2>
        <p>Local searches one city. Metro searches the whole selected market. Statewide and Nationwide use the market&apos;s state and country. Your membership determines which offers you can redeem.</p>
        <form method="get" action={discountsDealsPath} className="discount-form">
          <label>Range<select name="range" defaultValue={range ?? "metro"}>
            {browseRanges.map(([key,label]) => <option key={key} value={key}>{label}</option>)}
          </select></label>
          <label>Market<select name="market_id" defaultValue={marketId ?? ""} required>
            <option value="">Select a market</option>
            {data.markets?.map(m => <option key={m.id} value={m.id}>{m.market} · {m.region}, {m.country}</option>)}
          </select></label>
          <label>City for Local search<input name="city" maxLength={100} defaultValue={city} /></label>
          <button type="submit" className="button button-primary">Find merchants</button>
        </form>
        {range === "local" && !validCity && <p role="status">Enter a city to search locally.</p>}
        {hits !== undefined && <DiscountMerchants hits={hits} empty="No participating merchants in this area." />}
      </section>
      {!range && <div id="merchant-directory"><MerchantDirectory query={query} data={data} member marketId={marketId} /></div>}
      <p><Link href="/merchant-directory">Public merchant directory</Link> · <Link href="/app/boss-bucks">Your separate Wallet</Link></p>
    </DiscountsFrame>
  );
}
