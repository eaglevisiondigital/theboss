"use client";

import { useState } from "react";

export type CoordinatesAction = (merchant: string, location: string, latitude: number, longitude: number) => Promise<boolean>;

export function LocationCoordinates({ merchant, location, coordinatesAction }: {
  merchant: string;
  location: string;
  coordinatesAction: CoordinatesAction;
}) {
  const [status, setStatus] = useState("");
  return (
    <details>
      <summary>Set Near Me map location</summary>
      <form className="merchant-form" action={async form => {
        const latitude = String(form.get("latitude") ?? "").trim();
        const longitude = String(form.get("longitude") ?? "").trim();
        if (!latitude || !longitude) {
          setStatus("Enter both coordinates.");
          return;
        }
        setStatus("Saving location…");
        try {
          const saved = await coordinatesAction(merchant, location,
            Number(latitude), Number(longitude));
          setStatus(saved ? "Near Me map location saved." : "The map location could not be saved.");
        } catch {
          setStatus("The map location could not be saved.");
        }
      }}>
        <label>Latitude<input name="latitude" type="number" min={-90} max={90} step="any" required /></label>
        <label>Longitude<input name="longitude" type="number" min={-180} max={180} step="any" required /></label>
        <button type="submit" className="button button-outline">Save map location</button>
      </form>
      <p role="status">{status}</p>
    </details>
  );
}
