import { after, type NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { preventAuthCaching } from "@/lib/supabase/response";
import { getServerEnvironment } from "@/lib/env/server";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { performNotificationMutation } from "@/lib/notifications/mutation";
import { sendEngagePush } from "@/lib/engage-parity/push";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  let finish: (response: NextResponse) => NextResponse = preventAuthCaching;
  try { const route = createRouteClient(request); finish = route.finish;
    const result = await performNotificationMutation(request, route.client, getRequestOrigin(request, getServerEnvironment().platformOrigin));
    if (result.body.ok) after(async () => { await sendEngagePush(); });
    return finish(NextResponse.json(result.body, { status: result.status }));
  } catch { return finish(NextResponse.json({ ok: false, error: "Notifications are unavailable. Please try again." }, { status: 503 })); }
}
