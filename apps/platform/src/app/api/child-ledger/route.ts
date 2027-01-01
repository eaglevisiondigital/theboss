import { NextResponse, type NextRequest } from "next/server";
import { isSameOriginPost } from "@/lib/auth/request-security";
import { getVerifiedIdentity } from "@/lib/auth/verified-identity";
import { isRecord, readBoundedJson, uuid } from "@/lib/communications/input";
import { integratedReview, reviewCommandAllowed } from "@/lib/portal-review";
import { createRouteClient } from "@/lib/supabase/route-client";
import { preventAuthCaching } from "@/lib/supabase/response";
import type { Json } from "@/lib/supabase/database.types";

export const dynamic = "force-dynamic";

async function ledger(request: NextRequest) {
  const reply = (data: unknown, status: number) => preventAuthCaching(NextResponse.json(data, { status }));
  if (!integratedReview()) return reply(null, 404);
  const apply = request.method === "POST";
  if (apply && (!reviewCommandAllowed("/api/child-ledger", "apply") ||
      !isSameOriginPost(request, process.env.BOSS_PORTAL_REVIEW_ORIGIN))) return reply(null, 403);
  const { client, finish } = createRouteClient(request);
  if (!await getVerifiedIdentity(client)) return finish(reply(null, 401));
  const input = apply ? await readBoundedJson(request, 1024) : Object.fromEntries(request.nextUrl.searchParams);
  if (!isRecord(input)) return finish(reply(null, 422));
  let command: Json;
  if (!apply && !Object.keys(input).length) command = { action: "list" };
  else {
    if (!uuid(input.account) || !uuid(input.child) || Object.keys(input).length !== (apply ? 3 : 2) ||
        (apply && !uuid(input.fee))) return finish(reply(null, 422));
    command = { action: apply ? "apply" : "read", account: input.account, child: input.child,
      ...(apply ? { fee: String(input.fee) } : {}) };
  }
  const { data, error } = await client.rpc("boss_child_ledger", { command });
  const status = error ? ({ PT403: 403, PT409: 409, PT422: 422 } as Record<string,number>)[error.code] ?? 503 : 200;
  return finish(reply(error ? { error: status === 409 ? "Insufficient child funds" : "Child ledger unavailable" } : data, status));
}
export { ledger as GET, ledger as POST };
