import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { BOSS_SUPABASE_URL } from "../src/lib/env/validation";
import { applyMediaControl, mediaPolicy, mediaPurposes, expectedMediaPath, mediaControl, projectMediaRead, MEDIA_BUCKET, type MediaCommand } from "../src/lib/private-media/contracts";
import { performPrivateMediaFile, validMediaBytes } from "../src/lib/private-media/files";

import { processMediaScan, type RecordMediaScan } from "../src/lib/private-media/release";
import { createSyntheticMediaCopy } from "../src/lib/private-media/local-copy";
import { BLOCKED_MARKER, localScanner } from "./local-scanner";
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

// A red pixel with a private PNG text chunk. The in-memory store is independent
// of the request body. Database grants, leases and audit are exercised in SQL.
const source = new Uint8Array(Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAJHRFWHREZXNjcmlwdGlvbgBTeW50aGV0aWMgcHJpdmF0ZSBzb3VyY2U7XqpFAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==",
  "base64",
));
const reviewers = {
  redact: "00000000-0000-4000-8000-000000000404",
  erase: "00000000-0000-4000-8000-000000000405",
};

async function privateStore() {
  const { client, commands } = mock();
  const state = {
    allowed: false, digest: "", status: "empty",
    copy: null as Awaited<ReturnType<typeof createSyntheticMediaCopy>>,
  };
  const rpc = client.rpc;
  const denied = { error: { code: "PT403" }, data: null };
  client.rpc = async (name, command) => {
    const { p_action: action } = command;
    if (command.p_person !== person) return denied;
    if (action === "opt_in" || action === "withdraw") {
      if (command.p_purpose !== "photos_videos") return denied;
      state.allowed = action === "opt_in";
      if (!state.allowed && state.status !== "removed") state.status = "withdrawn";
      return { error: null, data: { authorized: state.allowed } };
    }
    if (command.p_media !== media) return denied;
    if (action === "remove") {
      state.status = "removed";
      return { error: null, data: { media_id: media, status: state.status } };
    }
    if (!state.allowed || (action === "access" && state.status !== "available")) return denied;
    if (action === "upload_intent") {
      state.digest = command.p_sha256!;
      state.status = "upload_pending";
    }
    if (action === "upload_complete") {
      if (!state.copy || state.status !== "upload_pending") return denied;
      state.status = "awaiting_scan";
    }
    return rpc(name, command);
  };
  client.storage.from = bucket => ({
    async upload(name, bytes, options) {
      if (bucket !== MEDIA_BUCKET || name !== path || state.copy || options.upsert) return { error: "denied" };
      state.copy = await createSyntheticMediaCopy(person, media, "image/png", bytes, reviewers);
      return { error: null };
    },
    async download(name) {
      const bytes = state.copy?.read(bucket, name);
      if (!state.allowed || state.status !== "available" || !bytes) return denied;
      return { error: null, data: new Blob([bytes], { type: "image/png" }) };
    },
  });
  const read = async (bucket: string, name: string) => state.copy?.read(bucket, name) ?? null;
  const record: RecordMediaScan = async (id, digest, verdict) => {
    if (id !== media || digest !== state.digest || !state.allowed || state.status !== "awaiting_scan") return false;
    state.status = verdict === "clean" ? "available" : "blocked";
    return true;
  };
  const worker = { ...await localScanner(read), record };
  const consent = (action: "opt_in" | "withdraw") =>
    applyMediaControl(client, { p_action: action, p_person: person, p_purpose: "photos_videos" });
  const download = () => performPrivateMediaFile(request("download"), client, origin, worker);
  return { state, client, commands, read, worker, consent, download };
}

test("W1-L81 only an exact clean scan releases a private upload, withdrawal survives renewed consent", async () => {
  const { state, client, worker, consent, download, commands } = await privateStore();
  assert.equal((await performPrivateMediaFile(request("upload", {}, source), client, origin, worker)).status, 403);
  assert.equal(await consent("opt_in"), true);
  assert.equal((await performPrivateMediaFile(request("upload", {}, source), client, origin, worker)).status, 200);
  assert.equal(state.status, "available");
  const result = await download();
  assert.ok("file" in result && result.file);
  assert.deepEqual(new Uint8Array(await result.file.arrayBuffer()), source);

  const copy = state.copy!;
  const approval = {
    mode: "local-synthetic", operation: "redact", reviewerId: reviewers.redact,
    personId: person, mediaId: media, sha256: state.digest, mask: { left: 0, top: 0, width: 1, height: 1 },
  } as const;
  const redact = (review?: Parameters<typeof copy.redact>[4]) =>
    copy.redact(request("download"), client, origin, worker, review);
  assert.equal(await redact(), null);
  for (const reviewerId of ["", "unverified", reviewers.erase]) {
    assert.equal(await redact({ ...approval, reviewerId }), null);
  }
  assert.equal(await redact({ ...approval, mediaId: person }), null);
  assert.equal(await redact({ ...approval, sha256: "0".repeat(64) }), null);
  const masked = await redact(approval);
  assert.ok(masked);
  assert.equal(masked.type, "image/png");
  const png = Buffer.from(await masked.arrayBuffer());
  assert.equal(png.includes("Synthetic private source"), false);
  assert.equal(png.includes("tEXt"), false);
  assert.equal(png.readUInt32BE(16), 1);
  assert.equal(png.readUInt32BE(20), 1);
  assert.deepEqual([...await sharp(png).raw().toBuffer()], [0, 0, 0]);
  assert.deepEqual(copy.read(MEDIA_BUCKET, path), source);
  assert.deepEqual(commands.map(c => c.p_action), ["upload_intent", "upload_complete", "access", "access"]);
  assert.equal(await consent("withdraw"), true);
  assert.equal((await download()).status, 403);
  assert.equal(await consent("opt_in"), true);
  assert.equal((await download()).status, 403);
  assert.equal(await redact(approval), null);
  const recordedAt = new Date(copy.audit[0].recordedAt).toISOString();
  assert.deepEqual(copy.audit, [{ mediaId: media, action: "media.redact_copy", reviewerId: reviewers.redact, recordedAt }]);
});

test("W1-L81 reviewed masking preserves only pixels outside the approved rectangle and rejects invalid regions", async () => {
  const { state, client, worker, consent } = await privateStore();
  await consent("opt_in");
  const colors = Buffer.from([255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255]);
  const input = await sharp(colors, { raw: { width: 2, height: 2, channels: 3 } }).png().toBuffer();
  await performPrivateMediaFile(request("upload", {}, new Uint8Array(input)), client, origin, worker);
  const copy = state.copy!;
  const approval = {
    mode: "local-synthetic", operation: "redact", reviewerId: reviewers.redact,
    personId: person, mediaId: media, sha256: state.digest,
    mask: { left: 1, top: 0, width: 1, height: 2 },
  } as const;
  for (const invalid of [{ left: -1 }, { top: 0.5 }, { width: 0 }, { height: 3 }]) {
    assert.equal(await copy.redact(request("download"), client, origin, worker, {
      ...approval, mask: { ...approval.mask, ...invalid },
    }), null);
  }
  assert.deepEqual(copy.audit, []);
  const masked = await copy.redact(request("download"), client, origin, worker, approval);
  assert.ok(masked);
  assert.deepEqual([...await sharp(await masked.arrayBuffer()).raw().toBuffer()],
    [255, 0, 0, 0, 0, 0, 0, 0, 255, 0, 0, 0]);
  assert.deepEqual(copy.read(MEDIA_BUCKET, path), new Uint8Array(input));
  assert.equal(copy.audit.length, 1);
});

test("W1-L81 a signed scan cannot turn an undecodable image or video into a redacted photo", async () => {
  const { state, client, worker, consent } = await privateStore();
  await consent("opt_in");
  await performPrivateMediaFile(request("upload", {}, imageBytes), client, origin, worker);
  const approval = {
    mode: "local-synthetic", operation: "redact", reviewerId: reviewers.redact,
    personId: person, mediaId: media, sha256: state.digest, mask: { left: 0, top: 0, width: 1, height: 1 },
  } as const;
  assert.equal(await state.copy!.redact(request("download"), client, origin, worker, approval), null);
  assert.deepEqual(state.copy!.audit, []);

  const video = await createSyntheticMediaCopy(person, media, "video/mp4", videoBytes, reviewers);
  assert.ok(video);
  const scanner = await localScanner(async (bucket, path) => video.read(bucket, path));
  const sha256 = await fileHash(videoBytes);
  assert.equal(await processMediaScan({ personId: person, mediaId: media, mime: "video/mp4", sha256, status: "awaiting_scan" },
    async (id, digest, verdict) => id === media && digest === sha256 && verdict === "clean", scanner), true);
  assert.equal(await video.redact(request("download"), client, origin, scanner, { ...approval, sha256 }), null);
  assert.deepEqual(video.audit, []);
});

test("W1-L81 blocked bytes, failed recording and withdrawal during scanning cannot release a file", async () => {
  for (const scenario of ["blocked", "failure", "withdrawal"]) {
    const { state, client, worker, consent, download, read } = await privateStore();
    await consent("opt_in");
    const bytes = scenario === "blocked" ? new Uint8Array([...source, ...Buffer.from(BLOCKED_MARKER)]) : source;
    if (scenario === "failure") worker.record = async () => { throw new Error("private write failed"); };
    if (scenario === "withdrawal") {
      Object.assign(worker, await localScanner(read, async () => {
        await consent("withdraw");
        return "clean";
      }));
    }
    const result = await performPrivateMediaFile(request("upload", {}, bytes), client, origin, worker);
    assert.equal(result.status, scenario === "blocked" ? 200 : 202);
    assert.equal(state.status, scenario === "blocked" ? "blocked" : scenario === "failure" ? "awaiting_scan" : "withdrawn");
    assert.equal((await download()).status, 403);
  }
});

test("W1-L81 removal closes access, only a reviewed, due and unheld synthetic copy can be erased", async () => {
  const { state, client, worker, consent, download, read } = await privateStore();
  await consent("opt_in");
  await performPrivateMediaFile(request("upload", {}, source), client, origin, worker);
  assert.equal(await applyMediaControl(client, { p_action: "remove", p_person: person, p_media: media }), true);
  assert.equal((await download()).status, 403);
  const copy = state.copy!;
  const approval = {
    mode: "local-synthetic", operation: "erase", reviewerId: reviewers.erase,
    personId: person, mediaId: media, sha256: state.digest,
  } as const;
  const policy = {
    ownerReview: "synthetic-owner", legalReview: "synthetic-legal",
    rules: { private_media: { disposition: "expire", days: 3 } }, holdCriteria: {},
  } as const;
  const record = {
    id: media, recordClass: "private_media", status: state.status, retentionStartsOn: "2026-12-20",
    deletionConditionsMet: true, legalHold: false, openHolds: [],
  } as const;
  const on = "2026-12-23";
  assert.equal(copy.erase(record, on, policy), false);
  for (const reviewerId of ["", "unverified", reviewers.redact]) {
    assert.equal(copy.erase(record, on, policy, { ...approval, reviewerId }), false);
  }
  assert.equal(copy.erase(record, on, null, approval), false);
  assert.equal(copy.erase(record, "2026-12-22", policy, approval), false);
  assert.equal(copy.erase({ ...record, status: "available" }, on, policy, approval), false);
  assert.equal(copy.erase({ ...record, legalHold: true }, on, policy, approval), false);
  assert.equal(copy.erase({ ...record, openHolds: [{ criterion: "open", since: on }] }, on, policy, approval), false);
  assert.deepEqual(await read(MEDIA_BUCKET, path), source);
  assert.equal(copy.erase(record, on, policy, approval), true);
  assert.equal(await read(MEDIA_BUCKET, path), null);
  assert.equal(copy.erase(record, on, policy, approval), false);
  const recordedAt = new Date(copy.audit[0].recordedAt).toISOString();
  assert.deepEqual(copy.audit, [{ mediaId: media, action: "media.erase_copy", reviewerId: reviewers.erase, recordedAt }]);
});
