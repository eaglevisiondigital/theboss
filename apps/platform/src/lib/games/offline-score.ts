import type { GameCommand } from "./contracts";
import { gameResultMatchesCommand, parseGameCommand, projectGameResult } from "./input";
import { uuid } from "../coordination/input";

const scoreOperations = new Set([
  "game.score.set",
  "basketball.event.add",
  "soccer.event.add",
  "football.play.add",
  "volleyball.event.add",
  "diamond.play.add",
]);

const maxEntries = 200;
export const offlineActorHeader = "x-boss-offline-score-actor";

export function isOfflineScore(command: GameCommand) {
  // A dependent assist refers to a server-issued play ID, so it is available online.
  return scoreOperations.has(command.operation) && command.input.scoring_event_id === undefined;
}

type Entry = { command: GameCommand; request_id: string };
type ScoreQueue = { entries: Entry[]; stopped: boolean };
type StorageAdapter = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Lock = <T>(operation: () => T | Promise<T>) => Promise<T>;
type Transport = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export class OfflineScores {
  constructor(
    private readonly storage: StorageAdapter,
    private readonly lock: Lock,
    private readonly actor: string,
    private readonly gameId: string,
    private readonly makeId: () => string = () => crypto.randomUUID(),
  ) {}

  private get key() {
    return `boss:offline-score:v1:${this.actor}:${this.gameId}`;
  }

  read(): ScoreQueue {
    const raw = this.storage.getItem(this.key);
    if (!raw) return { entries: [], stopped: false };
    try {
      const data = JSON.parse(raw) as ScoreQueue;
      if (typeof data.stopped !== "boolean" || !Array.isArray(data.entries) || data.entries.length > maxEntries) throw new Error();
      let previous: number | undefined;
      for (const entry of data.entries) {
        const command = parseGameCommand(entry.command);
        const version = Number(command?.input.expected_version);
        if (!command || !isOfflineScore(command) || command.input.game_id !== this.gameId || !uuid(entry.request_id)
          || (previous !== undefined && version !== previous + 1)) throw new Error();
        previous = version;
      }
      return data;
    } catch {
      return { entries: [], stopped: true };
    }
  }

  private save(state: ScoreQueue) {
    if (state.entries.length || state.stopped) this.storage.setItem(this.key, JSON.stringify(state));
    else this.storage.removeItem(this.key);
  }

  enqueue(command: GameCommand) {
    return this.lock(() => {
      if (!isOfflineScore(command) || command.input.game_id !== this.gameId || !parseGameCommand(command)) return false;
      const state = this.read();
      if (state.stopped || state.entries.length >= maxEntries) return false;
      const last = state.entries.at(-1);
      const expectedVersion = last ? Number(last.command.input.expected_version) + 1 : Number(command.input.expected_version);
      if (Number(command.input.expected_version) > expectedVersion) return false;
      state.entries.push({ command: { ...command, input: { ...command.input, expected_version: expectedVersion } }, request_id: this.makeId() });
      this.save(state);
      return true;
    });
  }

  discard() {
    return this.lock(() => this.storage.removeItem(this.key));
  }

  sync(transport: Transport = fetch) {
    return this.lock(async () => {
      const state = this.read();
      let saved = 0;
      let version = 0;
      while (state.entries.length && !state.stopped) {
        const entry = state.entries[0];
        try {
          const response = await transport("/app/games/mutate", {
            method: "POST",
            credentials: "same-origin",
            cache: "no-store",
            headers: { "content-type": "application/json", [offlineActorHeader]: this.actor },
            body: JSON.stringify(entry),
          });
          if ([401, 403, 409, 422].includes(response.status)) {
            state.stopped = true;
            this.save(state);
            break;
          }
          if (!response.ok) break;
          const body = await response.json();
          const result = body?.ok === true ? projectGameResult(body.result) : null;
          const appliedVersion = Number(entry.command.input.expected_version) + 1;
          if (!result || !gameResultMatchesCommand(result, entry.command) || result.version < appliedVersion
            || (!result.replayed && result.version !== appliedVersion)) break;
          version = result.version;
          state.entries.shift();
          this.save(state);
          saved += 1;
        } catch {
          // Transport loss preserves the original request ID for idempotent retry.
          break;
        }
      }
      return { saved, version, ...state };
    });
  }
}

export function browserOfflineScores(actor: string, gameId: string) {
  if (!navigator.locks) return null;
  const key = `boss:offline-score:v1:${actor}:${gameId}`;
  return new OfflineScores(window.localStorage, async operation => await navigator.locks.request(key, operation), actor, gameId);
}
