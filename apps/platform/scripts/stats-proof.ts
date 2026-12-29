// Local-only proof. The identity adapter stands in for Supabase Auth. PostgreSQL
// checks the signed pilot actor, game, roles and revisions on every call.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StatsReview } from "../src/app/app/stats/[gameId]/review";
import { changeStats } from "../src/lib/boss-stats/change";
import { projectStats, type StatsClient } from "../src/lib/boss-stats/draft";
import { uuid } from "../src/lib/coordination/input";
import { BOSS_SUPABASE_URL } from "../src/lib/env/validation";
import { syntheticClip } from "./stats-pilot";

async function exercise(game: string, actor: string, rpc: StatsClient["rpc"]) {
  assert.ok(uuid(game) && uuid(actor));
  const origin = "https://pilot.boss.invalid";
  const client = { rpc, auth: {
    getClaims: async () => ({ data: { claims: { sub: actor, iss: BOSS_SUPABASE_URL + "/auth/v1",
      role: "authenticated", exp: Math.floor(Date.now() / 1000) + 300 } }, error: null }),
    getUser: async () => ({ data: { user: { id: actor } }, error: null }),
  } };
  const send = (body: string | Buffer) => changeStats(new Request(origin + "/app/stats/" + game + "/change", {
    method: "POST", headers: { origin, host: "pilot.boss.invalid", "sec-fetch-site": "same-origin",
      "content-type": typeof body === "string" ? "application/json" : "video/mp4" },
    body: typeof body === "string" ? body : new Uint8Array(body),
  }), game, client, origin);

  const clip = await send(syntheticClip());
  assert.equal(clip.status, 200);
  assert.ok(uuid(clip.clipId));
  const load = async () => {
    const { data, error } = await rpc("boss_stats_video", { p_game_id: game,
      p_command: { action: "read", clip_id: clip.clipId } });
    assert.equal(error, null);
    const draft = projectStats(data, game);
    assert.ok(draft && draft.clipId === clip.clipId);
    return draft;
  };
  const draft = await load();
  assert.deepEqual(draft.shots.map(s => [s.at, s.points]), [[1000, 2], [2000, 3], [3000, 1]]);
  assert.equal(draft.lines[0].points, 6);
  assert.match(renderToStaticMarkup(createElement(StatsReview, { game, draft })), /scored 6 points/);
  console.log("PASS Synthetic MP4 yields a six-point draft for three scoring plays");

  const shot = draft.shots[1];
  const saved = await send(JSON.stringify({ action: "review", clip_id: draft.clipId, at_ms: shot.at,
    revision: shot.revision, roster_id: shot.rosterId, points: 2 }));
  assert.deepEqual(saved, clip);
  const reviewed = await load();
  assert.equal(reviewed.shots[1].revision, 1);
  const html = renderToStaticMarkup(createElement(StatsReview, { game, draft: reviewed }));
  assert.match(html, /scored 5 points/);
  assert.match(html, /Reviewed/);
  assert.match(html, /Game score 6 to 4/);
  assert.match(html, /jersey 12 was 3 points/);
  console.log("PASS Coach review shows five points after reload and preserves the 6 to 4 game score");
}

// Replay the local SQL transcript through the same handler as the Next route.
// Compare every command, including the digest of a fresh MP4, before returning
// the signed RPC response. No HTTP calls or Supabase credentials are needed.
async function main() {
  assert.ok(process.argv[2], "Provide the JSON output from engage_stats_render.sql");
  const steps: { command: unknown; reply: { game_id: string } }[] = JSON.parse(readFileSync(process.argv[2], "utf8"));
  assert.equal(steps.length, 5);
  const game = steps[0].reply.game_id;
  await exercise(game, crypto.randomUUID(), async (name, args) => {
    assert.equal(name, "boss_stats_video");
    assert.equal(args.p_game_id, game);
    const step = steps.shift();
    assert.ok(step);
    assert.deepEqual(args.p_command, step.command);
    assert.equal(step.reply.game_id, game);
    return { data: step.reply, error: null };
  });
  assert.equal(steps.length, 0);
  console.log("PASS Every application command matched the local PostgreSQL transcript");
}

void main();
