import { type NextRequest, NextResponse } from "next/server";
import { getVerifiedIdentity } from "@/lib/auth/verified-identity";
import { createRouteClient } from "@/lib/supabase/route-client";
import { preventAuthCaching } from "@/lib/supabase/response";
import {
  fundraisingReportCsv, fundraisingReportHref, fundraisingReportQuery,
  parseFundraisingReportFilters,
} from "@/lib/fundraising/report";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const filters = parseFundraisingReportFilters(request.nextUrl.searchParams);
  if (!filters) return preventAuthCaching(new NextResponse("Review the report filters.", { status: 400 }));

  try {
    const { client, finish } = createRouteClient(request);
    if (process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform" && !await getVerifiedIdentity(client)) {
      return finish(new NextResponse("Sign in to access the campaign report.", { status: 401 }));
    }
    const { data, error } = await client.rpc("boss_fundraising_report", { query: fundraisingReportQuery(filters) });
    if (error) {
      const status = error.code === "PT404" ? 404 : error.code === "PT403" || error.code === "42501" ? 403 : 503;
      return finish(new NextResponse("The campaign report is unavailable.", { status }));
    }

    const report = fundraisingReportCsv(data);
    if (!report) return finish(new NextResponse("The campaign report is unavailable.", { status: 503 }));

    const headers = new Headers({
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="fundraising-report.csv"',
      "X-Content-Type-Options": "nosniff",
    });
    if (report.next) {
      const next = fundraisingReportHref({ ...filters, after: report.next });
      headers.set("Link", `<${next}>; rel="next"`);
    }
    return finish(new NextResponse(report.body, { headers }));
  } catch {
    return preventAuthCaching(new NextResponse("The campaign report is unavailable.", { status: 503 }));
  }
}
