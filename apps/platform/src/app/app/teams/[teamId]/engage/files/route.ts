import { type NextRequest, NextResponse } from "next/server";
import { isSameOriginPost } from "@/lib/auth/request-security";
import { uuid } from "@/lib/communications/input";
import { verifiedCommunicationCaller } from "@/lib/communications/mutation";
import { teamFileLabel, teamFileTypes, teamFilesBucket } from "@/lib/engage-parity/contracts";
import { getServerEnvironment } from "@/lib/env/server";
import { MAX_DOCUMENT_BYTES, readDocumentBytes, validDocumentBytes } from "@/lib/registration/documents";
import { createRouteClient } from "@/lib/supabase/route-client";
import { preventAuthCaching } from "@/lib/supabase/response";

type Context = { params: Promise<{ teamId: string }> };
const accepted = (mime: string) => teamFileTypes.some(type => type === mime);
const image = (mime: string) => mime === "image/png" || mime === "image/jpeg";

function validBytes(bytes: Uint8Array, mime: string) {
  if (mime === "text/plain" || mime === "text/csv") {
    try { return bytes.length > 0 && !new TextDecoder("utf-8", { fatal: true }).decode(bytes).includes("\0"); }
    catch { return false; }
  }
  return validDocumentBytes(bytes, mime);
}

export async function POST(request: NextRequest, { params }: Context) {
  let finish = preventAuthCaching;
  const respond = (status: number, message: string) => finish(NextResponse.json({ ok: false, error: message }, { status }));
  try {
    const { teamId } = await params;
    const mime = request.headers.get("content-type")?.split(";")[0].trim() ?? "";
    const uploadId = request.headers.get("x-upload-id");
    if (!uuid(teamId) || !isSameOriginPost(request, getServerEnvironment().platformOrigin)) {
      return respond(403, "Request not permitted.");
    }
    const filename = decodeURIComponent(request.headers.get("x-file-name") ?? "").trim().replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120);
    if (!filename || !accepted(mime) || !uuid(uploadId)) return respond(422, "Choose a PNG, JPEG, PDF, TXT, or CSV file.");
    const route = createRouteClient(request);
    finish = route.finish;
    if (!await verifiedCommunicationCaller(route.client)) return respond(401, "Please sign in again.");
    const bytes = await readDocumentBytes(request);
    if (!bytes || !validBytes(bytes, mime)) return respond(422, "Choose a valid file up to 5 MB.");
    const result = await route.client.storage.from(teamFilesBucket).upload(teamId + "/" + uploadId + "_" + filename, bytes, {
      contentType: mime, upsert: false, cacheControl: "0",
    });
    return result.error ? respond(403, "The team file could not be posted.") : finish(NextResponse.json({ ok: true }));
  } catch { return respond(503, "The team file could not be posted."); }
}

export async function GET(request: NextRequest, { params }: Context) {
  let finish = preventAuthCaching;
  const missing = () => finish(new NextResponse(null, { status: 404 }));
  try {
    const { teamId } = await params;
    const name = request.nextUrl.searchParams.get("file") ?? "";
    const label = teamFileLabel(name);
    if (!uuid(teamId) || !label) return missing();
    const route = createRouteClient(request);
    finish = route.finish;
    if (!await verifiedCommunicationCaller(route.client)) return missing();
    const result = await route.client.storage.from(teamFilesBucket).download(teamId + "/" + name);
    if (result.error || !result.data || result.data.size > MAX_DOCUMENT_BYTES) return missing();
    const mime = result.data.type.split(";")[0].trim();
    if (!accepted(mime) || !validBytes(new Uint8Array(await result.data.arrayBuffer()), mime)) return missing();
    return finish(new NextResponse(result.data, { headers: {
      "Content-Type": mime,
      "Content-Disposition": (image(mime) ? "inline" : "attachment") + '; filename="' + label + '"',
    } }));
  } catch { return missing(); }
}
