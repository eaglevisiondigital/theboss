import { type NextRequest, NextResponse } from "next/server";
import {
  guardianEmailPath, guardianEmailVerified, parseGuardianConsentRequest, type GuardianEmailRpc,
} from "@/lib/auth/guardian-email";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { isSameOriginPost, readLoginForm } from "@/lib/auth/request-security";
import { getServerEnvironment } from "@/lib/env/server";
import { preventAuthCaching } from "@/lib/supabase/response";
import { createRouteClient } from "@/lib/supabase/route-client";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const origin = getRequestOrigin(request, getServerEnvironment().platformOrigin);
  if (!isSameOriginPost(request, origin)) {
    return preventAuthCaching(NextResponse.json({ error: "Request not permitted." }, { status: 403 }));
  }
  const invalid = NextResponse.redirect(new URL(`${guardianEmailPath}?result=invalid`, origin), 303);
  const input = parseGuardianConsentRequest(await readLoginForm(request));
  if (!input) return preventAuthCaching(invalid);

  try {
    const route = createRouteClient(request);
    const rpc = route.client as unknown as GuardianEmailRpc;
    const { data, error } = await rpc.rpc("boss_guardian_email", {
      p_action: "save",
      p_choices: input.choices,
      p_request_id: input.requestId,
    });
    return route.finish(error || !guardianEmailVerified(data) ? invalid :
      NextResponse.redirect(new URL(`${guardianEmailPath}?result=saved`, origin), 303));
  } catch {
    return preventAuthCaching(invalid);
  }
}
