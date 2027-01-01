"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { distance } from "@/lib/discounts/distance";
import { coordinatePair } from "@/lib/discounts/discovery";
import type { OfferPlace } from "@/lib/merchant-discounts/locations";

type Point = { latitude: number; longitude: number };

export function OfferLocations({ places, path }: { places: OfferPlace[]; path: string }) {
  const [origin, setOrigin] = useState<Point | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Use your location to show the nearest branch first. Your position stays on this device.");

  function locate() {
    function unavailable() {
      setBusy(false);
      setOrigin(null);
      setStatus("Distance unavailable. Choose a branch by address.");
    }
    if (!navigator.geolocation) return unavailable();
    setBusy(true);
    setStatus("Finding nearby branches…");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const point = coordinatePair(coords.latitude, coords.longitude);
      if (!point) return unavailable();
      setOrigin(point);
      setStatus("Nearest first by straight-line distance.");
      setBusy(false);
    }, unavailable, { timeout: 10000 });
  }

  useEffect(() => {
    // Never prompt on load. Automatic ordering requires existing consent.
    let active = true;
    navigator.permissions?.query({ name: "geolocation" }).then(permission => {
      if (active && permission.state === "granted") locate();
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const ranked = places.map(place => ({ place, miles: origin && distance(origin, place) }));
  if (origin) ranked.sort((a, b) => a.miles! - b.miles!);
  return <section>
    <button className="button button-primary" type="button" disabled={busy} onClick={locate}>
      {origin ? "Update distance" : "Use my location"}
    </button>
    <p role="status">{status}</p>
    <ol>{ranked.map(({ place, miles }) => <li key={place.location_id}>
      <Link prefetch={false} href={path + "&branch=" + place.location_id}>
        {place.location_name}{miles !== null && " · " + miles.toFixed(1) + " mi"}
      </Link>
      <p>{place.address}, {place.city}, {place.state} {place.postal_code}</p>
    </li>)}</ol>
  </section>;
}
