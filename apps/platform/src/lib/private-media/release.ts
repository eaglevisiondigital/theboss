import { uuid } from "../communications/input";
import { inspectFile, type Scanner } from "../privacy/scanner";
import { expectedMediaPath, isMediaMime, MEDIA_BUCKET, type MediaMime } from "./contracts";

type PendingMedia = {
  personId: string; mediaId: string; mime: MediaMime; sha256: string; status: "awaiting_scan";
};
export type RecordMediaScan = (id: string, sha256: string, verdict: "clean" | "blocked") => Promise<boolean>;

// The private wave2_media_scan_result operation must still atomically check
// status and digest, and audit the transition. No worker is granted that role.
export async function processMediaScan(
  item: Readonly<PendingMedia>,
  record: RecordMediaScan,
  scanner?: Scanner,
) {
  const { personId, mediaId, mime, sha256, status } = item;
  if (status !== "awaiting_scan" || !uuid(personId) || !uuid(mediaId) || !isMediaMime(mime)) return false;
  const result = await inspectFile(scanner, MEDIA_BUCKET, expectedMediaPath(personId, mediaId, mime));
  if (!result || result.sha256 !== sha256) return false;
  try {
    return await record(mediaId, sha256, result.verdict) === true;
  } catch {
    // The private write can fail after an otherwise valid scan. Never assume release.
    return false;
  }
}
