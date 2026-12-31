import { type NextRequest, NextResponse } from "next/server";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { changeStats } from "@/lib/boss-stats/change";
import { getServerEnvironment } from "@/lib/env/server";
import { preventAuthCaching } from "@/lib/supabase/response";
import { createRouteClient } from "@/lib/supabase/route-client";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ gameId: string }> }) {
  try {
    const route = createRouteClient(request);
    const origin = getRequestOrigin(request, getServerEnvironment().platformOrigin);
    const result = await changeStats(request, (await params).gameId, route.client, origin);
    return route.finish(NextResponse.json({ clipId: result.clipId }, { status: result.status }));
  } catch {
    return preventAuthCaching(new NextResponse(null, { status: 503 }));
  }
}
