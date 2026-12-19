import { archiveCandidates } from "@/lib/engage-video/preview";
import { type NextRequest, NextResponse } from "next/server";
import { uuidPattern } from "@/lib/admin/input";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { isSameOriginPost, readLoginForm } from "@/lib/auth/request-security";
import { getVerifiedIdentity } from "@/lib/auth/verified-identity";
import { parseYouTubeArchiveChange } from "@/lib/engage-video/youtube-archive";
import { readYouTubeSettings, type YoutubeClient } from "@/lib/engage-video/youtube-data";
import { getServerEnvironment } from "@/lib/env/server";
import { preventAuthCaching } from "@/lib/supabase/response";
import { createRouteClient } from "@/lib/supabase/route-client";

export async function POST(request: NextRequest, { params }: { params: Promise<{ organizationId: string }> }) {
  const { organizationId } = await params;
  if (!uuidPattern.test(organizationId)) return preventAuthCaching(new NextResponse(null, { status: 404 }));
  let origin: string;
  try {
    const platformOrigin = getServerEnvironment().platformOrigin;
    if (!isSameOriginPost(request, platformOrigin)) return preventAuthCaching(new NextResponse(null, { status: 403 }));
    origin = getRequestOrigin(request, platformOrigin);
  } catch {
    return preventAuthCaching(new NextResponse(null, { status: 503 }));
  }
  const route = createRouteClient(request);
  const result = (status: string) => {
    const url = new URL(`/app/organizations/${organizationId}/video`, origin);
    url.searchParams.set("status", status);
    return route.finish(NextResponse.redirect(url, 303));
  };
  try {
    if (!await getVerifiedIdentity(route.client)) return route.finish(new NextResponse(null, { status: 401 }));
    const form = await readLoginForm(request);
    const change = form && parseYouTubeArchiveChange(form);
    if (!change) return result("invalid");
    const client = route.client as unknown as YoutubeClient;
    const settings = await readYouTubeSettings(organizationId, client);
    if (!settings) return route.finish(new NextResponse(null, { status: 404 }));
    if (change.revision !== settings.revision) return result("stale");
    if (change.action === "archive") {
      if (!settings.channelId || settings.rights !== "confirmed" || !change.value) return result("invalid");
      const videoIds = await archiveCandidates(settings.channelId);
      if (!videoIds) return result("feed-unavailable");
      if (!videoIds.includes(change.value)) return result("invalid");
    }
    const { error } = await client.rpc("boss_engage_youtube_change", {
      p_organization_id: organizationId, p_revision: change.revision,
      p_action: change.action, p_value: change.value, p_game_id: change.gameId,
    });
    if (!error) return result("saved");
    if (["PT401", "PT403"].includes(error.code ?? "")) return route.finish(new NextResponse(null, { status: 404 }));
    if (error.code === "PT409") return result("stale");
    return result(error.code === "PT422" ? "invalid" : "unavailable");
  } catch {
    return result("unavailable");
  }
}
