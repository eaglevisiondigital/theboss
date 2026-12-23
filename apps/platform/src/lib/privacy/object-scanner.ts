import { uuid } from "../communications/input";
import { MEDIA_BUCKET } from "../private-media/contracts";
import { validMediaBytes } from "../private-media/files";
import { MAX_DOCUMENT_BYTES, PRIVATE_DOCUMENT_BUCKET, validDocumentBytes } from "../registration/documents";
import { fileHash, scanPayload, type Scanner } from "./scanner";

type ObjectReader = (bucket: string, path: string) => Promise<Uint8Array | null>;
type ScanEngine = (bytes: Uint8Array) => Promise<"clean" | "blocked" | null>;

function objectType(bucket: string, path: string) {
  const parts = path.split("/");
  const [file, extension, ...extra] = parts.pop()!.split(".");
  if (extra.length || !uuid(file) || !parts.every(uuid)) return null;
  const media = bucket === MEDIA_BUCKET && parts.length === 1;
  const document = bucket === PRIVATE_DOCUMENT_BUCKET && parts.length === 3;
  if (!media && !document) return null;
  if (extension === "jpg") return "image/jpeg";
  if (extension === "png") return "image/png";
  if (media && extension === "mp4") return "video/mp4";
  if (document && extension === "pdf") return "application/pdf";
  return null;
}

// Private worker boundary. Only the operator supplies the reader, scanner and
// signing key. The caller can request a path, never submit bytes or a verdict.
export function objectScanner(read: ObjectReader, scan: ScanEngine, keys: CryptoKeyPair): Scanner {
  const { publicKey, privateKey } = keys;
  return {
    verificationKey: publicKey,
    async inspect(request) {
      const { bucket, path, nonce } = request;
      const mime = objectType(bucket, path);
      if (!mime || !uuid(nonce)) return null;
      const stored = await read(bucket, path);
      if (!(stored instanceof Uint8Array) || !stored.length || stored.length > MAX_DOCUMENT_BYTES) return null;
      // Freeze the byte snapshot across asynchronous hashing and scanning.
      const bytes = new Uint8Array(stored);
      const valid = mime === "application/pdf" ? validDocumentBytes(bytes, mime) : validMediaBytes(bytes, mime);
      if (!valid) return null;
      const sha256 = await fileHash(bytes);
      const verdict = await scan(bytes);
      if (verdict !== "clean" && verdict !== "blocked") return null;
      const payload = scanPayload({ bucket, path, nonce }, sha256, verdict);
      const signature = await crypto.subtle.sign("Ed25519", privateKey, payload);
      return { sha256, verdict, signature: new Uint8Array(signature) };
    },
  };
}
