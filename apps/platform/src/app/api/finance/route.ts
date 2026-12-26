import { type NextRequest, NextResponse } from "next/server";
import { getVerifiedIdentity } from "@/lib/auth/verified-identity";
import { financeResponse } from "@/lib/payments/finance-api";
import { createRouteClient } from "@/lib/supabase/route-client";
import { preventAuthCaching } from "@/lib/supabase/response";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { client, finish } = createRouteClient(request);
    const identity = await getVerifiedIdentity(client);
    const { body, status } = await financeResponse(request.nextUrl.searchParams, !!identity,
      query => client.rpc("boss_payments_read", { query }));
    return finish(NextResponse.json(body, { status }));
  } catch {
    return preventAuthCaching(NextResponse.json({ error: "Finance is temporarily unavailable." }, { status: 503 }));
  }
}
