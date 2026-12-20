import test from "node:test";
import assert from "node:assert/strict";
import { projectFormat, type Format, type FormatMatch, type LocalFinal } from "../src/lib/tournaments/alternate-formats";
import { parseTournamentCommand } from "../src/lib/tournaments/input";

const seeds = (n: number) => Array.from({ length: n }, (_, i) => ({ seed: i + 1, entry_id: "team-" + (i + 1) }));
const double = { kind: "double_elimination" } as const;
const pool = { kind: "round_robin_finals" } as const;
const consolation = { kind: "consolation", eligibility: "opening_round_losses" } as const;

function result(m: FormatMatch, upset = false): LocalFinal {
  const primary = m.primary.entry, opponent = m.opponent.entry;
  assert.ok(primary && opponent && primary !== opponent);
  return { match: m.id, primary, opponent, winner: upset ? opponent : primary, epoch: 1 };
}

function finish(format: Format, count: number, upset: (id: string) => boolean) {
  const finals: LocalFinal[] = [];
  for (let i = 0; i < 20; i++) {
    const state = projectFormat(format, seeds(count), finals);
    const remaining = state.matches.filter(m => !m.result);
    if (!remaining.length) return state;
    const ready = remaining.filter(m => m.primary.entry && m.opponent.entry);
    assert.ok(ready.length, "unresolvable game");
    for (const m of ready) finals.push(result(m, upset(m.id)));
  }
  throw new Error("Tournament stalled");
}

test("double elimination gives each non-champion exactly two losses, including reset finals and byes", () => {
  for (let n = 2; n <= 64; n++) {
    for (const reset of [true, false]) {
      const state = finish(double, n, id => id === "final" ? reset : id.endsWith("1"));
      assert.equal(state.matches.length, 2 * n - (reset ? 1 : 2));
      const losses = new Map<string, number>();
      for (const { result: r } of state.matches) {
        assert.ok(r);
        const lost = r.winner === r.primary ? r.opponent : r.primary;
        losses.set(lost, (losses.get(lost) ?? 0) + 1);
      }
      for (const { entry_id } of seeds(n)) {
        assert.equal(losses.get(entry_id) ?? 0, entry_id === state.titles[0].winner ? Number(reset) : 2);
      }
    }
  }
});

test("unresolved winners stay unresolved and a bye creates no game", () => {
  const bracket = projectFormat(double, seeds(3).reverse());
  assert.deepEqual(bracket, projectFormat(double, seeds(3)));
  assert.equal(bracket.matches.length, 4);
  assert.equal(bracket.matches.filter(m => m.primary.entry && m.opponent.entry).length, 1);
  assert.equal(bracket.byes[0].advances.entry, "team-1");
  assert.equal(bracket.titles[0].winner, null);
  assert.equal(bracket.matches.some(m => m.id === "reset"), false);
});

test("consolation accepts only opening losers, even with byes", () => {
  assert.throws(() => projectFormat(consolation, seeds(5)));
  for (const n of [4, 6, 7, 8, 10, 31, 64]) {
    const bracket = finish(consolation, n, () => false);
    const losers = bracket.matches.filter(m => m.id.startsWith("main-1-")).map(m => m.opponent.entry);
    const second = bracket.matches.filter(m => m.id.startsWith("consolation-"));
    assert.equal(second.length, losers.length - 1);
    assert.ok(second.every(m => losers.includes(m.primary.entry) && losers.includes(m.opponent.entry)));
    assert.ok(losers.includes(bracket.titles[1].winner));
    assert.equal(bracket.titles[0].winner, "team-1");
  }
});

test("each explicit flight has its own champion and no crossover", () => {
  const flights = [["team-4", "team-1"], ["team-5", "team-2", "team-3"]];
  const state = finish({ kind: "multi_flight", flights }, 5, () => false);
  assert.deepEqual(state.titles.map(t => t.winner), ["team-1", "team-2"]);
  assert.equal(state.matches.length, 3);
  for (const m of state.matches) {
    assert.ok(flights.some(f => f.includes(m.result!.primary) && f.includes(m.result!.opponent)));
  }
  for (const bad of [[flights[0]], [flights[0], ["team-1", "team-2", "team-3"]], [flights[0], ["x", "team-2", "team-3"]]]) {
    assert.throws(() => projectFormat({ kind: "multi_flight", flights: bad }, seeds(5)));
  }
});

test("round robin pairs every entry once per opponent and at most once per round", () => {
  for (let n = 2; n <= 64; n++) {
    const field = seeds(n);
    const state = projectFormat(pool, field);
    const pairs = new Set<string>(), appearances = new Set<string>();
    for (const m of state.matches) {
      const pair = [m.primary.entry!, m.opponent.entry!].sort();
      pairs.add(pair.join("/"));
      for (const entry of pair) appearances.add(m.id.split("-")[1] + "/" + entry);
    }
    assert.equal(pairs.size, n * (n - 1) / 2);
    assert.equal(appearances.size, n * (n - 1));
    assert.equal(state.matches.length, pairs.size);
    const results = state.matches.map(m => result(m, m.opponent.entry === "team-1"));
    assert.equal(projectFormat(pool, field, results).titles[0].winner, "team-1");
  }
});

test("round robin never resolves a tied or unfinished pool by seed", () => {
  const state = projectFormat(pool, seeds(3));
  const beats = new Map([["team-1", "team-2"], ["team-2", "team-3"], ["team-3", "team-1"]]);
  const results = state.matches.map(m => result(m, beats.get(m.primary.entry!) !== m.opponent.entry));
  assert.deepEqual(projectFormat(pool, seeds(3), results).titles[0], {
    stage: "finals", winner: null, tied: [...beats.keys()],
  });
  assert.equal(projectFormat(pool, seeds(3), results.slice(1)).titles[0].winner, null);
});

test("refuse duplicate, unresolved, invalid or stale official results", () => {
  const finals = finish(double, 4, () => false).matches.map(m => m.result!);
  const first = finals[0];
  for (const invalid of [[first, first], [finals[2]], [{ ...first, winner: "outsider" }],
    [{ ...first, epoch: 0 }], [{ ...first, match: "unknown" }],
    [{ ...first, winner: first.opponent, epoch: 2 }, ...finals.slice(1)]]) {
    assert.throws(() => projectFormat(double, seeds(4), invalid));
  }
  assert.equal(projectFormat(double, seeds(4), [{ ...first, winner: first.opponent, epoch: 2 }])
    .matches[2].primary.entry, first.opponent);
});

test("bound the seed list and keep alternate types out of signed commands", () => {
  const id = "10000000-0000-0000-0000-000000000001";
  for (const field of [seeds(1), seeds(65), [seeds(2)[0], seeds(2)[0]], [seeds(3)[0], seeds(3)[2]]]) {
    assert.throws(() => projectFormat(double, field));
  }
  assert.equal(parseTournamentCommand({ action: "bracket.create", request_id: id,
    input: { edition_id: id, name: "Cup", bracket_size: 8, bracket_type: double.kind } }), null);
});
