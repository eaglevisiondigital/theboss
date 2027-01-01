import { NextResponse, type NextRequest } from "next/server";
import { isSameOriginPost } from "@/lib/auth/request-security";
import { getVerifiedIdentity } from "@/lib/auth/verified-identity";
import { readBoundedJson, uuid } from "@/lib/communications/input";
import { record } from "@/lib/fundraising/contracts";
import { integratedReview, reviewCommandAllowed } from "@/lib/portal-review";
import { createRouteClient } from "@/lib/supabase/route-client";
import { preventAuthCaching } from "@/lib/supabase/response";

export const dynamic = "force-dynamic";

async function sponsors(request: NextRequest) {
  const reply = (data: unknown, status: number) => preventAuthCaching(NextResponse.json(data, {status}));
  if (!integratedReview()) return reply(null,404);
  const post = request.method === "POST";
  if (post && !isSameOriginPost(request, process.env.BOSS_PORTAL_REVIEW_ORIGIN)) return reply(null,403);
  const { client, finish } = createRouteClient(request);
  if (!await getVerifiedIdentity(client)) return finish(reply(null,401));
  const command = post ? await readBoundedJson(request, 2048) : {action:"list",org:request.nextUrl.searchParams.get("org")};
  if (!record(command) || !uuid(command.org) || typeof command.action !== "string" ||
      (post && (!reviewCommandAllowed("/api/sponsors",command.action) || !uuid(command.campaign)))) return finish(reply(null,422));
  const { data,error } = await client.rpc("boss_review_sponsor",{command});
  const status = error ? ({PT403:403,PT409:409,PT422:422} as Record<string,number>)[error.code] ?? 503 : 200;
  return finish(reply(error ? null : data,status));
}
export { sponsors as GET, sponsors as POST };
