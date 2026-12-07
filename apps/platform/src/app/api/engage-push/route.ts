import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { sendEngagePush } from "@/lib/engage-parity/push";
import { preventAuthCaching } from "@/lib/supabase/response";

export async function POST(request: Request) {
  const secret = process.env.BOSS_ENGAGE_PUSH_WORKER_TOKEN;
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + (secret ?? ""));
  if (!secret || secret.length < 32 || actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return preventAuthCaching(new NextResponse(null, { status: 404 }));
  }
  return preventAuthCaching(NextResponse.json({ processed: await sendEngagePush() }));
}
