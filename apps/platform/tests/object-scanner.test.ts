import assert from "node:assert/strict";
import test from "node:test";
import { fileHash, inspectFile } from "../src/lib/privacy/scanner";
import { MEDIA_BUCKET } from "../src/lib/private-media/contracts";
import { MAX_DOCUMENT_BYTES, PRIVATE_DOCUMENT_BUCKET } from "../src/lib/registration/documents";
import { BLOCKED_MARKER, localScanner } from "./local-scanner";

const media = [crypto.randomUUID(), crypto.randomUUID()].join("/") + ".jpg";
const document = Array.from({ length: 4 }, () => crypto.randomUUID()).join("/") + ".pdf";

test("W1-L81 and W1-L88 scan the saved bytes and sign the exact bucket, path and challenge", async () => {
  for (const [bucket, path] of [[MEDIA_BUCKET, media], [PRIVATE_DOCUMENT_BUCKET, document]]) {
    for (const marker of ["synthetic clean file", BLOCKED_MARKER]) {
      const stored = path === media
        ? Uint8Array.of(255, 216, ...Buffer.from(marker), 255, 217)
        : Buffer.from(`%PDF-1.7\n${marker}\n%%EOF`);
      const scanner = await localScanner(async (b, p) => b === bucket && p === path ? stored : null);
      const request = { bucket, path, nonce: crypto.randomUUID() };
      const receipt = await scanner.inspect(request);
      assert.ok(receipt);
      assert.equal(receipt.sha256, await fileHash(stored));
      assert.equal(receipt.verdict, marker === BLOCKED_MARKER ? "blocked" : "clean");
      const replay = { ...scanner, inspect: async () => receipt };
      assert.equal(await inspectFile(replay, bucket, path), null);
    }
  }
});

test("unrelated buckets, malformed paths and incompatible formats never reach the scan engine", async () => {
  let reads = 0;
  let scans = 0;
  const scanner = await localScanner(async () => {
    reads++;
    return Buffer.from("%PDF-1.7\n%%EOF");
  }, async () => { scans++; return "clean"; });
  for (const [bucket, path] of [
    ["other", media], [MEDIA_BUCKET, document], [PRIVATE_DOCUMENT_BUCKET, media],
    [MEDIA_BUCKET, "../" + media], [MEDIA_BUCKET, media + ".jpg"],
    [MEDIA_BUCKET, media.replace(".jpg", ".pdf")], [PRIVATE_DOCUMENT_BUCKET, document.replace(".pdf", ".mp4")],
  ]) assert.equal(await inspectFile(scanner, bucket, path), null);
  assert.equal(reads, 0);
  assert.equal(await inspectFile(scanner, MEDIA_BUCKET, media), null);
  assert.equal(reads, 1);
  assert.equal(scans, 0);
});

test("missing bytes, oversized files and scanner failures leave no signed clearance", async () => {
  const valid = Buffer.from("%PDF-1.7\n%%EOF");
  for (const stored of [null, new Uint8Array(), new Uint8Array(MAX_DOCUMENT_BYTES + 1)]) {
    const scanner = await localScanner(async () => stored);
    assert.equal(await inspectFile(scanner, PRIVATE_DOCUMENT_BUCKET, document), null);
  }
  for (const engine of [async () => null, async () => { throw new Error("engine unavailable"); }]) {
    const scanner = await localScanner(async () => valid, engine);
    assert.equal(await inspectFile(scanner, PRIVATE_DOCUMENT_BUCKET, document), null);
  }
});
