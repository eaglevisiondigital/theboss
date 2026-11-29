import { type NextRequest, NextResponse } from "next/server";
import { uuidPattern } from "@/lib/admin/input";
import { isSameOriginPost, readLoginForm } from "@/lib/auth/request-security";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { getVerifiedIdentity } from "@/lib/auth/verified-identity";
import type { WatchClient } from "@/lib/engage-video/data";
import { parseWatchSource } from "@/lib/engage-video/source";
import { getServerEnvironment } from "@/lib/env/server";
import { preventAuthCaching } from "@/lib/supabase/response";
import { createRouteClient } from "@/lib/supabase/route-client";

export async function POST(request: NextRequest, { params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  if (!uuidPattern.test(teamId)) return preventAuthCaching(new NextResponse(null, { status: 404 }));
  let finish = preventAuthCaching;
  let origin: string;
  try {
    const configuredOrigin = getServerEnvironment().platformOrigin;
    if (!isSameOriginPost(request, configuredOrigin)) return finish(new NextResponse(null, { status: 403 }));
    origin = getRequestOrigin(request, configuredOrigin);
  } catch {
    return finish(new NextResponse(null, { status: 503 }));
  }

  function result(status: "saved" | "invalid" | "stale" | "unavailable") {
    const url = new URL("/app/teams/" + teamId + "/watch", origin);
    url.searchParams.set("status", status);
    return finish(NextResponse.redirect(url, 303));
  }

  try {
    const form = await readLoginForm(request);
    if (!form || form.getAll("source").length !== 1 || form.getAll("revision").length !== 1 ||
      [...form.keys()].some(key => key !== "source" && key !== "revision")) return result("invalid");
    const sourceInput = form.get("source")?.trim() ?? "";
    const revision = form.get("revision") ?? "";
    const source = sourceInput ? parseWatchSource(sourceInput) : null;
    if (!/^(?:0|[1-9][0-9]{0,9})$/.test(revision) || Number(revision) > 2_147_483_647 ||
      (sourceInput && !source)) return result("invalid");
    const route = createRouteClient(request);
    finish = route.finish;
    if (!await getVerifiedIdentity(route.client)) return finish(new NextResponse(null, { status: 401 }));
    const client = route.client as unknown as WatchClient;
    const { error } = await client.rpc("boss_engage_team_video_set", {
      p_team_id: teamId,
      p_expected_revision: Number(revision),
      p_source_url: source?.sourceUrl ?? null,
    });
    if (!error) return result("saved");
    if (error.code === "PT403" || error.code === "PT401") return finish(new NextResponse(null, { status: 404 }));
    if (error.code === "PT409") return result("stale");
    if (error.code === "PT422") return result("invalid");
    return result("unavailable");
  } catch {
    return result("unavailable");
  }
}
