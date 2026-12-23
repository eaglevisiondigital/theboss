import sharp from "sharp";
import { uuid } from "../communications/input";
import { planRetention, type RetentionPolicy, type RetentionRecord } from "../privacy/retention";
import { fileHash, type Scanner } from "../privacy/scanner";
import { MAX_DOCUMENT_BYTES } from "../registration/documents";
import { expectedMediaPath, isMediaMime, MEDIA_BUCKET, mediaPolicy, type MediaMime } from "./contracts";
import { performPrivateMediaFile, validMediaBytes } from "./files";

type Mask = Readonly<{ left: number; top: number; width: number; height: number }>;
type Approval = Readonly<{
  mode: "local-synthetic";
  reviewerId: string;
  personId: string;
  mediaId: string;
  sha256: string;
} & ({ operation: "redact"; mask: Mask } | { operation: "erase" })>;
type CopyEvent = Readonly<{
  mediaId: string;
  action: "media.redact_copy" | "media.erase_copy";
  reviewerId: string;
  recordedAt: string;
}>;

// Coordinates refer to the upright image. Re-encode from opaque RGB so
// EXIF, thumbnails, hidden transparent pixels and text chunks cannot survive.
async function maskImage(bytes: Uint8Array, mime: MediaMime, mask: Mask) {
  const { left, top, width, height } = mask;
  if (![left, top, width, height].every(Number.isSafeInteger) ||
      left < 0 || top < 0 || width <= 0 || height <= 0) return null;
  try {
    const image = sharp(bytes, { limitInputPixels: 16_000_000, failOn: "warning" });
    const metadata = await image.metadata();
    if (metadata.mediaType !== mime || (metadata.pages ?? 1) !== 1) return null;
    const { data, info } = await image.autoOrient().flatten().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
    if (info.channels !== 3 || left + width > info.width || top + height > info.height) return null;
    for (let row = top; row < top + height; row++) {
      const start = (row * info.width + left) * 3;
      data.fill(0, start, start + width * 3);
    }
    const png = await sharp(data, { raw: info }).png().toBuffer();
    return png.length <= MAX_DOCUMENT_BYTES ? new Blob([new Uint8Array(png)], { type: "image/png" }) : null;
  } catch {
    return null;
  }
}

// A private in-memory copy for local exercises only. No Storage update or
// deletion client exists here. The reader is for the simulated store/scanner.
export async function createSyntheticMediaCopy(
  personId: string, mediaId: string, mime: MediaMime, bytes: Uint8Array,
  reviewers: Readonly<Partial<Record<Approval["operation"], string>>>,
) {
  if (!uuid(personId) || !uuid(mediaId) || !isMediaMime(mime) || !validMediaBytes(bytes, mime)) return null;
  const assigned = { ...reviewers };
  let copy: Uint8Array | null = new Uint8Array(bytes);
  const sha256 = await fileHash(copy);
  const path = expectedMediaPath(personId, mediaId, mime);
  const events: CopyEvent[] = [];

  function reviewerFor(operation: Approval["operation"], approval: Approval | null) {
    const reviewer = assigned[operation];
    return uuid(reviewer) && approval?.mode === "local-synthetic" && approval.operation === operation &&
      approval.personId === personId && approval.mediaId === mediaId && approval.sha256 === sha256 &&
      approval.reviewerId === reviewer ? reviewer : null;
  }

  return {
    read(bucket: string, name: string) {
      return bucket === MEDIA_BUCKET && name === path && copy ? copy.slice() : null;
    },
    get audit() { return events.map(event => ({ ...event })); },

    async redact(
      request: Request, client: Parameters<typeof performPrivateMediaFile>[1], origin: string,
      scanner: Scanner, approval: Approval | null = mediaPolicy.redaction,
    ) {
      const reviewerId = reviewerFor("redact", approval);
      if (!copy || mime === "video/mp4" || !reviewerId || approval?.operation !== "redact" || !approval.mask ||
          request.headers.get("x-media-person") !== personId || request.headers.get("x-media-id") !== mediaId ||
          request.headers.get("x-media-operation") !== "download") return null;
      // Bind the approved area before any asynchronous work. Reuse the audited
      // access and signed scan on every request, even for a private derivative.
      const mask = { ...approval.mask };
      const result = await performPrivateMediaFile(request, client, origin, scanner);
      if (!("file" in result) || !result.file || result.mime !== mime ||
          await fileHash(new Uint8Array(await result.file.arrayBuffer())) !== sha256 || !copy) return null;
      const masked = await maskImage(copy, mime, mask);
      if (!masked || !copy) return null;
      events.push({ mediaId, action: "media.redact_copy", reviewerId, recordedAt: new Date().toISOString() });
      return masked;
    },

    erase(
      record: RetentionRecord & { status: string }, on: string, policy: RetentionPolicy | null,
      approval: Approval | null = mediaPolicy.permanentRemoval,
    ) {
      const reviewerId = reviewerFor("erase", approval);
      if (!copy || !reviewerId || record.id !== mediaId || record.recordClass !== "private_media" ||
          record.status !== "removed" || planRetention([record], on, policy).records[0].outcome !== "would_remove") return false;
      copy.fill(0);
      copy = null;
      events.push({ mediaId, action: "media.erase_copy", reviewerId, recordedAt: new Date().toISOString() });
      return true;
    },
  };
}
