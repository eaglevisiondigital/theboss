"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { GameCommand } from "@/lib/games/contracts";
import { GameIntent, type GameIntentOutcome } from "@/lib/games/intent";
import { browserOfflineScores, isOfflineScore, type OfflineScores } from "@/lib/games/offline-score";

type IntentContext = { blocked: boolean; pending: boolean; message: string; send: (command: GameCommand) => Promise<GameIntentOutcome>; refresh: () => void };
const GameIntentContext = createContext<IntentContext | null>(null);
export function useOptionalGameIntent() { return useContext(GameIntentContext); }
export function useGameIntent() { const context = useOptionalGameIntent(); if (!context) throw new Error("Sport controls require their game context."); return context; }

export function GameIntentProvider({ version, offline, children }: {
  version: number;
  offline?: { actor: string; gameId: string };
  children: ReactNode;
}) {
  const router = useRouter(), controller = useRef(new GameIntent(undefined, ["basketball.", "soccer.", "football.", "volleyball.", "diamond.", "tracking.", "game.score.set"]));
  const [pending, setPending] = useState(false), [message, setMessage] = useState("");
  const [connected, setConnected] = useState(true);
  const [queued, setQueued] = useState({ length: 0, stopped: false });
  const [syncing, setSyncing] = useState(false);
  const offlineQueue = useRef<OfflineScores | null>(null);
  const busy = useRef(false);
  const syncVersion = useRef(0);
  const actor = offline?.actor, gameId = offline?.gameId;
  const unconfirmed = controller.current.hasUnconfirmed();
  const waiting = controller.current.waitingFor(version) || version < syncVersion.current;
  const blocked = pending || syncing || unconfirmed || waiting || queued.stopped || (connected && queued.length > 0);

  const updateQueue = useCallback((queue: OfflineScores) => {
    const state = queue.read();
    setQueued({ length: state.entries.length, stopped: state.stopped });
  }, []);

  const sync = useCallback(async (queue = offlineQueue.current) => {
    if (!queue || busy.current || controller.current.hasUnconfirmed() || !navigator.onLine) return;
    busy.current = true;
    setSyncing(true);
    try {
      if (!queue.read().entries.length) return;
      const state = await queue.sync();
      updateQueue(queue);
      if (state.saved) {
        syncVersion.current = Math.max(syncVersion.current, state.version);
        router.refresh();
      }
      setMessage(state.stopped
        ? "Sync stopped. The current game or permissions take precedence. Review the game before discarding these pending entries."
        : state.entries.length ? "Score sync will retry when you reconnect." : state.saved ? "Offline scores synced." : "");
    } catch {
      setMessage("Offline scores could not be read. Check this browser’s storage settings.");
    } finally {
      busy.current = false;
      setSyncing(false);
    }
  }, [router, updateQueue]);

  useEffect(() => {
    function changeConnection() {
      setConnected(navigator.onLine);
      if (navigator.onLine) void sync();
    }
    function refreshQueue() {
      try {
        if (offlineQueue.current) updateQueue(offlineQueue.current);
      } catch {
        setMessage("Offline score storage is unavailable.");
      }
    }
    function start() {
      try {
        offlineQueue.current = actor && gameId ? browserOfflineScores(actor, gameId) : null;
        refreshQueue();
        changeConnection();
      } catch {
        setMessage("Offline score storage is unavailable.");
      }
    }
    const init = window.setTimeout(start, 0);
    window.addEventListener("online", changeConnection);
    window.addEventListener("offline", changeConnection);
    window.addEventListener("storage", refreshQueue);
    return () => {
      window.clearTimeout(init);
      window.removeEventListener("online", changeConnection);
      window.removeEventListener("offline", changeConnection);
      window.removeEventListener("storage", refreshQueue);
    };
  }, [actor, gameId, sync, updateQueue]);

  async function submit(command?: GameCommand): Promise<GameIntentOutcome> {
    if (busy.current) return { kind: "busy", message: "A game change is being saved." };
    const queue = offlineQueue.current;
    if (command && (!navigator.onLine || queued.length > 0)) {
      if (!queue || !isOfflineScore(command)) return { kind: "invalid", message: "This change requires a connection." };
      busy.current = true;
      setPending(true);
      try {
        if (!await queue.enqueue(command)) return { kind: "refresh", message: "The local score queue cannot accept this entry. Review the game and pending scores." };
        updateQueue(queue);
        setMessage("Score entry saved on this device.");
        return { kind: "queued", message: "Score entry saved on this device." };
      } catch {
        return { kind: "invalid", message: "Offline score storage is unavailable." };
      } finally {
        busy.current = false;
        setPending(false);
        if (navigator.onLine) void sync(queue);
      }
    }
    busy.current = true;
    setPending(true);
    setMessage("");
    try {
      const outcome = command ? await controller.current.execute(command) : await controller.current.retryUnconfirmed();
      setMessage(outcome.message);
      if (outcome.kind === "saved") router.refresh();
      return outcome;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function discard() {
    const queue = offlineQueue.current;
    if (!queue || busy.current) return;
    try {
      await queue.discard();
      updateQueue(queue);
      setMessage("Pending offline entries cleared.");
      router.refresh();
    } catch {
      setMessage("Offline score storage is unavailable.");
    }
  }

  const value: IntentContext = {
    blocked, pending, message, send: command => submit(command),
    refresh: () => { if (navigator.onLine) router.refresh(); },
  };
  return <GameIntentContext.Provider value={value}>
    <div className="basketball-intent-state">
      <p role="status" aria-live="polite">{syncing ? "Syncing offline scores..." : pending ? "Saving..." : message || (waiting ? "Waiting for the updated game..." : "")}</p>
      {!connected && offline && <p>Offline. Score entries stay on this device until you reconnect. The Game Center shows the last synced score.</p>}
      {queued.length > 0 && <p>{queued.length} pending score {queued.length === 1 ? "entry" : "entries"}</p>}
      {connected && queued.length > 0 && !queued.stopped && <button className="button button-primary" type="button" disabled={syncing || pending} onClick={() => void sync()}>Sync scores</button>}
      {queued.stopped && <div className="game-attention"><p>Review pending entries before discarding. The current game takes precedence.</p><button className="button button-outline" type="button" disabled={syncing || pending} onClick={() => void discard()}>Discard pending scores</button></div>}
      {unconfirmed && <div className="game-attention"><p>A previous game change has an unconfirmed outcome. New game entries remain closed until it is checked.</p><button className="button button-primary" type="button" disabled={pending || !connected} onClick={() => void submit()}>Retry unconfirmed change</button></div>}
      {blocked && connected && <button className="button button-outline" type="button" disabled={pending || syncing} onClick={() => router.refresh()}>Refresh game</button>}
    </div>
    <fieldset className="calendar-fieldset" disabled={blocked}>{children}</fieldset>
  </GameIntentContext.Provider>;
}
