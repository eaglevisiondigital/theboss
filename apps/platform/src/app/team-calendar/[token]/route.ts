import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getPublicEnvironment } from "@/lib/env/public";
import { isRecord } from "@/lib/communications/input";
import { renderTeamCalendar, type CalendarFeed } from "@/lib/engage-parity/calendar-feed";
import type { EngageRpc } from "@/lib/engage-parity/contracts";
import { preventAuthCaching } from "@/lib/supabase/response";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const missing = () => preventAuthCaching(new NextResponse(null, { status: 404 }));
  try {
    const { token } = await params;
    if (!/^[0-9a-f]{64}$/.test(token)) return missing();
    const env = getPublicEnvironment();
    const client = createClient(env.supabaseUrl, env.supabasePublishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    }) as unknown as EngageRpc;
    const result = await client.rpc("boss_engage_team_calendar", { p_token: token });
    if (result.error || !isRecord(result.data) || typeof result.data.name !== "string" || !Array.isArray(result.data.events)) return missing();
    const response = preventAuthCaching(new NextResponse(renderTeamCalendar(result.data as CalendarFeed), {
      headers: { "Content-Type": "text/calendar; charset=utf-8" },
    }));
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch { return missing(); }
}
