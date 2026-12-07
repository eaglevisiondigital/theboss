import { type NextRequest, NextResponse } from "next/server";
import {
  completeGuardianEmail, guardianEmailCode, guardianEmailPath, type GuardianEmailRpc,
} from "@/lib/auth/guardian-email";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { getServerEnvironment } from "@/lib/env/server";
import { preventAuthCaching } from "@/lib/supabase/response";
import { createRouteClient } from "@/lib/supabase/route-client";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request, getServerEnvironment().platformOrigin);
  const unavailable = NextResponse.redirect(new URL("/login?guardian=verification-required", origin), 303);
  const code = guardianEmailCode(request.nextUrl.searchParams);
  if (!code) return preventAuthCaching(unavailable);

  try {
    const route = createRouteClient(request);
    const completed = await completeGuardianEmail(route.client.auth, route.client as unknown as GuardianEmailRpc, code);
    return completed
      ? route.finish(NextResponse.redirect(new URL(guardianEmailPath, origin), 303))
      : preventAuthCaching(unavailable);
  } catch {
    return preventAuthCaching(unavailable);
  }
}
