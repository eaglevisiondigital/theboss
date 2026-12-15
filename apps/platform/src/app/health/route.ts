import { NextResponse } from "next/server";
import { getHealthStatus } from "@/lib/health";
import { preventAuthCaching } from "@/lib/supabase/response";

export const dynamic = "force-dynamic";

export async function GET() {
  // Configuration readiness only, no database or Auth request and no values exposed.
  const health = getHealthStatus({
    NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE,
    NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: process.env.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NODE_ENV: process.env.NODE_ENV,
    BOSS_PLATFORM_ORIGIN: process.env.BOSS_PLATFORM_ORIGIN,
    NETLIFY: process.env.NETLIFY,
  });
  return preventAuthCaching(NextResponse.json({ status: health.status }, { status: health.httpStatus }));
}
