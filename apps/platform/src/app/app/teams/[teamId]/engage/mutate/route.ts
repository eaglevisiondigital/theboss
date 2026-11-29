import { randomBytes } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { isSameOriginPost } from "@/lib/auth/request-security";
import { isRecord, readBoundedJson, uuid } from "@/lib/communications/input";
import { verifiedCommunicationCaller } from "@/lib/communications/mutation";
import { allowedPushEndpoint, type EngageRpc } from "@/lib/engage-parity/contracts";
import { engagePushConfig } from "@/lib/engage-parity/push";
import { getServerEnvironment } from "@/lib/env/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { preventAuthCaching } from "@/lib/supabase/response";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, { params }: { params: Promise<{ teamId: string }> }) {
  let finish = preventAuthCaching;
  const respond = (status: number, message: string) => finish(NextResponse.json({ ok: false, error: message }, { status }));
  try {
    const { teamId } = await params;
    const origin = getServerEnvironment().platformOrigin;
    if (!uuid(teamId) || !isSameOriginPost(request, origin)) return respond(403, "Request not permitted.");
    const route = createRouteClient(request);
    finish = route.finish;
    if (!await verifiedCommunicationCaller(route.client)) return respond(401, "Please sign in again.");
    const command = await readBoundedJson(request, 8192);
    if (!isRecord(command) || typeof command.operation !== "string") return respond(422, "Review the team settings.");
    if (command.operation === "push.subscribe" && !engagePushConfig()) {
      return respond(503, "Push delivery is unavailable on this preview.");
    }
    if ((command.operation === "push.subscribe" || command.operation === "push.unsubscribe") &&
      (typeof command.endpoint !== "string" || !allowedPushEndpoint(command.endpoint))) {
      return respond(422, "This browser push service is unsupported.");
    }
    const token = command.operation === "calendar.subscribe" ? randomBytes(32).toString("hex") : null;
    const payload = JSON.parse(JSON.stringify(token ? { ...command, token } : command));
    const result = await (route.client as unknown as EngageRpc).rpc("boss_engage_team_mutate", {
      p_team: teamId, p_command: payload,
    });
    if (result.error?.code === "PT403") return respond(403, "This action requires team access.");
    if (result.error?.code === "PT409") return respond(409, "The poll closed or the available seats changed. Refresh the team space.");
    if (result.error?.code === "PT422") return respond(422, "Review the values and try again.");
    if (result.error || !isRecord(result.data) || result.data.ok !== true) return respond(503, "The team change could not be confirmed.");
    return finish(NextResponse.json({
      ok: true, ...(token ? { calendar: new URL("/team-calendar/" + token, origin ?? request.nextUrl.origin).href } : {}),
    }));
  } catch { return respond(503, "The team change could not be confirmed."); }
}
