import { type NextRequest, NextResponse } from "next/server";
import { getVerifiedIdentity } from "@/lib/auth/verified-identity";
import { isRecord } from "@/lib/communications/input";
import { createRouteClient } from "@/lib/supabase/route-client";
import { preventAuthCaching } from "@/lib/supabase/response";
import { access, attach, enabled, familyPlayback, restore, type StatsRpc } from "@/lib/stats/connected";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ org: string; game: string; action: string }> };

async function handle(request: NextRequest, context: Context) {
  let finish = preventAuthCaching;
  const fail = (status: number, code: string) => finish(NextResponse.json({ code }, { status }));
  try {
    if (!enabled()) return fail(404, "NOT_FOUND");
    const { org, game, action } = await context.params;
    const write = request.method === "POST";
    if (write && request.headers.get("origin") !== process.env.BOSS_PLATFORM_ORIGIN) {
      return fail(403, "FORBIDDEN");
    }
    const route = createRouteClient(request);
    finish = route.finish;
    const identity = await getVerifiedIdentity(route.client);
    if (!identity) return fail(401, "AUTHENTICATION_REQUIRED");
    const rpc = route.client as unknown as StatsRpc;
    const grant = await access(rpc, identity.subject, game);
    if (!grant || org !== grant.org) return fail(403, "FORBIDDEN");
    if (write) {
      if (action === "attach") {
        if (grant.role !== "scorer") return fail(403, "FORBIDDEN");
        if (request.headers.get("content-type") !== "video/mp4") return fail(415, "INVALID_UPLOAD");
        if (Number(request.headers.get("content-length")) > 32768) return fail(413, "INVALID_UPLOAD");
        const bytes = new Uint8Array(await request.arrayBuffer());
        if (bytes.length > 32768) return fail(413, "INVALID_UPLOAD");
        return finish(NextResponse.json(await attach(rpc, grant, bytes)));
      }
      if (action !== "commands") return fail(404, "NOT_FOUND");
      if (grant.role !== "reviewer") return fail(403, "FORBIDDEN");
      if (request.headers.get("content-type") !== "application/json") return fail(415, "INVALID_CONTRACT");
      const text = await request.text();
      if (text.length > 4096) return fail(413, "INVALID_CONTRACT");
      const result = await restore(grant).command(rpc, JSON.parse(text));
      return finish(NextResponse.json({ result }));
    }
    if (["watch", "official", "export"].includes(action) && grant.role !== "reader") return fail(403, "FORBIDDEN");
    if (action === "media" && grant.role === "reader") return fail(403, "FORBIDDEN");
    const film = (bytes: Uint8Array<ArrayBuffer>) => finish(new NextResponse(bytes, {
      headers: { "Content-Type": "video/mp4", "Content-Length": String(bytes.length) },
    }));
    if (action === "watch") return film(familyPlayback(grant));
    if (!grant.commands.length) return fail(409, "NOT_READY");
    const review = restore(grant);
    if (action === "media" && review.media) return film(review.media);
    if (action === "state") {
      return finish(NextResponse.json(review.state()));
    }
    if (action === "official") return finish(NextResponse.json(review.official()));
    if (action === "export") {
      const { body, headers } = review.download(request.nextUrl.searchParams);
      return finish(new NextResponse(body, { headers }));
    }
    return fail(404, "NOT_FOUND");
  } catch (error) {
    const code = isRecord(error) ? error.code : null;
    if (code === "FORBIDDEN") return fail(403, code);
    if (typeof code === "string" && ["STALE_RUN", "STALE_EVENT", "STALE_GAME", "NOT_CERTIFIED",
      "COMMAND_ID_CONFLICT", "ALREADY_CERTIFIED"].includes(code)) return fail(409, code);
    if (typeof code === "string" && ["INVALID_CONTRACT", "REVIEW_REQUIRED", "COVERAGE_REVIEW_REQUIRED",
      "ATTRIBUTION_REVIEW_REQUIRED", "STATS_MEDIA_DIGEST_MISMATCH", "SCORE_MISMATCH"].includes(code)) return fail(400, code);
    if (error instanceof SyntaxError) return fail(400, "INVALID_CONTRACT");
    return fail(503, "REVIEW_UNAVAILABLE");
  }
}

export const GET = handle;
export const POST = handle;
