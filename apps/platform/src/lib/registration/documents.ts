import { fileHash, inspectFile, type Scanner } from "../privacy/scanner";
import { isSameOriginPost } from "../auth/request-security";
import type { RegistrationMutationClient } from "./mutation";
import { registrationFailure, verifiedRegistrationCaller } from "./mutation";
import { isRecord, readBoundedJson, uuidPattern } from "./input";

export const PRIVATE_DOCUMENT_BUCKET = "boss-registration-documents";
export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const documentMimeTypes = ["application/pdf", "image/jpeg", "image/png"] as const;
export type DocumentMimeType = typeof documentMimeTypes[number];
export function validDocumentBytes(bytes: Uint8Array, type: string): type is DocumentMimeType {
  if (!bytes.length || bytes.length > MAX_DOCUMENT_BYTES) return false;
  if (type === "application/pdf") return new TextDecoder().decode(bytes.subarray(0, 8)).startsWith("%PDF-") && new TextDecoder().decode(bytes.subarray(Math.max(0, bytes.length - 1024))).includes("%%EOF");
  if (type === "image/png") return bytes.length >= 24 && [137,80,78,71,13,10,26,10].every((value, index) => bytes[index] === value);
  return type === "image/jpeg" && bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[bytes.length - 2] === 255 && bytes[bytes.length - 1] === 217;
}
export async function readDocumentBytes(request: Request): Promise<Uint8Array | null> {
  const length = request.headers.get("content-length");
  if (!request.body || length && (!/^\d+$/.test(length) || Number(length) > MAX_DOCUMENT_BYTES)) return null;
  const reader = request.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
  try { for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > MAX_DOCUMENT_BYTES) { await reader.cancel(); return null; } chunks.push(value); }
    const result = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.length; } return result;
  } catch { return null; } finally { reader.releaseLock(); }
}
export type DocumentClient = RegistrationMutationClient & { storage: { from(bucket: string): {
  upload(path: string, body: Uint8Array, options: { contentType: string; upsert: false; cacheControl: string }): Promise<{ error: unknown }>;
  download(path: string): Promise<{ data: Blob | null; error: unknown }>;
} } };
function documentPath(value: unknown, document: string, mime: DocumentMimeType, intent?: string): value is string {
  if (typeof value !== "string") return false;
  const [org, registration, resource, file, ...rest] = value.split("/");
  if (!org || !registration || !file || rest.length || !uuidPattern.test(org) ||
      !uuidPattern.test(registration) || resource !== document) return false;
  const [id, ext, ...extra] = file.split(".");
  return !extra.length && uuidPattern.test(id) && (!intent || id === intent) &&
    ext === ({ "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" })[mime];
}

export type DocumentScanReceipt = Readonly<{
  document_id: string; object_name: string; sha256: string; verdict: "clean" | "blocked";
}>;
export type PendingDocument = Readonly<{
  document_id: string; intent_id: string; object_name: string; sha256: string; mime_type: DocumentMimeType;
}>;
type DocumentScanner = Scanner & {
  record?(receipt: DocumentScanReceipt): Promise<boolean>;
};

export function validPendingDocument(item: PendingDocument) {
  return uuidPattern.test(item.document_id) && uuidPattern.test(item.intent_id) &&
    /^[a-f0-9]{64}$/.test(item.sha256) && documentMimeTypes.includes(item.mime_type) &&
    documentPath(item.object_name, item.document_id, item.mime_type, item.intent_id);
}

// A worker can retry a quarantined object without acquiring a user's session.
// The private record_registration_scan handoff checks the current intent again.
// Only an authenticated completion can move the file into review.
export async function processDocumentScan(item: PendingDocument, scanner?: DocumentScanner) {
  if (!validPendingDocument(item)) return "quarantined";
  const { document_id, object_name, sha256 } = item;
  const scan = await inspectFile(scanner, PRIVATE_DOCUMENT_BUCKET, object_name);
  if (!scan || scan.sha256 !== sha256) return "quarantined";
  const receipt = Object.freeze({ document_id, object_name, sha256, verdict: scan.verdict });
  try {
    if (await scanner?.record?.(receipt) === true) return scan.verdict;
  } catch {
    // Never return private persistence errors. Leave the upload on hold.
  }
  return scan.verdict === "blocked" ? "blocked" : "quarantined";
}

export async function performDocumentUpload(request: Request, client: DocumentClient, origin: string, scanner?: DocumentScanner) {
  if (!isSameOriginPost(request, origin)) return registrationFailure("PT403");
  const documentId = request.headers.get("x-document-id"); const requestId = request.headers.get("x-upload-request-id"); const completionId = request.headers.get("x-completion-request-id");
  const mime = request.headers.get("content-type")?.split(";")[0].trim();
  if (![documentId, requestId, completionId].every(id => id && uuidPattern.test(id)) || requestId === completionId || !mime || !documentMimeTypes.includes(mime as DocumentMimeType)) return registrationFailure("PT422");
  try {
    if (!await verifiedRegistrationCaller(client)) return registrationFailure("PT401");
    const bytes = await readDocumentBytes(request); if (!bytes || !validDocumentBytes(bytes, mime)) return registrationFailure("PT422");
    // Bind retries to the actual request bytes, including files of equal length.
    // This digest is not a malware scan or independent Storage-content proof.
    const sha256 = await fileHash(bytes);
    const { data: intent, error: intentError } = await client.rpc("boss_registration_mutate", { p_request_id: requestId!, p_command: { operation: "document.intent", input: { document_id: documentId!, mime_type: mime, size_bytes: bytes.length, sha256 } } });
    if (intentError) return registrationFailure(intentError.code);
    if (!isRecord(intent) || intent.request_id !== requestId || intent.resource_type !== "document_upload_intent" ||
        intent.resource_id !== intent.intent_id || intent.document_id !== documentId || intent.bucket !== PRIVATE_DOCUMENT_BUCKET ||
        typeof intent.intent_id !== "string" || !uuidPattern.test(intent.intent_id) ||
        !documentPath(intent.object_name, documentId!, mime, intent.intent_id)) return registrationFailure();
    const upload = await client.storage.from(PRIVATE_DOCUMENT_BUCKET).upload(intent.object_name, bytes, { contentType: mime, upsert: false, cacheControl: "0" });
    // On retry only the independently scanned stored object can prove a match.
    // With no attestation, leave the document in upload_pending, outside review.
    const status = await processDocumentScan({
      document_id: documentId!, intent_id: intent.intent_id, object_name: intent.object_name, sha256, mime_type: mime,
    }, scanner);
    if (status === "blocked") return registrationFailure("PT422");
    if (status !== "clean") {
      if (upload.error) return registrationFailure();
      return { status: 202, body: { ok: true as const, result: { document_id: documentId, status: "quarantined" } } };
    }
    const complete = await client.rpc("boss_registration_mutate", { p_request_id: completionId!, p_command: { operation: "document.complete", input: { document_id: documentId!, intent_id: intent.intent_id } } });
    if (complete.error) return registrationFailure(complete.error.code);
    if (!isRecord(complete.data) || complete.data.request_id !== completionId ||
        complete.data.resource_type !== "registration_document" || complete.data.resource_id !== documentId) return registrationFailure();
    return { status: 200, body: { ok: true as const, result: { document_id: documentId } } };
  } catch { return registrationFailure(); }
}
export async function performDocumentDownload(request: Request, client: DocumentClient, origin: string, scanner?: Scanner) {
  if (!isSameOriginPost(request, origin)) return registrationFailure("PT403");
  const input = await readBoundedJson(request, 4096);
  if (!isRecord(input) || Object.keys(input).some(key => !["document_id", "request_id", "purpose", "team_id"].includes(key)) || typeof input.document_id !== "string" || !uuidPattern.test(input.document_id) || typeof input.request_id !== "string" || !uuidPattern.test(input.request_id) || !["ordinary", "emergency"].includes(String(input.purpose)) || input.team_id !== undefined && (typeof input.team_id !== "string" || !uuidPattern.test(input.team_id))) return registrationFailure("PT422");
  try {
    if (!await verifiedRegistrationCaller(client)) return registrationFailure("PT401");
    const { data, error } = await client.rpc("boss_registration_mutate", { p_request_id: input.request_id, p_command: { operation: "document.access", input: { document_id: input.document_id, purpose: String(input.purpose), ...(typeof input.team_id === "string" ? { team_id: input.team_id } : {}) } } });
    if (error) return registrationFailure(error.code);
    if (!isRecord(data) || data.request_id !== input.request_id || data.resource_id !== input.document_id ||
        data.resource_type !== "registration_document" || data.bucket !== PRIVATE_DOCUMENT_BUCKET || data.purpose !== input.purpose ||
        !documentMimeTypes.includes(data.mime_type as DocumentMimeType) ||
        !documentPath(data.object_name, input.document_id, data.mime_type as DocumentMimeType)) return registrationFailure();
    const scan = await inspectFile(scanner, PRIVATE_DOCUMENT_BUCKET, data.object_name);
    if (scan?.verdict !== "clean") return registrationFailure("PT403");
    const downloaded = await client.storage.from(PRIVATE_DOCUMENT_BUCKET).download(data.object_name);
    if (downloaded.error || !downloaded.data || downloaded.data.size > MAX_DOCUMENT_BYTES) return registrationFailure("PT403");
    const downloadedMime = downloaded.data.type.split(";")[0].trim().toLowerCase();
    const bytes = new Uint8Array(await downloaded.data.arrayBuffer());
    if (downloadedMime !== data.mime_type || !validDocumentBytes(bytes, data.mime_type) ||
        await fileHash(bytes) !== scan.sha256) return registrationFailure("PT403");
    const extension = data.mime_type === "application/pdf" ? "pdf" : data.mime_type === "image/png" ? "png" : "jpg";
    return { status: 200, file: downloaded.data, mime: data.mime_type as DocumentMimeType, filename: "private-document." + extension };
  } catch { return registrationFailure(); }
}
