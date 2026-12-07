import { type NextRequest, NextResponse } from "next/server";
import { getLoginPath } from "@/lib/auth/redirects";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { isSameOriginPost, readLoginForm } from "@/lib/auth/request-security";
import { getVerifiedIdentity } from "@/lib/auth/verified-identity";
import { familyViewersPath, followTeamsPath, parseFamilyAccessMutation, type FamilyAccessRpc } from "@/lib/engage-family/contracts";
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
  let path = familyViewersPath;
  const redirect = (destination: string) => finish(NextResponse.redirect(new URL(destination, origin), 303));
  try {
    const mutation = parseFamilyAccessMutation(await readLoginForm(request));
    if (mutation?.kind === "teams") path = followTeamsPath;
    const route = createRouteClient(request);
    finish = route.finish;
    if (!await getVerifiedIdentity(route.client)) return redirect(getLoginPath(path, "expired"));
    if (!mutation) return redirect(path + "?notice=invalid");
    const client = route.client as unknown as FamilyAccessRpc;
    const result = mutation.kind === "viewers" ? await client.rpc("boss_engage_family_viewers", mutation.command) :
      await client.rpc("boss_engage_team_follow", mutation.command);
    if (result.error?.code === "PT401") return redirect(getLoginPath(path, "expired"));
    if (result.error?.code === "PT403") return redirect(path + "?notice=denied");
    if (result.error?.code === "PT422") return redirect(path + "?notice=invalid");
    if (result.error) return redirect(path + "?notice=unavailable");
    return redirect(path);
  } catch {
    return redirect(path + "?notice=unavailable");
  }
}
