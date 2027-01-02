import type { NextRequest } from "next/server";
import { uuid } from "../communications/input";
import { stagingProject } from "../portal-review";
import { basePath } from "./contracts";

export function inDiscountTest() {
  return process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform" &&
    process.env.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF === stagingProject;
}

// Only a full page for one deal can rank locations. The feed still decides
// which locations the signed member is eligible to see.
export function isOfferLocationDocument({ method, nextUrl, headers }: NextRequest) {
  if (method !== "GET" || nextUrl.pathname !== basePath + "/offers" || !inDiscountTest() ||
    headers.get("sec-fetch-dest") !== "document" || headers.get("purpose") === "prefetch" ||
    headers.get("sec-purpose")?.includes("prefetch")) return false;

  const deals = nextUrl.searchParams.getAll("deal");
  const branches = nextUrl.searchParams.getAll("branch");
  return deals.length === 1 && uuid(deals[0]) &&
    (branches.length === 0 || (branches.length === 1 && uuid(branches[0])));
}
