import { type NextRequest, NextResponse } from "next/server";
import { getRequestOrigin } from "@/lib/auth/request-origin";
import { getServerEnvironment } from "@/lib/env/server";
import { performPrivateMediaFile } from "@/lib/private-media/files";
import { preventAuthCaching } from "@/lib/supabase/response";
import { createRouteClient } from "@/lib/supabase/route-client";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let finish = preventAuthCaching;
  try {
    const route = createRouteClient(request);
    finish = route.finish;
    const origin = getRequestOrigin(request, getServerEnvironment().platformOrigin);
    const result = await performPrivateMediaFile(request, route.client as unknown as Parameters<typeof performPrivateMediaFile>[1], origin);
    if ("file" in result && result.file) {
      return finish(new NextResponse(result.file, {
        headers: {
          "Content-Type": result.mime,
          "Content-Disposition": `attachment; filename="${result.name}"`,
          "X-Content-Type-Options": "nosniff",
        },
      }));
    }
    return finish(NextResponse.json(result.body, { status: result.status }));
  } catch {
    return finish(NextResponse.json({ ok: false, message: "Private media is unavailable." }, { status: 503 }));
  }
}
