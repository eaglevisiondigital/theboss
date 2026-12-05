"use server";

import { requireSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { uuid } from "@/lib/communications/input";
import { coordinatePair, discountsNearMePath, discountsPath, discountsScopedHref } from "@/lib/discounts/discovery";
import { loadDiscountDirectory, saveDiscountLocation } from "@/lib/discounts/discovery-data";
import { parseDiscountsHomeAddress } from "@/lib/discounts/home-address";
import { discountsGeocoderAvailable, discountsHomeAddress, geocodeDiscountsHomeAddress } from "@/lib/discounts/home-address-data";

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

export async function findMerchantsNearHome(teamId: string | undefined) {
  await requireSession(discountsNearMePath);
  if ((teamId !== undefined && !uuid(teamId)) || !discountsGeocoderAvailable()) return null;
  const profile = await discountsHomeAddress();
  if (!profile?.canSave || !profile.address) return null;
  const coordinates = await geocodeDiscountsHomeAddress(profile.address);
  if (!coordinates) return null;
  return loadDiscountDirectory({
    browse_scope: "nearby",
    search_latitude: Number(coordinates.latitude.toFixed(2)),
    search_longitude: Number(coordinates.longitude.toFixed(2)),
  }, teamId);
}

export async function updateDiscountHomeAddress(organizationId: string | undefined, teamId: string | undefined, form: FormData) {
  await requireSession(discountsNearMePath);
  const path = (notice: string) => discountsScopedHref(
    `${discountsNearMePath}?address=${notice}#home-address`,
    uuid(organizationId) ? organizationId : undefined, uuid(teamId) ? teamId : undefined,
  );
  const operation = form.get("operation");
  if (operation === "remove") {
    const result = await discountsHomeAddress("remove");
    redirect(path(result ? "removed" : "unavailable"));
  }
  if (operation !== "save" || !discountsGeocoderAvailable()) redirect(path("unavailable"));
  const address = parseDiscountsHomeAddress({
    street: form.get("street"), city: form.get("city"), state: form.get("state"), zip: form.get("zip"),
  });
  if (!address) redirect(path("invalid"));
  const result = await discountsHomeAddress("save", address);
  redirect(path(result?.address ? "saved" : "unavailable"));
}

export async function saveMerchantCoordinates(merchant: string, location: string, latitude: number, longitude: number) {
  await requireSession("/app/merchants");
  const coordinates = coordinatePair(latitude, longitude);
  if (!uuid(merchant) || !uuid(location) || !coordinates) return false;
  return saveDiscountLocation({ merchant, location, ...coordinates });
}
