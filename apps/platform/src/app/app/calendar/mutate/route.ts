import { after, type NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { preventAuthCaching } from "@/lib/supabase/response";
import { getServerEnvironment } from "@/lib/env/server";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { performCalendarMutation } from "@/lib/calendar/mutation";
import { sendEngagePush } from "@/lib/engage-parity/push";

export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  let finish: (response: NextResponse) => NextResponse = preventAuthCaching;
  try {
    const origin = getRequestOrigin(request,getServerEnvironment().platformOrigin);
    const route = createRouteClient(request); finish = route.finish;
    const result = await performCalendarMutation(request,route.client,origin);
    if (result.body.ok) after(async () => { await sendEngagePush(); });
    return finish(NextResponse.json(result.body,{ status: result.status }));
  } catch { return finish(NextResponse.json({ ok: false, error: "Calendar changes are unavailable. Please try again." },{ status: 503 })); }
}
