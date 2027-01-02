import type { NextRequest, NextResponse } from "next/server";
import type { AuthenticatedIdentity } from "../auth/verified-identity";
import { discountsNearMePath } from "../discounts/discovery";
import { isOfferLocationDocument } from "../merchant-discounts/access";
import { applySecurityHeaders, NEAR_ME_PERMISSIONS } from "../security-headers";

export function preventAuthCaching(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Netlify-CDN-Cache-Control", "no-store");
  response.headers.set("CDN-Cache-Control", "no-store");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return applySecurityHeaders(response);
}

export function copySessionResponse(source: NextResponse, destination: NextResponse): NextResponse {
  source.cookies.getAll().forEach((cookie) => destination.cookies.set(cookie));
  for (const name of ["cache-control", "expires", "pragma"]) {
    const value = source.headers.get(name);
    if (value) destination.headers.set(name, value);
  }
  return preventAuthCaching(destination);
}

export function sessionResponse(request: NextRequest, response: NextResponse, identity: AuthenticatedIdentity | null) {
  const result = preventAuthCaching(response);
  if (identity && (request.nextUrl.pathname === discountsNearMePath || isOfferLocationDocument(request))) {
    result.headers.set("Permissions-Policy", NEAR_ME_PERMISSIONS);
  }
  return result;
}
