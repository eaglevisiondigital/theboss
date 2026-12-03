import { type NextRequest, NextResponse } from "next/server";
import { deletionCommand, deletionRequestPath, type DeletionRpc } from "@/lib/account/deletion-request";
import { getLoginPath } from "@/lib/auth/redirects";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { isSameOriginPost, readLoginForm } from "@/lib/auth/request-security";
import { getVerifiedIdentity } from "@/lib/auth/verified-identity";
import { getServerEnvironment } from "@/lib/env/server";
import { preventAuthCaching } from "@/lib/supabase/response";
import { createRouteClient } from "@/lib/supabase/route-client";

export async function POST(request: NextRequest) {
  const configuredOrigin = getServerEnvironment().platformOrigin;
  if (!isSameOriginPost(request, configuredOrigin)) {
    return preventAuthCaching(NextResponse.json({ error: "Request not permitted." }, { status: 403 }));
  }
  const origin = getRequestOrigin(request, configuredOrigin);
  let finish = preventAuthCaching;
  const redirect = (path: string) => finish(NextResponse.redirect(new URL(path, origin), 303));
  try {
    const route = createRouteClient(request);
    finish = route.finish;
    if (!await getVerifiedIdentity(route.client)) return redirect(getLoginPath(deletionRequestPath, "expired"));
    const command = deletionCommand(await readLoginForm(request));
    if (!command) return redirect(deletionRequestPath + "?notice=invalid");
    const result = await (route.client as unknown as DeletionRpc).rpc("boss_account_deletion_request", command);
    if (result.error?.code === "PT401") return redirect(getLoginPath(deletionRequestPath, "expired"));
    if (result.error?.code === "PT422" || result.error?.code === "PT403") {
      return redirect(deletionRequestPath + "?notice=invalid");
    }
    if (result.error) return redirect(deletionRequestPath + "?notice=unavailable");
    return redirect(deletionRequestPath);
  } catch {
    return redirect(deletionRequestPath + "?notice=unavailable");
  }
}
