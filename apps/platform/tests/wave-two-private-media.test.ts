import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_SUPABASE_URL } from "../src/lib/env/validation";
import { applyMediaControl, mediaPolicy, mediaPurposes, expectedMediaPath, mediaControl, projectMediaRead, MEDIA_BUCKET, type MediaCommand } from "../src/lib/private-media/contracts";
import { performPrivateMediaFile, validMediaBytes } from "../src/lib/private-media/files";

import { processMediaScan } from "../src/lib/private-media/release";
import { fileHash, type Scanner } from "../src/lib/privacy/scanner";
import { fixtureScanner } from "./scanner-fixture";

const person = "00000000-0000-4000-8000-000000000401";
const media = "00000000-0000-4000-8000-000000000402";
const sessionActor = "00000000-0000-4000-8000-000000000403";
const origin = "https://platform.example.invalid";
const imageBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, ...new Uint8Array(16)]);
const videoBytes = new Uint8Array([0, 0, 0, 16, 102, 116, 121, 112, ...new Uint8Array(8)]);
const path = expectedMediaPath(person, media, "image/png");

function request(operation: "upload" | "download", headers: Record<string, string> = {}, bytes = imageBytes) {
  return new Request(origin + "/app/media/file", {
    method: "POST",
    headers: {
      origin, host: new URL(origin).host, "sec-fetch-site": "same-origin", "x-media-person": person,
      "x-media-id": media, "x-media-operation": operation, "content-type": "image/png", ...headers,
    },
    ...(operation === "upload" ? { body: new Uint8Array(bytes).buffer } : {}),
  });
}

function mock() {
  const commands: MediaCommand[] = [];
  const storageCalls: { method: string; bucket: string; path: string }[] = [];
  const client: Parameters<typeof performPrivateMediaFile>[1] = {
    auth: { getClaims: async () => ({ data: { claims: {
      sub: sessionActor, role: "authenticated", iss: BOSS_SUPABASE_URL + "/auth/v1",
      exp: Math.floor(Date.now() / 1000) + 120,
    } }, error: null }) },
    rpc: async (_name, command) => {
      commands.push(command);
      if (command.p_action === "upload_intent") return { error: null, data: { status: "upload_pending", object_name: path, media_id: media } };
      if (command.p_action === "upload_complete") return { error: null, data: { status: "awaiting_scan", media_id: media } };
      return { error: null, data: { mime: "image/png", object_name: path, media_id: media } };
    },
    storage: { from: bucket => ({
      upload: async (path, _bytes, options) => {
        storageCalls.push({ method: "upload", bucket, path });
        assert.equal(options.upsert, false);
        return { error: null };
      },
      download: async path => {
        storageCalls.push({ method: "download", bucket, path });
        return { error: null, data: new Blob([new Uint8Array(imageBytes).buffer], { type: "image/png" }) };
      },
    }) },
  };
  return { client, commands, storageCalls };
}

test("private media validates exact photo and video formats before use", () => {
  assert.equal(validMediaBytes(imageBytes, "image/png"), true);
  assert.equal(validMediaBytes(videoBytes, "video/mp4"), true);
  assert.equal(validMediaBytes(imageBytes, "video/mp4"), false);
  assert.equal(validMediaBytes(videoBytes, "image/jpeg"), false);
  assert.equal(validMediaBytes(videoBytes.subarray(0, 12), "video/mp4"), false);
});

test("private media files reject cross-origin, invalid sessions, and disguised uploads", async () => {
  const model = mock();
  assert.equal((await performPrivateMediaFile(request("upload", { origin: "https://other.example.invalid" }), model.client, origin)).status, 403);
  assert.equal((await performPrivateMediaFile(request("upload", {}, videoBytes), model.client, origin)).status, 422);
  model.client.auth.getClaims = async () => ({ error: "unavailable", data: null });
  assert.equal((await performPrivateMediaFile(request("download"), model.client, origin)).status, 401);
  assert.deepEqual(model.commands, []);
});

test("upload binds actual bytes to the exact intent and private Storage path", async () => {
  const model = mock();
  const result = await performPrivateMediaFile(request("upload"), model.client, origin);
  assert.equal(result.status, 200);
  assert.equal(model.commands[0].p_size, imageBytes.length);
  assert.match(model.commands[0].p_sha256 ?? "", /^[a-f0-9]{64}$/);
  assert.deepEqual(model.commands[1], { p_action: "upload_complete", p_person: person, p_media: media });
  assert.deepEqual(model.storageCalls, [{ method: "upload", bucket: MEDIA_BUCKET, path }]);
  assert.equal(JSON.stringify(result).includes(path), false);
});

test("download requires an exact audited lease and safe bytes", async () => {
  const model = mock();
  const result = await performPrivateMediaFile(request("download"), model.client, origin, await fixtureScanner(imageBytes));
  assert.equal(result.status, 200);
  assert.equal("name" in result && result.name, "private-media.png");
  assert.deepEqual(model.commands[0], { p_action: "access", p_person: person, p_media: media });
  assert.deepEqual(model.storageCalls, [{ method: "download", bucket: MEDIA_BUCKET, path }]);
  model.client.rpc = async () => ({ error: null, data: { object_name: "private/other.png", mime: "image/png", media_id: media } });
  assert.equal((await performPrivateMediaFile(request("download"), model.client, origin)).status, 503);
  assert.equal(model.storageCalls.length, 1);
});

test("public-profile consent is separately recorded and cannot be treated as publish command", () => {
  const payload = new FormData();
  payload.set("action", "opt_in");
  payload.set("person", person);
  payload.set("purpose", "public_profile");
  assert.deepEqual(mediaControl(payload), { p_action: "opt_in", p_person: person, p_purpose: "public_profile" });
  payload.set("action", "publish");
  assert.equal(mediaControl(payload), null);
  payload.set("action", "withdraw");
  payload.set("purpose", "account_participation");
  assert.equal(mediaControl(payload), null);
});

test("signed listing omits internal object paths, digests and unauthorized media states", () => {
  const fields = { id: media, mime: "image/png", created_at: "2026-12-02T00:00:00Z", object_name: path, content_sha256: "private" };
  const result = projectMediaRead({ subjects: [{
    id: person, name: "Synthetic dependent", consents: ["photos_videos", "unrelated"],
    items: [{ ...fields, status: "awaiting_scan" }, { ...fields, status: "removed" }],
  }] });
  assert.deepEqual(result, [{
    id: person, name: "Synthetic dependent", consents: ["photos_videos"],
    items: [{ id: media, mime: "image/png", createdAt: "2026-12-02T00:00:00Z", status: "awaiting_scan" }],
  }]);
});

test("each category has its own opt-in and withdrawal, and a receipt must confirm the requested change", async () => {
  for (const purpose of mediaPurposes) {
    for (const action of ["opt_in", "withdraw"]) {
      const payload = new FormData();
      for (const [key, value] of Object.entries({ action, person, purpose })) payload.set(key, value);
      const command = mediaControl(payload);
      assert.ok(command);
      assert.deepEqual(command, { p_action: action, p_person: person, p_purpose: purpose });
      const { client } = mock();
      const receipt = (authorized: boolean) => async () => ({ error: null, data: { authorized } });
      client.rpc = receipt(action === "opt_in");
      assert.equal(await applyMediaControl(client, command), true);
      client.rpc = receipt(action !== "opt_in");
      assert.equal(await applyMediaControl(client, command), false);
      payload.append("purpose", "photos_videos");
      assert.equal(mediaControl(payload), null);
    }
  }
});

test("withdrawn media is absent even from a stale listing, including after a new opt-in", () => {
  const fields = { id: media, mime: "image/png", created_at: "2026-12-02T00:00:00Z" };
  const visible = (consents: string[], status: string) => projectMediaRead({ subjects: [{
    id: person, name: "Dependent", consents, items: [{ ...fields, status }],
  }] })?.[0].items.length;
  assert.equal(visible(["public_profile", "promotional_media"], "available"), 0);
  assert.equal(visible(["photos_videos"], "withdrawn"), 0);
  assert.equal(visible(["photos_videos"], "available"), 1);
});

test("redaction and permanent removal have no policy or control route", () => {
  assert.deepEqual(mediaPolicy, { redaction: null, permanentRemoval: null });
  assert.ok(Object.isFrozen(mediaPolicy));
  const payload = new FormData();
  payload.set("media", media);
  payload.set("person", person);
  for (const action of ["redact", "permanent_removal", "purge"]) {
    payload.set("action", action);
    assert.equal(mediaControl(payload), null);
  }
});

test("the scan worker requires a signed result on the exact pending media before recording a verdict", async () => {
  const scanner = await fixtureScanner(imageBytes);
  const sha256 = await fileHash(imageBytes);
  const item = { personId: person, mediaId: media, sha256, status: "awaiting_scan", mime: "image/png" } as const;
  const receipts: unknown[][] = [];
  const record = async (...values: unknown[]) => { receipts.push(values); return true; };
  assert.equal(await processMediaScan(item, record), false);
  assert.equal(await processMediaScan({ ...item, sha256: await fileHash(videoBytes) }, record, scanner), false);
  assert.equal(await processMediaScan(item, record, { ...scanner, inspect: req => scanner.inspect({ ...req, path: "sibling" }) }), false);
  assert.deepEqual(receipts, []);
  assert.equal(await processMediaScan(item, record, scanner), true);
  assert.equal(await processMediaScan(item, record, await fixtureScanner(imageBytes, "blocked")), true);
  assert.deepEqual(receipts, [[media, sha256, "clean"], [media, sha256, "blocked"]]);
  // A withdrawal during the scan invalidates the conditional result write.
  assert.equal(await processMediaScan(item, async () => false, scanner), false);
});

test("unapproved keys, replay, changed bytes and missing or blocked results never release private media", async () => {
  const { client } = mock();
  const scanner = await fixtureScanner(imageBytes);
  const replay = await scanner.inspect({ bucket: MEDIA_BUCKET, path, nonce: "stale" });
  const other = await fixtureScanner(imageBytes);
  const inputs: (Scanner | undefined)[] = [
    undefined,
    { ...scanner, inspect: other.inspect },
    { ...scanner, inspect: async () => replay },
    { ...scanner, inspect: async () => null },
    { ...scanner, inspect: async () => { throw new Error("unavailable"); } },
    await fixtureScanner(imageBytes, "blocked"),
    await fixtureScanner(imageBytes.map((b, i) => i === 20 ? 1 : b)),
  ];
  for (const input of inputs) {
    const result = await performPrivateMediaFile(request("download", { "x-scan": "clean" }), client, origin, input);
    assert.equal(result.status, 403);
    assert.equal("file" in result, false);
  }
});

test("the existing media RPC source keeps consent, withdrawal and scan audits in the state transition", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../../../supabase/migrations/20261202154010_wave2_private_media.sql", import.meta.url), "utf8");
  assert.ok(source.includes("perform boss_private.wave2_media_audit(p_person, p_person, 'media.' || p_action, p_purpose)"));
  assert.match(source, /status = 'withdrawn'\s+where person_id = p_person[^;]+returning id\s+loop\s+perform boss_private\.wave2_media_audit\(affected, p_person, 'media\.withdraw_item'/);
  assert.match(source, /status = 'awaiting_scan' and content_sha256 = p_sha256;\s+if found then\s+insert into public\.audit_events/);
  assert.ok(source.includes("perform boss_private.wave2_media_audit(p_media, p_person, 'media.access'"));
});
