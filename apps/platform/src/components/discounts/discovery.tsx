"use client";

import Link from "next/link";
import Form from "next/form";
import { useState } from "react";
import { dealLocationLink, discountsNearMePath, discountsScopedHref, type DirectoryHit } from "@/lib/discounts/discovery";
import type { Market } from "@/lib/merchants/contracts";
import { useMerchantAction } from "@/components/merchants/shared";

export function DiscountMerchants({ hits, empty, organizationId, teamId, documentNavigation = false }: {
  hits: DirectoryHit[] | null;
  empty: string;
  organizationId?: string;
  teamId?: string;
  documentNavigation?: boolean;
}) {
  const { act, busy, status } = useMerchantAction();
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  if (hits === null) return <p role="status">Merchant discovery is currently unavailable.</p>;
  if (!hits.length) return <p role="status">{empty}</p>;

  return (
    <>
      <ul className="merchant-grid">
        {hits.map(hit => {
          const saved = favorites[hit.merchant_id] ?? hit.favorite;
          return (
            <li className="merchant-panel" key={hit.merchant_id}>
              <h3>{hit.merchant_name}</h3>
              <p>{hit.location_name} · {hit.address}, {hit.city}, {hit.region} {hit.postal_code}</p>
              {hit.distance_km !== null && <p>About {hit.distance_km.toFixed(1)} km away</p>}
              <div className="merchant-actions">
                {documentNavigation
                  ? <a className="button button-outline" href={dealLocationLink(hit, teamId, organizationId)}>View location deals</a>
                  : <Link className="button button-outline" href={dealLocationLink(hit, teamId, organizationId)}>View location deals</Link>}
                <button type="button" className="button button-outline" disabled={busy}
                  aria-pressed={saved}
                  onClick={async () => {
                    if (await act("favorite.set", { merchant_id: hit.merchant_id, favorite: !saved })) {
                      setFavorites(old => ({ ...old, [hit.merchant_id]: !saved }));
                    }
                  }}>
                  {saved ? "Remove favorite" : "Add favorite"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {status}
    </>
  );
}

export function NearbyDiscounts({ findNearby, findFromHome, organizationId, teamId, manual = false }: {
  manual?: boolean;
  organizationId?: string;
  teamId?: string;
  findNearby: (latitude: number, longitude: number) => Promise<DirectoryHit[] | null>;
  findFromHome?: () => Promise<DirectoryHit[] | null>;
}) {
  const [working, setWorking] = useState(false);
  const [status, setStatus] = useState("");
  const [hits, setHits] = useState<DirectoryHit[] | null>();
  function locate() {
    if (!navigator.geolocation) {
      setStatus("Location is unavailable in this browser. Search by city below.");
      return;
    }
    setWorking(true);
    setStatus("Finding nearby merchants…");
    setHits(undefined);
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const rows = await findNearby(Number(coords.latitude.toFixed(2)), Number(coords.longitude.toFixed(2)));
        setHits(rows);
        setStatus(rows?.length ? `Showing ${rows.length} nearby merchants.` : "");
      } catch {
        setStatus("Merchant discovery is currently unavailable.");
      } finally {
        setWorking(false);
      }
    }, () => {
      setStatus("Location was not available. Search by city below.");
      setWorking(false);
    }, { enableHighAccuracy: false, maximumAge: 60_000, timeout: 10_000 });
  }

  async function locateFromHome() {
    if (!findFromHome) return;
    setWorking(true);
    setStatus("Finding merchants near your home address…");
    setHits(undefined);
    try {
      const rows = await findFromHome();
      if (rows === null) {
        setStatus("Your home address search is unavailable. Check your address or search by city.");
        return;
      }
      setHits(rows);
      setStatus(rows.length ? `Showing ${rows.length} merchants near your home address.` : "");
    } catch {
      setStatus("Your home address search is unavailable. Search by city below.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <section aria-labelledby="nearby-heading">
      <h1 id="nearby-heading">Near Me</h1>
      {!manual && <>
      <p>Use your approximate location to find up to 30 nearby participating merchants.</p>
      <button type="button" className="button button-primary" onClick={locate} disabled={working}>Use my location</button>
      {findFromHome && <button type="button" className="button button-outline" onClick={locateFromHome} disabled={working}>Use my home address</button>}
      <p role="status">{status}</p>
      {hits !== undefined && <DiscountMerchants hits={hits} organizationId={organizationId} teamId={teamId} empty="No participating locations have been mapped yet." documentNavigation />}
      </>}
    </section>
  );
}

export function NearMeCitySearch({ markets, organizationId, teamId, marketId, city, hits, invalid, unavailable }: {
  markets: Market[];
  organizationId?: string;
  teamId?: string;
  marketId?: string;
  city?: string;
  hits?: DirectoryHit[] | null;
  invalid: boolean;
  unavailable: boolean;
}) {
  return (
    <section className="discount-panel" aria-labelledby="nearby-city-heading">
      <h2 id="nearby-city-heading">Search by city</h2>
      <p>Find participating merchants in a city without sharing your device location.</p>
      {markets.length ? (
        <Form key={JSON.stringify([marketId, city])} action={discountsNearMePath} className="discount-form">
          {organizationId && <input type="hidden" name="org" value={organizationId} />}
          {teamId && <input type="hidden" name="team" value={teamId} />}
          <label>Market<select name="market_id" defaultValue={marketId ?? ""} required>
            <option value="">Select a market</option>
            {markets.map(market => <option key={market.id} value={market.id}>{market.market} · {market.region}, {market.country}</option>)}
          </select></label>
          <label>City<input name="city" required maxLength={100} defaultValue={city} /></label>
          <button type="submit" className="button button-primary">Find merchants</button>
        </Form>
      ) : <p role="status">{unavailable ? "Markets are temporarily unavailable." : "No participating markets are covered in this selection."}</p>}
      {(invalid || city || hits !== undefined) &&
        <Link className="button button-outline" href={discountsScopedHref(discountsNearMePath, organizationId, teamId)}>
          Back to Near Me
        </Link>}
      {invalid && <p role="status">Select a market and enter a city to search.</p>}
      {hits !== undefined && <DiscountMerchants hits={hits} organizationId={organizationId} teamId={teamId} empty="No participating merchants in this city." />}
    </section>
  );
}
