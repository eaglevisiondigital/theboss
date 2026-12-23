import { fileHash, inspectFile, type Scanner } from "../privacy/scanner";
import { isSameOriginPost } from "../auth/request-security";
import { getVerifiedIdentity } from "../auth/verified-identity";
import { isRecord, uuid } from "../communications/input";
import { MAX_DOCUMENT_BYTES, readDocumentBytes, validDocumentBytes } from "../registration/documents";
import { expectedMediaPath, isMediaMime, MEDIA_BUCKET, mediaExtension, type MediaClient, type MediaMime } from "./contracts";
import { processMediaScan, type RecordMediaScan } from "./release";

type FileClient = MediaClient & Parameters<typeof getVerifiedIdentity>[0] & {
  storage: { from(bucket: string): {
    upload(path: string, bytes: Uint8Array, options: {
      contentType: string; upsert: false; cacheControl: string;
    }): PromiseLike<{ error: unknown }>;
    download(path: string): PromiseLike<{ data: Blob | null; error: unknown }>;
  } };
};

export function validMediaBytes(bytes: Uint8Array, mime: MediaMime) {
  if (mime !== "video/mp4") return validDocumentBytes(bytes, mime);
  if (bytes.length < 16 || bytes.length > MAX_DOCUMENT_BYTES) return false;
  const header = new DataView(bytes.buffer, bytes.byteOffset, 8);
  const fileTypeSize = header.getUint32(0);
  return header.getUint32(4) === 0x66747970 && fileTypeSize >= 16 && fileTypeSize <= bytes.length;
}

function unavailable(status: number) {
  return { status, body: { ok: false as const, message: "Private media is unavailable for this request." } };
}

function databaseFailure(code?: string) {
  if (code === "PT401") return unavailable(401);
  if (code === "PT403") return unavailable(403);
  if (code === "PT409") return unavailable(409);
  if (code === "PT422") return unavailable(422);
  return unavailable(503);
}

// The optional recorder belongs to the independent scanner, never the session client.
type MediaScanner = Scanner & { record?: RecordMediaScan };
export async function performPrivateMediaFile(request: Request, client: FileClient, origin: string, scanner?: MediaScanner) {
  if (!isSameOriginPost(request, origin)) return unavailable(403);
  const person = request.headers.get("x-media-person");
  const media = request.headers.get("x-media-id");
  const operation = request.headers.get("x-media-operation");
  if (!uuid(person) || !uuid(media) || (operation !== "upload" && operation !== "download")) return unavailable(422);
  if (!await getVerifiedIdentity(client)) return unavailable(401);
  try {
    if (operation === "download") {
      const access = await client.rpc("boss_wave2_media", { p_action: "access", p_person: person, p_media: media });
      if (access.error) return databaseFailure(access.error.code);
      if (!isRecord(access.data) || access.data.media_id !== media || !isMediaMime(access.data.mime) ||
          access.data.object_name !== expectedMediaPath(person, media, access.data.mime)) return unavailable(503);
      const { mime, object_name: path } = access.data;
      // Storage rechecks the actor, lease and current consent after the scan.
      const result = await inspectFile(scanner, MEDIA_BUCKET, path);
      if (result?.verdict !== "clean") return unavailable(403);
      const downloaded = await client.storage.from(MEDIA_BUCKET).download(path);
      if (downloaded.error || !downloaded.data || downloaded.data.size > MAX_DOCUMENT_BYTES ||
          downloaded.data.type !== mime) return unavailable(403);
      const bytes = new Uint8Array(await downloaded.data.arrayBuffer());
      if (!validMediaBytes(bytes, mime) || await fileHash(bytes) !== result.sha256) {
        return unavailable(403);
      }
      return { status: 200, file: downloaded.data, mime, name: `private-media.${mediaExtension(mime)}` };
    }

    const mime = request.headers.get("content-type");
    if (!isMediaMime(mime)) return unavailable(422);
    const bytes = await readDocumentBytes(request);
    if (!bytes || !validMediaBytes(bytes, mime)) return unavailable(422);
    const hash = await fileHash(bytes);
    const path = expectedMediaPath(person, media, mime);
    const intent = await client.rpc("boss_wave2_media", {
      p_action: "upload_intent", p_person: person, p_media: media,
      p_mime: mime, p_size: bytes.length, p_sha256: hash,
    });
    if (intent.error) return databaseFailure(intent.error.code);
    if (!isRecord(intent.data) || intent.data.media_id !== media || intent.data.object_name !== path ||
        (intent.data.status !== "upload_pending" && intent.data.status !== "awaiting_scan" &&
          intent.data.status !== "available")) return unavailable(503);
    if (intent.data.status === "upload_pending") {
      // A retry may already have stored the immutable bytes. The RPC checks
      // persisted metadata and bound actor/session before it accepts completion.
      await client.storage.from(MEDIA_BUCKET).upload(path, bytes, { contentType: mime, upsert: false, cacheControl: "0" });
    }
    const completed = await client.rpc("boss_wave2_media", { p_action: "upload_complete", p_person: person, p_media: media });
    if (completed.error) return databaseFailure(completed.error.code);
    if (!isRecord(completed.data) || completed.data.media_id !== media ||
        (completed.data.status !== "awaiting_scan" && completed.data.status !== "available")) return unavailable(503);
    if (completed.data.status === "awaiting_scan" && scanner?.record) {
      const recorded = await processMediaScan({
        personId: person, mediaId: media, mime, sha256: hash, status: "awaiting_scan",
      }, scanner.record, scanner);
      if (!recorded) {
        return { status: 202, body: { ok: true as const, message: "The private upload is awaiting safety review." } };
      }
    }
    // Receipt alone grants no access. Even a recorded verdict may be blocked.
    return { status: 200, body: { ok: true as const, message: "The private upload was received." } };
  } catch {
    return unavailable(503);
  }
}
