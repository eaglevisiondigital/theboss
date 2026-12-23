import type { RetentionPolicy, RetentionRecord } from "../privacy/retention";
import { fileHash } from "../privacy/scanner";
import { planDocumentCleanup } from "./document-jobs";
import {
  PRIVATE_DOCUMENT_BUCKET, validDocumentBytes, validPendingDocument,
  type DocumentScanReceipt, type PendingDocument,
} from "./documents";

// Exercise one immutable object version in memory. No Storage, database,
// worker credentials or deletion client can be supplied to this fixture.
export async function createSyntheticDocumentCopy(item: PendingDocument, bytes: Uint8Array) {
  if (!validPendingDocument(item) || !validDocumentBytes(bytes, item.mime_type)) return null;
  const { document_id, intent_id, object_name, sha256 } = item;
  let copy: Uint8Array | null = new Uint8Array(bytes);
  if (await fileHash(copy) !== sha256) return null;
  let receipt: DocumentScanReceipt | null = null;
  return {
    async read(bucket: string, name: string) {
      return bucket === PRIVATE_DOCUMENT_BUCKET && name === object_name && copy ? copy.slice() : null;
    },
    async record(scan: DocumentScanReceipt) {
      if (!copy || scan.document_id !== document_id || scan.object_name !== object_name || scan.sha256 !== sha256 ||
          !["clean", "blocked"].includes(scan.verdict)) return false;
      if (receipt) return receipt.verdict === scan.verdict;
      receipt = Object.freeze({ document_id, object_name, sha256, verdict: scan.verdict });
      return true;
    },
    get receipt() { return receipt; },
    cleanup(record: RetentionRecord, on: string, policy: RetentionPolicy | null = null) {
      // Retention records target the immutable intent, never all versions of
      // a document. Recheck holds at execution even after an earlier dry run.
      if (!copy || record.id !== intent_id || record.recordClass !== "registration_document" ||
          planDocumentCleanup([record], on, policy).records[0]?.outcome !== "would_remove") return false;
      copy.fill(0);
      copy = null;
      return true;
    },
  };
}
