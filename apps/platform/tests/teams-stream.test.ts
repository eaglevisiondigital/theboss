import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToReadableStream } from "react-dom/server";

const team = "00000000-0000-4000-8000-000000000001";
const season = "00000000-0000-4000-8000-000000000002";
const org = "00000000-0000-4000-8000-000000000003";

// Exercise the real Teams page with a delayed season read and no external services.
test("the Engage link streams before a slow team season read settles", { timeout: 30000 }, async () => {
  const stubs = new Map([
    ["lib/auth/session.ts", "exports.requireSession = async () => ({})"],
    ["lib/admin/data.ts", `exports.loadAdminView = async () => ({ organizationId: "${org}", operations: [] })`],
    ["components/admin/console.tsx", "exports.AdminConsole = () => null"],
    ["lib/engage-parity/data.ts", `exports.loadEngageTeams = async () => [{ id: "${team}", name: "Owls" }]`],
    ["lib/stat-intelligence/data.ts", `
      const deferred = Promise.withResolvers();
      exports.loadStats = (kind, query) => {
        exports.query = { kind, ...query };
        return deferred.promise;
      };
      exports.release = () => deferred.resolve({ unavailable: true });
    `],
  ]);
  // A virtual extension keeps tsx from compiling the real server module.
  const fixtureKey = (url: string) => url.replace(/\.fixture$/, "").split("/src/").at(-1)!;
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      const result = next(specifier, context);
      if (stubs.has(fixtureKey(result.url))) return { url: result.url + ".fixture", shortCircuit: true };
      return result;
    },
    load(url, context, next) {
      const stub = stubs.get(fixtureKey(url));
      return stub ? { format: "commonjs", source: stub, shortCircuit: true } : next(url, context);
    },
  });
  try {
    const { default: TeamsPage } = await import("../src/app/app/teams/page");
    const { default: read } = await import("../src/lib/stat-intelligence/data") as unknown as {
      default: { query: unknown; release(): void };
    };
    const page = await TeamsPage({ searchParams: Promise.resolve({ stats_team: team, stats_season: season }) });
    const stream = await renderToReadableStream(createElement("html", null, createElement("body", null, page)));
    const reader = stream.pipeThrough(new TextDecoderStream()).getReader();
    const first = await reader.read();
    assert.ok(first.value?.includes(`href="/app/teams/${team}/engage"`));
    assert.deepEqual(read.query, { kind: "team_season", sport_key: "basketball", team_id: team,
      season_id: season, organization_id: org });
    read.release();
    let rest = "";
    for (let item = await reader.read(); !item.done; item = await reader.read()) rest += item.value;
    assert.match(rest, /Statistics are temporarily unavailable/);
  } finally {
    hooks.deregister();
  }
});
