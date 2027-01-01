import { NextResponse, type NextRequest } from "next/server";
import { getVerifiedIdentity } from "@/lib/auth/verified-identity";
import { isSameOriginPost } from "@/lib/auth/request-security";
import { isRecord, readBoundedJson, uuid } from "@/lib/communications/input";
import { sharePath } from "@/lib/fundraising/contracts";
import { pr100TestCheckoutEnabled, testSupporter } from "@/lib/portal-review";
import { createRouteClient } from "@/lib/supabase/route-client";
import { preventAuthCaching } from "@/lib/supabase/response";

export async function POST(request: NextRequest, { params }: { params: Promise<{ path: string }> }) {
  const reply = (data: unknown, status: number) => preventAuthCaching(NextResponse.json(data, { status }));
  const { path } = await params;
  if (!pr100TestCheckoutEnabled() || !sharePath(path)) return reply(null, 404);
  if (!isSameOriginPost(request, process.env.BOSS_PORTAL_REVIEW_ORIGIN)) return reply(null, 403);
  const { client, finish } = createRouteClient(request);
  const identity = await getVerifiedIdentity(client);
  if (identity?.subject !== testSupporter) return finish(reply(null, identity ? 403 : 401));
  const input = await readBoundedJson(request, 512);
  if (!isRecord(input) || Object.keys(input).length !== 2 || input.mode !== "test" || !uuid(input.tile))
    return finish(reply(null, 422));
  const { data, error } = await client.rpc("boss_pr100_test_checkout", {
    p_path: path, p_tile: input.tile, p_mode: "test",
  });
  const status = error ? ({ PT401: 401, PT403: 403, PT409: 409, PT422: 422 } as Record<string, number>)[error.code] ?? 503 : 200;
  return finish(reply(error ? null : data, status));
}
