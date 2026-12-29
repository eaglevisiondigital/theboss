import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { syntheticClip } from "../scripts/stats-pilot";
import { StatsReview } from "../src/app/app/stats/[gameId]/review";
import { parseAttendanceCommand } from "../src/lib/attendance/input";
import { performCalendarMutation } from "../src/lib/calendar/mutation";
import { performCommunicationMutation } from "../src/lib/communications/mutation";
import { performCoordinationMutation } from "../src/lib/coordination/mutation";
import { performGameMutation } from "../src/lib/games/mutation";
import { parseVolunteerCommand } from "../src/lib/volunteers/input";
import { changeStats } from "../src/lib/boss-stats/change";
import { coachReviewPath, projectStats, reviewCommand, type StatsClient } from "../src/lib/boss-stats/draft";
import { analyzeClip, readScoreboard } from "../src/lib/boss-stats/video";
import { BOSS_SUPABASE_URL } from "../src/lib/env/validation";

const game = "34010000-0000-4000-8000-000000000001";
const actor = "34010000-0000-4000-8000-000000000002";
const clip = "34010000-0000-4000-8000-000000000003";
const roster = "34010000-0000-4000-8000-000000000004";
const origin = "https://pilot.boss.invalid";
const ffmpeg = { skip: spawnSync("ffmpeg", ["-version"]).error ? "Requires local FFmpeg" : false };
const review = { action: "review", clip_id: clip, roster_id: roster, revision: 0, at_ms: 2000, points: 2 };
const shots = [
  { at_ms: 1000, jersey: "12", points: 2 }, { at_ms: 2000, jersey: "12", points: 3 },
  { at_ms: 3000, jersey: "12", points: 1 },
];

function request(body: string | Uint8Array, headers = {}) {
  return new Request(origin + "/app/stats/" + game + "/change", {
    method: "POST", headers: { origin, host: "pilot.boss.invalid", "sec-fetch-site": "same-origin",
      "content-type": typeof body === "string" ? "application/json" : "video/mp4", ...headers },
    body: typeof body === "string" ? body : new Uint8Array(body),
  });
}

function signed(rpc: StatsClient["rpc"]) {
  return { auth: {
    getClaims: async () => ({ data: { claims: { sub: actor, iss: BOSS_SUPABASE_URL + "/auth/v1",
      role: "authenticated", exp: Math.floor(Date.now() / 1000) + 120 } }, error: null }),
    getUser: async () => ({ data: { user: { id: actor } }, error: null }),
  }, rpc };
}

test("the pilot decodes changing scores and shooters from real MP4 pixels", ffmpeg, async () => {
  const command = await analyzeClip(syntheticClip(["00012", "00312", "00515", "00615"]));
  assert.deepEqual(command?.shots, [
    { at_ms: 1000, jersey: "12", points: 3 }, { at_ms: 2000, jersey: "15", points: 2 },
    { at_ms: 3000, jersey: "15", points: 1 },
  ]);
  assert.match(command?.sha256 ?? "", /^[a-f0-9]{64}$/);
  assert.equal(await analyzeClip(syntheticClip(["00012", "00412"])), null);
  assert.equal(await analyzeClip(syntheticClip(["00212", "00112"])), null);
  assert.equal(await analyzeClip(syntheticClip(["00212", "00212"])), null);
  assert.equal(await analyzeClip(syntheticClip(Array.from({ length: 61 }, (_, i) => i ? "00212" : "00012"))), null);
});

test("a signed upload checks the game first and sends only derived observations", ffmpeg, async () => {
  const calls: unknown[] = [];
  const client = signed(async (name, args) => {
    calls.push({ name, ...args });
    return { data: { game_id: game, clip_id: clip }, error: null };
  });
  const bytes = syntheticClip();
  assert.deepEqual(await changeStats(request(bytes), game, client, origin), { status: 200, clipId: clip });
  const digest = Buffer.from(await crypto.subtle.digest("SHA-256", new Uint8Array(bytes))).toString("hex");
  assert.deepEqual(calls, [
    { name: "boss_stats_video", p_game_id: game, p_command: { action: "read" } },
    { name: "boss_stats_video", p_game_id: game, p_command: { action: "upload", sha256: digest, bytes: bytes.length, shots } },
  ]);
});

test("the intake rejects invalid bytes, oversized input and JSON posing as video", async () => {
  assert.equal(readScoreboard(new Uint8Array(160 * 32 * 4)), null);
  assert.equal(readScoreboard(new Uint8Array(17)), null);
  assert.equal(await analyzeClip(new Uint8Array(32)), null);
  let reads = 0;
  const client = signed(async (_, args) => {
    assert.deepEqual(args.p_command, { action: "read" });
    reads++;
    return { data: { game_id: game }, error: null };
  });
  for (const req of [request(new Uint8Array(20)), request(new Uint8Array(20), { "content-length": "5242881" }),
    request(JSON.stringify({ action: "upload", shots }))]) {
    assert.equal((await changeStats(req, game, client, origin)).status, 422);
  }
  assert.equal(reads, 2);
});

test("origin, identity and exact game access are required before video processing", async () => {
  const denied = signed(async () => ({ data: null, error: { code: "PT403" } }));
  const bytes = new Uint8Array(20);
  const req = request(bytes);
  assert.equal((await changeStats(req, game, denied, origin)).status, 403);
  assert.equal(req.bodyUsed, false);
  assert.equal((await changeStats(request(bytes, { origin: "https://other.invalid" }), game, denied, origin)).status, 403);
  const wrong = signed(async () => ({ data: { game_id: actor }, error: null }));
  assert.equal((await changeStats(request(bytes), game, wrong, origin)).status, 503);
  wrong.auth.getUser = async () => ({ data: { user: { id: game } }, error: null });
  assert.equal((await changeStats(request(bytes), game, wrong, origin)).status, 401);
});

test("coach review is bounded, versioned and never calls a Game Center write", async () => {
  for (const invalid of [{ points: 4 }, { points: -1 }, { at_ms: 0 }, { at_ms: 60000 }, { roster_id: "x" },
    { revision: 0.5 }, { actor }, { action: "publish" }, { primary_score: 9 }]) {
    assert.equal(reviewCommand({ ...review, ...invalid }), null);
  }
  assert.deepEqual(reviewCommand({ ...review, points: 0 }), { ...review, points: 0 });
  const client = signed(async (name, args) => {
    assert.equal(name, "boss_stats_video");
    assert.deepEqual(args, { p_game_id: game, p_command: review });
    return { data: { game_id: game, clip_id: clip }, error: null };
  });
  const req = () => request(JSON.stringify(review));
  assert.equal((await changeStats(req(), game, client, origin)).clipId, clip);
  const stale = signed(async () => ({ data: null, error: { code: "PT409" } }));
  assert.equal((await changeStats(req(), game, stale, origin)).status, 409);
  const unavailable = signed(async () => { throw new Error("Stats unavailable"); });
  assert.equal((await changeStats(req(), game, unavailable, origin)).status, 503);
});

test("coach view shows corrected clip totals and keeps the live score separate", () => {
  const data = {
    game_id: game, clip_id: clip, clips: [{ id: clip, created_at: "2026-12-29T10:30:00Z" }],
    primary_score: 6, opponent_score: 4,
    roster: [{ id: roster, name: "Synthetic player", jersey: "12", internal: "omitted" }],
    shots: shots.map(s => ({ ...s, observed_points: s.points, roster_id: roster,
      points: s.points === 3 ? 2 : s.points, revision: s.points === 3 ? 1 : 0 })),
    lines: [{ roster_id: roster, points: 5, field_goals: 2, threes: 0, free_throws: 1 }], private: "omitted",
  };
  const draft = projectStats(data, game);
  assert.ok(draft);
  assert.doesNotMatch(JSON.stringify(draft), /omitted/);
  assert.equal(projectStats(data, actor), null);
  assert.equal(projectStats({ ...data, roster: [] }, game), null);
  const html = renderToStaticMarkup(createElement(StatsReview, { game, draft }));
  assert.match(html, /Game score 6 to 4/);
  assert.match(html, /Synthetic player scored 5 points/);
  assert.match(html, /jersey 12 was 3 points/);
  assert.match(html, /Reviewed/);
  assert.match(html, /Save review/);
});

for (const outage of ["absent", "failing"]) {
  test(`Engage mutations still succeed with the Stats RPC ${outage}`, async () => {
    const calls: string[] = [];
    const { auth } = signed(async () => ({ data: null, error: null }));
    const client = { auth, rpc: async (name: string, args: { p_command: unknown; p_request_id?: string }) => {
      calls.push(name);
      if (name === "boss_stats_video") {
        if (outage === "failing") throw new Error("Stats offline");
        return { data: null, error: { code: "PGRST202" } };
      }
      return { data: { game_id: game, version: 2, replayed: false, message: "Saved.",
        request_id: args.p_request_id, operation: (args.p_command as { operation: string }).operation,
        resource_type: "calendar_follow", resource_id: roster }, error: null };
    } };
    assert.equal((await changeStats(request(JSON.stringify(review)), game, client, origin)).status, 503);
    const send = (operation: string, input: object) => request(JSON.stringify({
      request_id: crypto.randomUUID(), command: { operation, input },
    }));
    const results = await Promise.all([
      performGameMutation(send("game.score.set", {
        game_id: game, expected_version: 1, primary_score: 6, opponent_score: 4,
      }), client, origin),
      performCommunicationMutation(send("message.send", { thread_id: roster, body: "Practice at five." }), client, origin),
      performCalendarMutation(send("event.follow", { event_id: game, following: true }), client, origin),
      performCoordinationMutation(send("response.set", { event_id: game, occurrence_key: "2026-12-29T18:00:00",
        person_id: actor, participant_id: roster, subject_kind: "participant", status: "attending", expected_version: 0,
      }), client, origin, "attendance", parseAttendanceCommand),
      performCoordinationMutation(send("assignment.signup", { shift_id: roster }), client, origin,
        "volunteers", parseVolunteerCommand),
    ]);
    assert.deepEqual(results.map(r => r.status), [200, 200, 200, 200, 200]);
    assert.deepEqual(calls.sort(), ["boss_attendance_mutate", "boss_calendar_mutate", "boss_communications_mutate",
      "boss_games_mutate", "boss_stats_video", "boss_volunteers_mutate"]);
  });
}

test("Game Center links only to a confirmed coach view and hides a failed or mismatched read", async () => {
  const data = {
    game_id: game, primary_score: 6, opponent_score: 4,
    clip_id: null, clips: [], shots: [], roster: [], lines: [],
  };
  const read = async (signal: AbortSignal) => {
    assert.ok(signal instanceof AbortSignal);
    return { data, error: null };
  };
  assert.equal(await coachReviewPath(game, read), "/app/stats/" + game);
  assert.equal(await coachReviewPath(actor, read), null);
  assert.equal(await coachReviewPath(game, async () => ({ data, error: { code: "PT403" } })), null);
  assert.equal(await coachReviewPath(game, async () => { throw new Error("Stats offline"); }), null);
});
