import assert from "node:assert/strict";
import test from "node:test";
import type { GameCommand } from "../src/lib/games/contracts";
import { OfflineScores, offlineActorHeader } from "../src/lib/games/offline-score";

const actor = "a1200000-0000-4000-8000-000000000001";
const game = "a1200000-0000-4000-8000-000000000002";
const quarterPlay = (side: "primary" | "opponent", eventType: string): GameCommand => ({
  operation: "basketball.event.add",
  input: { game_id: game, expected_version: 10, event_type: eventType, side },
});

function fixture() {
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
  };
  let nextId = 100;
  const lock = async <T>(operation: () => T | Promise<T>) => operation();
  return (subject = actor) => new OfflineScores(storage, lock, subject, game, () => `a1200000-0000-4000-8000-000000000${++nextId}`);
}

test("offline quarter entries survive reload and sync in order with stable IDs", async () => {
  const queueFor = fixture(), original = queueFor();
  assert.equal(await original.enqueue(quarterPlay("primary", "made_3")), true);
  assert.equal(await original.enqueue(quarterPlay("opponent", "made_2")), true);
  assert.equal(await original.enqueue(quarterPlay("primary", "made_ft")), true);
  const recovered = queueFor();
  assert.equal(queueFor(game).read().entries.length, 0);
  assert.deepEqual(recovered.read().entries.map(entry => entry.command.input.expected_version), [10, 11, 12]);
  const ids = recovered.read().entries.map(entry => entry.request_id);

  assert.equal((await recovered.sync(async () => { throw new Error("offline"); })).saved, 0);
  assert.deepEqual(recovered.read().entries.map(entry => entry.request_id), ids);
  const seen: string[] = [];
  let primary = 0, opponent = 0;
  const synced = await recovered.sync(async (_url, init) => {
    assert.equal(new Headers(init?.headers).get(offlineActorHeader), actor);
    const entry = JSON.parse(String(init?.body));
    seen.push(entry.request_id);
    if (entry.command.input.side === "primary") primary += entry.command.input.event_type === "made_3" ? 3 : 1;
    else opponent += 2;
    return Response.json({ ok: true, result: { game_id: game, version: entry.command.input.expected_version + 1, replayed: false, message: "Saved." } });
  });
  assert.equal(synced.saved, 3);
  assert.deepEqual(seen, ids);
  assert.deepEqual([primary, opponent], [4, 2]);
  assert.equal(recovered.read().entries.length, 0);
});

test("a server conflict stops every remaining play without rebasing", async () => {
  const queue = fixture()();
  await queue.enqueue(quarterPlay("primary", "made_ft"));
  await queue.enqueue(quarterPlay("opponent", "made_2"));
  let calls = 0;
  const result = await queue.sync(async () => { calls += 1; return new Response(null, { status: 409 }); });
  assert.equal(calls, 1);
  assert.equal(result.stopped, true);
  assert.equal(result.entries.length, 2);
  assert.equal(await queue.enqueue(quarterPlay("primary", "made_3")), false);
  await queue.discard();
  assert.deepEqual(queue.read(), { entries: [], stopped: false });
});

test("a replay can confirm an applied entry before the next entry conflicts", async () => {
  const queue = fixture()();
  await queue.enqueue(quarterPlay("primary", "made_ft"));
  await queue.enqueue(quarterPlay("opponent", "made_2"));
  let calls = 0;
  const result = await queue.sync(async () => {
    calls += 1;
    if (calls === 2) return new Response(null, { status: 409 });
    return Response.json({ ok: true, result: { game_id: game, version: 12, replayed: true, message: "Saved." } });
  });
  assert.equal(result.saved, 1);
  assert.equal(result.version, 12);
  assert.equal(result.stopped, true);
  assert.equal(result.entries.length, 1);
});
