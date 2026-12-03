"use server";

import { requireSession } from "@/lib/auth/session";
import { uuid } from "@/lib/communications/input";
import { coordinatePair, discountsPath } from "@/lib/discounts/discovery";
import { loadDiscountDirectory, saveDiscountLocation } from "@/lib/discounts/discovery-data";

export async function findNearbyMerchants(teamId: string | undefined, latitude: number, longitude: number) {
  await requireSession(discountsPath);
  const coordinates = coordinatePair(latitude, longitude);
  if (!coordinates || (teamId !== undefined && !uuid(teamId))) return null;
  return loadDiscountDirectory({
    browse_scope: "nearby",
    search_latitude: Number(coordinates.latitude.toFixed(2)),
    search_longitude: Number(coordinates.longitude.toFixed(2)),
  }, teamId);
}

export async function saveMerchantCoordinates(merchant: string, location: string, latitude: number, longitude: number) {
  await requireSession("/app/merchants");
  const coordinates = coordinatePair(latitude, longitude);
  if (!uuid(merchant) || !uuid(location) || !coordinates) return false;
  return saveDiscountLocation({ merchant, location, ...coordinates });
}
