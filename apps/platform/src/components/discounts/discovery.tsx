"use client";

import Link from "next/link";
import { useState } from "react";
import { dealLocationLink, type DirectoryHit } from "@/lib/discounts/discovery";
import { useMerchantAction } from "@/components/merchants/shared";

export function DiscountMerchants({ hits, empty, documentNavigation = false }: {
  hits: DirectoryHit[] | null;
  empty: string;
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
                  ? <a className="button button-outline" href={dealLocationLink(hit)}>View location deals</a>
                  : <Link className="button button-outline" href={dealLocationLink(hit)}>View location deals</Link>}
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

export function NearbyDiscounts({ findNearby }: {
  findNearby: (latitude: number, longitude: number) => Promise<DirectoryHit[] | null>;
}) {
  const [working, setWorking] = useState(false);
  const [status, setStatus] = useState("");
  const [hits, setHits] = useState<DirectoryHit[] | null>();
  function locate() {
    if (!navigator.geolocation) {
      setStatus("Location is unavailable in this browser. Browse Deals by market.");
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
      setStatus("Location was not available. Browse Deals by market.");
      setWorking(false);
    }, { enableHighAccuracy: false, maximumAge: 60_000, timeout: 10_000 });
  }

  return (
    <section aria-labelledby="nearby-heading">
      <h2 id="nearby-heading">Near Me</h2>
      <p>Use your approximate location to find up to 30 nearby participating merchants.</p>
      <button type="button" className="button button-primary" onClick={locate} disabled={working}>Use my location</button>
      <p role="status">{status}</p>
      {hits !== undefined && <DiscountMerchants hits={hits} empty="No participating locations have been mapped yet." documentNavigation />}
    </section>
  );
}
