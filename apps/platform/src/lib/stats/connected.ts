import { createHash, randomUUID } from "node:crypto";
import { isRecord, uuid } from "../communications/input";
import { PLATFORM_BRANCH } from "../preview-surfaces";
import { createVideoIngest } from "./r14/ingest.mjs";
import { createReviewService, type Scope, type Policy } from "./r14/review.mjs";
import { certifiedExport } from "./r14/certified-export.mjs";
import recording from "./recording.json";
import watch from "./watch.json";

// R14's post-game worker produced this run from a single synthetic MP4. The
// preview accepts only those exact bytes. No decoder runs in the web function.
const source = recording.game.sources.find(s => s.purpose === "stats")!;
const { runId } = recording;
export const digest = source.digest!;
type Command = Record<string, unknown>;
type Entry = { version: number; command: Command; actor: string; at: string };
export type Access = { actor: string; role: "scorer" | "reviewer" | "reader"; org: string;
  game: string; team: string; opponent: string; away_player: string; commands: Entry[] };
export type StatsRpc = {
  rpc(name: "r4_stats_read", args: { p_game: string }): PromiseLike<{ data: unknown; error: unknown }>;
  rpc(name: "r4_stats_append", args: { p_game: string; p_version: number; p_command: Command }):
    PromiseLike<{ data: boolean | null; error: unknown }>;
};

export function enabled() {
  return process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform" &&
    (process.env.BOSS_PLATFORM_ORIGIN === PLATFORM_BRANCH.BOSS_PLATFORM_ORIGIN ||
     (process.env.NETLIFY !== "true" && process.env.BOSS_PLATFORM_ORIGIN === "http://127.0.0.1:3100")) &&
    process.env.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF === PLATFORM_BRANCH.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF &&
    process.env.NEXT_PUBLIC_SUPABASE_URL === "https://" + PLATFORM_BRANCH.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF + ".supabase.co";
}

function check(value: unknown, code = "FORBIDDEN"): asserts value {
  if (!value) throw Object.assign(new Error(code), { code });
}

export async function access(client: StatsRpc, actor: string, game: string): Promise<Access | null> {
  if (!uuid(game)) return null;
  const { data, error } = await client.rpc("r4_stats_read", { p_game: game });
  if (error || !isRecord(data) || game !== data.game || data.actor !== actor ||
      !uuid(data.org) || !uuid(data.team) || !uuid(data.opponent) || !uuid(data.away_player) ||
      !["scorer", "reviewer", "reader"].includes(String(data.role)) || !Array.isArray(data.commands)) return null;
  check(data.commands.every((entry, i) => isRecord(entry) && entry.version === i + 1 &&
    uuid(entry.actor) && typeof entry.at === "string" && isRecord(entry.command)), "INVALID_LOG");
  return data as unknown as Access;
}

function boundGame(a: Access) {
  const scope: Scope = { schemaVersion: 1, organizationId: a.org, gameId: a.game };
  const game = { ...recording.game, ...scope, homeTeamId: a.team, awayTeamId: a.opponent,
    rosters: { home: { revision: 1, players: [] },
      away: { revision: 1, players: [{ playerId: a.away_player, name: "Synthetic away player", jerseyNumber: "1" }] } },
    sources: recording.game.sources.map(s => ({ ...s, ownerTeamId: a.team,
      locatorRef: "sha256_" + (s === source ? digest : watch.digest), digest: s === source ? digest : watch.digest })) };
  return { scope, game };
}

async function append(client: StatsRpc, a: Access, command: Command) {
  const response = await client.rpc("r4_stats_append", {
    p_game: a.game, p_version: a.commands.length, p_command: command,
  });
  check(!response.error, "WRITE_REJECTED");
  check(response.data === true, "STALE_RUN");
}

export async function attach(client: StatsRpc, a: Access, media: Uint8Array) {
  check(a.role === "scorer");
  check(!a.commands.length, "STALE_GAME");
  const { scope, game } = boundGame(a);
  const ingest = createVideoIngest({
    canAttachVideo: (actor, owner) => actor.id === a.actor && owner.teamId === a.team &&
      owner.gameId === a.game && owner.organizationId === a.org,
    getGame: () => ({ ...game, sources: game.sources.filter(s => s.purpose === "watch"),
      statsSourceId: null, gameRevision: game.gameRevision - 1 }),
    storeUpload(input) {
      check(input.digest === digest, "STATS_MEDIA_DIGEST_MISMATCH");
      return { locatorRef: "sha256_" + digest };
    },
    async saveGame() {
      await append(client, a, { action: "attach", commandId: randomUUID(), digest,
        gameId: a.game, organizationId: a.org, teamId: a.team, media: Buffer.from(media).toString("base64") });
      return true;
    },
  });
  await ingest.attachVideo({ id: a.actor }, { ...scope, expectedGameRevision: game.gameRevision - 1,
    ownerTeamId: a.team, sourceId: source.sourceId, qualifiedFixedView: true, segment: source.segment,
    upload: { mimeType: "video/mp4", bytes: media } });
  return { digest, ...scope, teamId: a.team };
}

// Each request boots a fresh R14 service from the append-only RPC log. Use
// recorded principals and times for historical commands, never caller metadata.
export function restore(a: Access) {
  const { scope, game } = boundGame(a);
  const actor = { id: a.actor };
  const [first, ...history] = a.commands;
  const initial = first?.command;
  check(initial?.action === "attach" && initial.gameId === a.game && initial.teamId === a.team &&
    initial.organizationId === a.org && initial.digest === digest, "MISSING_ATTACHMENT");
  let media: Uint8Array<ArrayBuffer> | undefined;
  if (a.role !== "reader") {
    check(typeof initial.media === "string", "MISSING_ATTACHMENT");
    media = Uint8Array.from(Buffer.from(initial.media, "base64"));
    check(createHash("sha256").update(media).digest("hex") === digest, "STATS_MEDIA_DIGEST_MISMATCH");
  }
  let replay: Entry | undefined = first;
  const scoped: Policy = (_, owner) => owner.organizationId === a.org && owner.gameId === a.game && owner.teamId === a.team;
  const service = createReviewService({
    canScorekeep: (who, owner) => scoped(who, owner) && (replay ? replay.actor === who.id :
      who.id === actor.id && (a.role === "reviewer" || a.role === "scorer")),
    canReadCertified: (who, owner) => scoped(who, owner) && who.id === a.actor && a.role === "reader",
    now: () => replay?.at ?? new Date().toISOString(),
  });
  service.startRun({ id: first.actor }, game, runId, recording.expectedFinalScore,
    recording.anchors.map(item => ({ ...item, ...scope })),
    recording.draftEvents.map(item => ({ ...item, ...scope, playerId: item.playerId ? a.away_player : null })));
  for (const row of history) {
    replay = row;
    const result = service.command({ id: row.actor }, row.command);
    check(result.revision === row.version, "INVALID_LOG");
  }
  replay = undefined;
  return {
    media,
    official: () => service.readOfficial(actor, scope),
    download: (query: URLSearchParams) => certifiedExport(service, actor, scope, query),
    state() {
      if (a.role === "reader") return { role: a.role, official: service.readOfficial(actor, scope) };
      const draft = service.readDraft(actor, scope, runId);
      return { role: a.role, draft, events: service.readEventPage(actor, scope, runId).events,
        digest, teamId: a.team };
    },
    async command(client: StatsRpc, input: unknown) {
      check(a.role === "reviewer");
      check(isRecord(input) && uuid(input.commandId) && input.organizationId === a.org &&
        input.gameId === a.game && input.runId === runId, "INVALID_CONTRACT");
      const result = service.command(actor, input);
      // R14 compares both actor and canonical command content for idempotency.
      if (!history.some(row => row.command.commandId === input.commandId)) {
        await append(client, a, input);
      }
      return result;
    },
  };
}

export function familyPlayback(a: Access) {
  check(a.role === "reader" && a.commands.at(-1)?.command.action === "certify");
  const bytes = Uint8Array.from(Buffer.from(watch.media, "base64"));
  check(createHash("sha256").update(bytes).digest("hex") === watch.digest && watch.digest !== digest,
    "STATS_MEDIA_DIGEST_MISMATCH");
  return bytes;
}
