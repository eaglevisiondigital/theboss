import { type NextRequest, NextResponse } from "next/server";
import { getServerEnvironment } from "@/lib/env/server";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { createRouteClient } from "@/lib/supabase/route-client";
import { preventAuthCaching } from "@/lib/supabase/response";
import { performRosterMutation, rosterFailure, type RosterMutationClient } from "@/lib/roster/mutation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let finish = preventAuthCaching;
  try {
    const origin = getRequestOrigin(request, getServerEnvironment().platformOrigin);
    const route = createRouteClient(request);
    finish = route.finish;
    const result = await performRosterMutation(request, route.client as unknown as RosterMutationClient, origin);
    return finish(NextResponse.json(result.body, { status: result.status }));
  } catch {
    const result = rosterFailure();
    return finish(NextResponse.json(result.body, { status: result.status }));
  }
}
