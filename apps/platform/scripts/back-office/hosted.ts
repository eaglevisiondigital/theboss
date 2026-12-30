import { createHash, timingSafeEqual } from "node:crypto";
import { getDeployStore, type SetOptions } from "@netlify/blobs";
import { openPortal, type Schema } from "./accounts";
import { initializeFundraising } from "./fundraising-store";
import { portal, initialSnapshot, type Snapshot } from "./app";
import verifiers from "./synthetic-verifiers.json";
import type { deployScope } from "./deploy-scope";

// Only one-way verifiers of independent random 256-bit review codes ship here.
const accounts = new Map(Object.entries(verifiers));
export function verifyAccount(account: string, code: string) {
  const digest = accounts.get(account);
  return !!digest && /^[a-zA-Z0-9_-]{43}$/.test(code) &&
    timingSafeEqual(Buffer.from(digest, "hex"), createHash("sha256").update(code).digest());
}

type SnapshotStore = {
  getWithMetadata(key: string, options: { type: "json" }): Promise<{ data: Snapshot; etag?: string } | null>;
  setJSON(key: string, state: Snapshot, options: SetOptions): Promise<{ modified: boolean }>;
};

// One disposable walkthrough snapshot per deploy. Never retry conflicts, post
// balances to a service, or fall back to a cross-deploy store.
export async function loadSnapshot(store: SnapshotStore) {
  const entry = await store.getWithMetadata("snapshot", { type: "json" });
  const state = entry === null ? initialSnapshot() : entry.data;
  return { state, async save() {
    if (entry && !entry.etag) return false;
    const changed = await store.setJSON("snapshot", state,
      entry ? { onlyIfMatch: entry.etag } : { onlyIfNew: true });
    return changed.modified;
  } };
}

type Scope = ReturnType<typeof deployScope>;
type Context = { site: { id?: string }; deploy: { id: string; context: string } };
type Files = Record<string, { type: string; base64: string }>;

// A deployment has a single copy of the whole portal, including all accounts.
// Close the request-local engine even if saving the snapshot loses an ETag race.
export function hosted(scope: Scope, files: Files, sql: Schema) {
  return async function handle(request: Request, context: Context) {
    if (new URL(request.url).origin !== scope.origin || context?.site?.id !== scope.site ||
        context.deploy?.context !== "deploy-preview" || context.deploy.id !== scope.deploy) {
      return new Response(null, { status: 421, headers: { "Cache-Control": "private, no-store" } });
    }
    let engine: ReturnType<typeof openPortal> | undefined;
    try {
      return await portal(request, {
        origin: scope.origin, fundraising: true, revision: scope.revision, verify: verifyAccount,
        asset(path) {
          const asset = files[path];
          if (asset) return { type: asset.type, body: new Uint8Array(Buffer.from(asset.base64, "base64")) };
        },
        async load() {
          const data = await loadSnapshot(getDeployStore({
            name: "back-office-demo", consistency: "strong", deployID: scope.deploy,
          }));
          const { state } = data;
          function database() {
            if (!engine) {
              const archive = state.postgres ? new Blob([Buffer.from(state.postgres, "base64")]) : undefined;
              engine = openPortal(sql, { archive }).then(async db => {
                await initializeFundraising(db, sql.fundraising);
                return db;
              });
            }
            return engine;
          }
          return { state, database, async save(accountWrite = false) {
            if (accountWrite || !state.postgres) {
              const archive = await (await database()).dumpDataDir("gzip");
              state.postgres = Buffer.from(await archive.arrayBuffer()).toString("base64");
            }
            return data.save();
          } };
        },
      });
    } finally {
      if (engine) await (await engine).close();
    }
  };
}
