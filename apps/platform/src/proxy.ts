import { isPortalReview, reviewAccess, testGiftPage, testGiftRecord } from "@/lib/portal-review";
import { getPublicEnvironment } from "@/lib/env/public";
import { FUNDRAISING_CORRELATION_HEADER, FUNDRAISING_PARENT_HEADER, fundraisingDiagnosticRoute, validFundraisingCorrelation } from "@/lib/fundraising/diagnostics";
import { type NextRequest, NextResponse } from "next/server";
import { previewDenial, previewNoStore } from "@/lib/preview-gate";
import { updateSession } from "@/lib/supabase/proxy";
import { MERCHANT_CORRELATION_HEADER, merchantDiagnosticPath } from "@/lib/merchants/diagnostics";

import {PARTNER_CORRELATION_HEADER,PARTNER_PARENT_HEADER,partnerDiagnosticRoute,validPartnerCorrelation}from"@/lib/partners/diagnostics";

export async function proxy(request: NextRequest) {
  const denial = previewDenial(request.headers);
  if (denial) return denial;

  const pathname = request.nextUrl.pathname;
  if (isPortalReview()) {
    if (!reviewAccess(pathname, request.method)) return new NextResponse(null, { status: 404, headers: previewNoStore });
    if (sessionRouteOrApi(pathname)) {
      try {
        getPublicEnvironment();
      } catch {
        return new NextResponse("The staging connection is unavailable.", { status: 503, headers: previewNoStore });
      }
    }
    if (pathname === "/" || pathname === "/app") {
      return NextResponse.redirect(new URL("/app/account", process.env.BOSS_PORTAL_REVIEW_ORIGIN), { headers: previewNoStore });
    }
  }
  const sessionRoute = pathname === "/login" || pathname === "/app" || pathname.startsWith("/app/");
  if (!sessionRoute && process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === undefined) {
    return NextResponse.next();
  }

  // Overwrite caller input. This opaque diagnostic value grants no authority.
  if (merchantDiagnosticPath(request.nextUrl.pathname)) request.headers.set(MERCHANT_CORRELATION_HEADER, crypto.randomUUID());
  if(partnerDiagnosticRoute(request.nextUrl.pathname)){request.headers.set(PARTNER_CORRELATION_HEADER,crypto.randomUUID());if(!validPartnerCorrelation(request.headers.get(PARTNER_PARENT_HEADER)))request.headers.delete(PARTNER_PARENT_HEADER);}
  if(fundraisingDiagnosticRoute(request.nextUrl.pathname)){request.headers.set(FUNDRAISING_CORRELATION_HEADER,crypto.randomUUID());if(!validFundraisingCorrelation(request.headers.get(FUNDRAISING_PARENT_HEADER)))request.headers.delete(FUNDRAISING_PARENT_HEADER);}
  const response = sessionRoute ? await updateSession(request) : NextResponse.next();
  if (process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE !== undefined) {
    for (const [header, value] of Object.entries(previewNoStore)) {
      if (header === "Vary") {
        response.headers.append(header, value);
      } else {
        response.headers.set(header, value);
      }
    }
  }
  return response;
}

function sessionRouteOrApi(path: string) {
  return path === "/" || path === "/login" || path === "/app" || path.startsWith("/app/")
    || path === testGiftPage || path === testGiftRecord
    || path.startsWith("/auth/") || path.startsWith("/api/");
}

export const config = {
  matcher: ["/:path*"],
};
