import type { NextRequest } from "next/server";
import { GET as state } from "./[action]/route";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ org: string; game: string }> }) {
  return state(request, { params: context.params.then(params => ({ ...params, action: "state" })) });
}
