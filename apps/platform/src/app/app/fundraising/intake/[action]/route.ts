import { type NextRequest, NextResponse } from "next/server";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { isSameOriginPost } from "@/lib/auth/request-security";
import { getVerifiedIdentity } from "@/lib/auth/verified-identity";
import { getLoginPath } from "@/lib/auth/redirects";
import { getServerEnvironment } from "@/lib/env/server";
import { record } from "@/lib/fundraising/contracts";
import { readIntakeCommand } from "@/lib/intake/command";
import { intakePath } from "@/lib/intake/model";
import { statUuid } from "@/lib/stat-intelligence/input";
import { preventAuthCaching } from "@/lib/supabase/response";
import { createRouteClient } from "@/lib/supabase/route-client";

export async function POST(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const origin = getRequestOrigin(request, getServerEnvironment().platformOrigin);
  if (!isSameOriginPost(request, origin)) return preventAuthCaching(new NextResponse(null, { status: 403 }));
  const { client, finish } = createRouteClient(request);
  const location = new URL(intakePath, origin);
  function back(problem?: string) {
    if (problem) location.searchParams.set("problem", problem);
    return finish(NextResponse.redirect(location, 303));
  }
  if (!await getVerifiedIdentity(client)) {
    return finish(NextResponse.redirect(new URL(getLoginPath(intakePath, "expired"), origin), 303));
  }
  const { action } = await params;
  const command = await readIntakeCommand(request, action);
  if (!command) return back("invalid");
  if (statUuid(command.id)) location.searchParams.set("set", command.id);
  try {
    const { data, error } = await client.rpc("boss_intake_mutate", { command });
    if (error) {
      if (error.code === "PT409") return back("changed");
      if (error.code === "PT422") return back("invalid");
      return back("unconfirmed");
    }
    if (!record(data) || !statUuid(data.id) || !Number.isInteger(data.version)) return back("unconfirmed");
    location.searchParams.set("set", data.id);
    return back();
  } catch {
    return back("unconfirmed");
  }
}
