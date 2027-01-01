import { coordinatePair } from "../discounts/discovery";
import places from "./places.fixture.json";
import type { Db } from "./database";
import type { Location, Point } from "./types";

// TEST geocodes are independent reference data. Never derive coordinates from
// a campaign's city or send a member's ZIP or address to a third party.
export async function seedLocations(db: Db) {
  for (const location of places.locations) await addLocation(db, location);
}

function addressKey(zip: string, address: string | null) {
  if (typeof zip !== "string" || !/^\d{5}$/.test(zip)) throw Error("Enter a five-digit ZIP code.");
  if (address === null) return "";
  if (typeof address !== "string" || !address.trim() || address.length > 240 ||
      /[\p{Cc}\p{Cf}\u2014]/u.test(address)) throw Error("Check the street address.");
  return address.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

export async function addLocation(db: Db, location: Location) {
  const { zip, address, latitude, longitude } = location;
  const key = addressKey(zip, address);
  if (!coordinatePair(latitude, longitude)) throw Error("Enter valid latitude and longitude.");
  if (key) await resolveHome(db, zip, null);
  const insert = await db.query(`INSERT INTO boss_private.trial_locations (zip, address_key, address, latitude, longitude)
    VALUES ($1, $2, $3, $4, $5) ON CONFLICT (zip, address_key) DO NOTHING RETURNING zip`,
    [zip, key, address?.trim() ?? null, latitude, longitude]);
  if (!insert.rows.length) {
    const point = await resolveHome(db, zip, address);
    if (point.latitude !== latitude || point.longitude !== longitude) {
      throw Error("This location already has coordinates.");
    }
  }
}

function requirePoint(point: Point | undefined, key: string) {
  // A supplied address must match the requested ZIP. A miss must never silently
  // change a precise alert preference into a centroid match.
  if (!point) throw Error(key ? "Use a known TEST address for this ZIP or leave it blank." : "Add this ZIP to TEST locations first.");
  return { latitude: point.latitude, longitude: point.longitude };
}

export async function resolveHome(db: Db, zip: string, address: string | null): Promise<Point> {
  const key = addressKey(zip, address);
  const { rows: [point] } = await db.query<Point>(`SELECT latitude, longitude FROM boss_private.trial_locations
    WHERE zip = $1 AND address_key = $2`, [zip, key]);
  return requirePoint(point, key);
}

// Look up all opted-in homes together, using the same exact keys as signup.
// A ZIP always has five characters, so its concatenation with a key is unique.
export async function homePoints(db: Db, homes: Pick<Location, "zip" | "address">[]): Promise<Point[]> {
  const zips = [...new Set(homes.map(home => home.zip))];
  const { rows } = await db.query<Point & { zip: string; address_key: string }>(
    `SELECT zip, address_key, latitude, longitude FROM boss_private.trial_locations WHERE zip = ANY($1::text[])`,
    [zips]);
  const byAddress = new Map(rows.map(row => [row.zip + row.address_key, row]));
  return homes.map(({ zip, address }) => {
    const key = addressKey(zip, address);
    return requirePoint(byAddress.get(zip + key), key);
  });
}

export async function locations(db: Db): Promise<Location[]> {
  return (await db.query<Location>(`SELECT zip, address, latitude, longitude
    FROM boss_private.trial_locations ORDER BY zip, address_key`)).rows;
}
