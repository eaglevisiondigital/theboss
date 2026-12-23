import { createHash, timingSafeEqual } from "node:crypto";
import { getDeployStore } from "@netlify/blobs";
import { portal, initialSnapshot, type Snapshot } from "./app";
import verifiers from "./synthetic-verifiers.json";
import type { deployScope } from "./deploy-scope";

// These are one-way verifiers of independent high-entropy preview codes.
// No live identity, privileged service key or plaintext code is bundled.
const codes = new Map(Object.entries(verifiers));
export function verifyAccount(person: string, value: string) {
  const digest = codes.get(person);
  return !!digest && value.length === 43 &&
    timingSafeEqual(Buffer.from(digest, "hex"), createHash("sha256").update(value).digest());
}

type Scope = ReturnType<typeof deployScope>;
type AssetData = Record<string, { type: string; base64: string }>;
export function hosted(scope: Scope, files: AssetData) {
  return async function handle(request: Request) {
    if (new URL(request.url).origin !== scope.origin) return new Response(null, {status: 421});
    // Only an artificial walkthrough snapshot. Never open a site-wide store.
    // Conflicts abort the simulated change and require a refresh. No retries.
    const store = () => getDeployStore({ name: "portal-demo", consistency: "strong" });
    return portal(request, {
      ...scope, verify: verifyAccount,
      asset(path) {
        const asset = files[path];
        if (asset) return {type: asset.type, body: new Uint8Array(Buffer.from(asset.base64, "base64"))};
      },
      async load() {
        const storage = store();
        const entry = await storage.getWithMetadata("snapshot", {type: "json"});
        const state: Snapshot = entry?.data ?? initialSnapshot();
        return {state, async save() {
          if (entry && !entry.etag) return false;
          const changed = await storage.setJSON("snapshot", state,
            entry ? {onlyIfMatch: entry.etag} : {onlyIfNew: true});
          return changed.modified;
        }};
      },
      async upload(id, bytes) {
        const result = await store().set("files/" + id, bytes, {onlyIfNew: true});
        if (!result.modified) throw Error("The sample attachment could not be saved.");
      },
      async download(id) {
        return store().get("files/" + id, {type:"arrayBuffer"});
      },
    });
  };
}
