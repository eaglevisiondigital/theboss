import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { access, attach, digest, familyPlayback, restore, type Access, type StatsRpc } from "../src/lib/stats/connected";

test("R14 checks the game, upload, persisted review, certified export and independent role boundaries", async () => {
  const scorer: Access = { game: randomUUID(), org: randomUUID(), team: randomUUID(), opponent: randomUUID(),
    away_player: randomUUID(), role: "scorer", actor: randomUUID(), commands: [] };
  const reviewer: Access = { ...scorer, role: "reviewer", actor: randomUUID() };
  const reader: Access = { ...scorer, role: "reader", actor: randomUUID(), commands: [] };
  const rpc = {
    async rpc(name: string, args: { p_game: string; p_version: number; p_command: Record<string, unknown> }) {
      if (name === "r4_stats_read") return { data: scorer, error: null };
      assert.equal(name, "r4_stats_append");
      assert.equal(args.p_game, scorer.game);
      assert.equal(args.p_version, scorer.commands.length);
      scorer.commands.push({ actor: args.p_version ? reviewer.actor : scorer.actor,
        at: new Date().toISOString(), version: args.p_version + 1, command: structuredClone(args.p_command) });
      return { data: true, error: null };
    },
  } as unknown as StatsRpc;

  const recording = readFileSync(new URL("./stats-recording.mp4", import.meta.url));
  assert.equal(await access(rpc, randomUUID(), scorer.game), null);
  assert.equal(await access(rpc, scorer.actor, randomUUID()), null);
  assert.deepEqual(await access(rpc, scorer.actor, scorer.game), scorer);
  await assert.rejects(attach(rpc, reviewer, recording), { code: "FORBIDDEN" });
  await assert.rejects(attach(rpc, scorer, recording.subarray(1)), { code: "STATS_MEDIA_DIGEST_MISMATCH" });
  assert.equal(scorer.commands.length, 0);
  const result = await attach(rpc, scorer, recording);
  assert.equal(result.digest, digest);
  assert.equal(result.gameId, scorer.game);
  assert.deepEqual(restore(scorer).media, Uint8Array.from(recording));
  assert.throws(() => familyPlayback(reader), { code: "FORBIDDEN" });

  const command = async (action: string, fields: object) => {
    const input = { schemaVersion: 1, organizationId: reviewer.org, gameId: reviewer.game,
      expectedRunRevision: reviewer.commands.length, runId: "round4-synthetic", action, commandId: randomUUID(), ...fields };
    const output = await restore(reviewer).command(rpc, input);
    const before = structuredClone(reviewer.commands);
    assert.deepEqual(await restore(reviewer).command(rpc, input), output);
    assert.deepEqual(reviewer.commands, before);
    await assert.rejects(restore(reviewer).command(rpc, { ...input, commandId: randomUUID() }), { code: "STALE_RUN" });
  };
  const state = restore(reviewer).state();
  assert.equal(state.draft?.anchors.length, 11);
  assert.equal(state.events?.length, 4);
  for (const event of state.events!) {
    const eventId = event.eventId;
    if (!event.playerId) await command("correct", { eventId, expectedEventRevision: 1,
      reason: "Verified team only. Shooter unresolved.", patch: { teamOnly: true } });
    await command("confirm", { eventId, expectedEventRevision: event.playerId ? 1 : 2 });
  }
  await command("certify", { patch: { coverageReviewed: true } });
  const checkpoint = restore(reviewer).state();
  assert.equal(checkpoint.draft?.audit.length, 7);
  assert.equal(checkpoint.draft?.officialPointer?.revision, 8);
  assert.deepEqual(restore(structuredClone(reviewer)).state(), checkpoint);
  reader.commands = structuredClone(reviewer.commands);
  delete reader.commands[0].command.media;
  const read = restore(reader);
  assert.equal(read.media, undefined);
  assert.notDeepEqual(familyPlayback(reader), recording);
  assert.equal(read.state().draft, undefined);
  const official = read.official()!;
  assert.equal(official.boxScore.revision, 8);
  assert.equal(official.boxScore.certifiedAt, reviewer.commands.at(-1)!.at);
  assert.equal(official.boxScore.certifiedBy, reviewer.actor);
  assert.deepEqual(official.boxScore.rows.filter(row => row.kind === "team").map(row => row.points), [4, 1]);
  assert.equal(official.highlights.length, 3);
  assert.equal(official.boxScore.rows.find(row => row.kind === "player")?.playerId, reader.away_player);
  const query = new URLSearchParams({ runId: "round4-synthetic", revision: "8" });
  const download = read.download(query);
  assert.deepEqual(JSON.parse(download.body), official);
  assert.match(download.headers["Content-Disposition"], /attachment.*boss-stats-r8.json/);
  assert.throws(() => read.download(new URLSearchParams("revision=7")), { code: "STALE_RUN" });
  assert.throws(() => restore(scorer).download(query), { code: "FORBIDDEN" });
  assert.throws(() => restore(reviewer).download(query), { code: "FORBIDDEN" });
  await assert.rejects(read.command(rpc, reviewer.commands[1].command), { code: "FORBIDDEN" });
});
