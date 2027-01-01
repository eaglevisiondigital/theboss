"use client";

import { useSyncExternalStore } from "react";

// A preference belongs to this tab. Never save a member's position, a
// merchant, or a destination. The links work without browser storage too.
const preference = "boss-map-app";
type App = "apple" | "google";
function remember(app: App) {
  try {
    sessionStorage.setItem(preference, app);
    window.dispatchEvent(new Event(preference));
  } catch { /* Storage may be disabled. Keep both links available. */ }
}
function subscribe(update: () => void) {
  window.addEventListener(preference, update);
  return () => window.removeEventListener(preference, update);
}
function readPreference() {
  try {
    const app = sessionStorage.getItem(preference);
    return app === "apple" || app === "google" ? app : null;
  } catch { return null; }
}

type Props = { latitude: number; longitude: number; phone: string; className: string };

export function BranchActions({ latitude, longitude, phone, className }: Props) {
  const preferred = useSyncExternalStore(subscribe, readPreference, () => null);
  const destination = encodeURIComponent(latitude + "," + longitude);
  const maps = {
    apple: "https://maps.apple.com/?daddr=" + destination + "&dirflg=d",
    google: "https://www.google.com/maps/dir/?api=1&destination=" + destination + "&travelmode=driving",
  };
  const digits = phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  const formatted = digits.replace(/^(\d{3})(\d{3})(\d{4})$/, "($1) $2-$3");
  return <div className={className}>
    <div>
      {preferred && <a data-directions="" href={maps[preferred]} rel="noreferrer">Directions</a>}
      <details>
        <summary>{preferred ? "Change maps app" : "Directions"}</summary>
        <a data-map="apple" href={maps.apple} rel="noreferrer" onClick={() => remember("apple")}>Apple Maps</a>
        <a data-map="google" href={maps.google} rel="noreferrer" onClick={() => remember("google")}>Google Maps</a>
      </details>
    </div>
    {digits.length === 10 && <a href={"tel:+1" + digits}>Call {formatted}</a>}
  </div>;
}
