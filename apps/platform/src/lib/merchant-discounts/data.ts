import "server-only";
import { notFound } from "next/navigation";
import { requireSession } from "../auth/session";
import { createClient } from "../supabase/server";
import type { Json } from "../supabase/database.types";
import { basePath } from "./contracts";
import { submissions, validFeed, validOffice } from "./responses";

export function inDiscountTest() {
  return process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform" &&
    process.env.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF === "cfgezlchrknnmpluipjj";
}

export async function discountRequest(command: Record<string, Json>) {
  if (!inDiscountTest()) notFound();
  await requireSession(basePath);
  try {
    const client = await createClient();
    const { data, error } = await client.rpc("boss_merchant_discounts", { command });
    return { data, error: error?.code };
  } catch {
    return { data: null, error: "unknown" };
  }
}

export async function loadOffice(id?: string) {
  const result = await discountRequest({ action: "office", ...(id && { merchant_id: id }) });
  return !result.error && validOffice(result.data) ? result.data : null;
}

export async function loadOffers(filters: { market?: string; offset: number }) {
  const result = await discountRequest({ action: "feed", ...filters });
  return !result.error && validFeed(result.data) ? result.data : null;
}

export async function loadSubmissions() {
  if (!inDiscountTest()) notFound();
  await requireSession(basePath);
  try {
    const client = await createClient();
    const { data, error } = await client.rpc("boss_my_discount_submissions");
    return error ? null : submissions(data);
  } catch {
    return null;
  }
}

export async function consentRequest(command: Record<string, Json>) {
  if (!inDiscountTest()) notFound();
  await requireSession(basePath);
  try {
    const client = await createClient();
    const { data, error } = await client.rpc("boss_discount_consent", { command });
    return { data, error: error?.code };
  } catch {
    return { data: null, error: "unknown" };
  }
}
