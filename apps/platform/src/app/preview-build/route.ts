import { isPreviewSurface } from "@/lib/preview-surfaces";
import { previewDenial, previewNoStore } from "@/lib/preview-gate";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const surface = process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE;
  if (!isPreviewSurface(surface)) return new Response(null, { status: 404 });

  const denial = previewDenial(request.headers);
  if (denial) return denial;

  const commit = process.env.BOSS_DIAGNOSTIC_COMMIT;
  const deploy = process.env.BOSS_DIAGNOSTIC_DEPLOY;
  if (!commit || !/^[a-f0-9]{40}$/.test(commit)) {
    return new Response(null, { status: 503, headers: previewNoStore });
  }

  return Response.json({ surface, commit, deploy }, { headers: previewNoStore });
}
