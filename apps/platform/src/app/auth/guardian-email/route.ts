import { signInOptions } from "@/lib/auth/preview";
import { type NextRequest, NextResponse } from "next/server";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { isSameOriginPost, readLoginForm } from "@/lib/auth/request-security";
import { parseGuardianEmailRequest, startGuardianEmail } from "@/lib/auth/guardian-email";
import { getServerEnvironment } from "@/lib/env/server";
import { preventAuthCaching } from "@/lib/supabase/response";
import { createRouteClient } from "@/lib/supabase/route-client";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!signInOptions(process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE).guardianEmail) {
    return preventAuthCaching(new NextResponse(null, { status: 403 }));
  }
  const origin = getRequestOrigin(request, getServerEnvironment().platformOrigin);
  if (!isSameOriginPost(request, origin)) {
    return preventAuthCaching(NextResponse.json({ error: "Request not permitted." }, { status: 403 }));
  }
  const input = parseGuardianEmailRequest(await readLoginForm(request));
  if (!input) return preventAuthCaching(NextResponse.redirect(new URL("/login?guardian=invalid", origin), 303));

  // Keep the result independent of account existence and Auth provider errors.
  const response = NextResponse.redirect(new URL("/login?guardian=check-email", origin), 303);
  try {
    const route = createRouteClient(request);
    await startGuardianEmail(route.client.auth, input, origin);
    return route.finish(response);
  } catch {
    return preventAuthCaching(response);
  }
}
