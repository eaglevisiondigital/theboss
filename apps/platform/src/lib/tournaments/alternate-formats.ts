import type { TournamentSeed } from "./contracts";

// Local projections only. No extension of the signed single-elimination RPC.
type Seed = Pick<TournamentSeed, "seed" | "entry_id">;
export type Format =
  | { kind: "double_elimination" }
  | { kind: "consolation"; eligibility: "opening_round_losses" }
  | { kind: "multi_flight"; flights: readonly (readonly string[])[] }
  | { kind: "round_robin_finals" };

// Callers supply the current official result for each completed match. Binding
// both sides prevents carrying a stale final across an upstream correction.
export type LocalFinal = Readonly<{
  match: string;
  primary: string;
  opponent: string;
  winner: string;
  epoch: number;
}>;
type Slot = { from: string; entry: string | null };
export type FormatMatch = {
  id: string;
  primary: Slot;
  opponent: Slot;
  result: LocalFinal | null;
};
type Outcome = { win: Slot | null; loss: Slot | null };
type Title = { stage: string; winner: string | null; tied: string[] };

function seedOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) {
    const sum = 2 * order.length + 1;
    order = order.flatMap(rank => [rank, sum - rank]);
  }
  return order;
}

export function projectFormat(format: Format, seeds: readonly Seed[], finals: readonly LocalFinal[] = []) {
  if (seeds.length < 2 || seeds.length > 64) throw new Error("Expected 2 to 64 entries");
  const ordered = [...seeds].sort((a, b) => a.seed - b.seed);
  const ids = new Set(ordered.map(s => s.entry_id));
  if (ids.size !== seeds.length || ordered.some((s, i) =>
    s.seed !== i + 1 || typeof s.entry_id !== "string" || !s.entry_id.trim())) {
    throw new Error("Expected distinct entries and consecutive seeds");
  }
  const entries: Slot[] = ordered.map(s => ({ from: "seed-" + s.seed, entry: s.entry_id }));
  const pending = new Map(finals.map(f => [f.match, f]));
  if (pending.size !== finals.length) throw new Error("Multiple finals for one match");
  const matches: FormatMatch[] = [];
  const byes: { slot: string; advances: Slot }[] = [];
  const titles: Title[] = [];

  function play(id: string, a: Slot | null, b: Slot | null): Outcome {
    // A missing slot is a structural bye. A slot with an unknown entry still
    // depends on a real match and must never grant its opponent a walkover.
    if (!a || !b) {
      const win = a ?? b;
      if (win) byes.push({ slot: id, advances: win });
      return { win, loss: null };
    }
    const result = pending.get(id) ?? null;
    if (result && (!a.entry || !b.entry || result.primary !== a.entry ||
        result.opponent !== b.entry || !Number.isSafeInteger(result.epoch) || result.epoch < 1 ||
        (result.winner !== a.entry && result.winner !== b.entry))) {
      throw new Error("Unresolved, stale or invalid final for " + id);
    }
    pending.delete(id);
    matches.push({ id, primary: a, opponent: b, result });
    return {
      win: { from: "winner-" + id, entry: result?.winner ?? null },
      loss: { from: "loser-" + id, entry: !result ? null : result.winner === a.entry ? b.entry : a.entry },
    };
  }

  function round(label: string, slots: (Slot | null)[]) {
    return Array.from({ length: slots.length / 2 }, (_, i) =>
      play(label + "-" + (i + 1), slots[2 * i], slots[2 * i + 1]));
  }

  function knockout(label: string, field: Slot[]) {
    let slots: (Slot | null)[] = seedOrder(field.length).map(rank => field[rank - 1] ?? null);
    const losses: (Slot | null)[][] = [];
    while (slots.length > 1) {
      const outcomes = round(label + "-" + (losses.length + 1), slots);
      losses.push(outcomes.map(o => o.loss));
      slots = outcomes.map(o => o.win);
    }
    return { top: slots[0], losses };
  }

  function title(stage: string, slot: Slot | null) {
    titles.push({ stage, winner: slot?.entry ?? null, tied: [] });
  }

  switch (format.kind) {
    case "multi_flight": {
      // Each flight is an explicit partition. Preserve original relative seeding.
      const assigned = format.flights.flat();
      if (format.flights.length < 2 || format.flights.some(f => f.length < 2) ||
          assigned.length !== ids.size || new Set(assigned).size !== ids.size ||
          assigned.some(id => !ids.has(id))) throw new Error("Invalid flight assignment");
      format.flights.forEach((flight, i) => {
        const name = "flight-" + (i + 1);
        title(name, knockout(name, entries.filter(s => flight.includes(s.entry!))).top);
      });
      break;
    }
    case "consolation": {
      if (format.eligibility !== "opening_round_losses") throw new Error("Unknown consolation rule");
      const main = knockout("main", entries);
      const pool = main.losses[0].filter(s => s !== null);
      if (pool.length < 2) throw new Error("Need at least two opening-round losers");
      title("main", main.top);
      title("consolation", knockout("consolation", pool).top);
      break;
    }
    case "double_elimination": {
      const upper = knockout("upper", entries);
      let lower = upper.losses[0];
      for (let i = 1; i < upper.losses.length; i++) {
        const survivors = round("lower-" + (2 * i - 1), lower);
        // Cross over the next upper losers to avoid immediate rematches.
        const incoming = [...upper.losses[i]].reverse();
        lower = survivors.map((s, j) =>
          play("lower-" + (2 * i) + "-" + (j + 1), s.win, incoming[j]).win);
      }
      const final = play("final", upper.top, lower[0]);
      const reset = final.win?.entry && final.win.entry === lower[0]?.entry;
      title("championship", reset ? play("reset", upper.top, lower[0]).win : final.win);
      break;
    }
    case "round_robin_finals": {
      // Rotate all except the first entry, with a rest slot for odd fields.
      const ring: (Slot | null)[] = [...entries];
      if (ring.length % 2) ring.push(null);
      const wins = new Map([...ids].map(id => [id, 0]));
      for (let r = 1; r < ring.length; r++) {
        for (let i = 0; i < ring.length / 2; i++) {
          const a = ring[i], b = ring[ring.length - i - 1];
          if (!a || !b) continue;
          const outcome = play("pool-" + r + "-" + (i + 1), a, b);
          const winner = outcome.win?.entry;
          if (winner) wins.set(winner, wins.get(winner)! + 1);
        }
        ring.splice(1, 0, ring.pop()!);
      }
      const max = Math.max(...wins.values());
      const leaders = matches.every(m => m.result) ? [...ids].filter(id => wins.get(id) === max) : [];
      titles.push({ stage: "finals", winner: leaders.length === 1 ? leaders[0] : null,
        tied: leaders.length > 1 ? leaders : [] });
      break;
    }
    default:
      throw new Error("Unsupported local format");
  }
  if (pending.size) throw new Error("Final has no matching game");
  return { matches, byes, titles };
}
