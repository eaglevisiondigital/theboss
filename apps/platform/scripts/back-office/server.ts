// Local development only. Each run starts with empty sessions, fresh codes and synthetic fixtures.
import { createServer, type IncomingMessage } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { accounts, initialSnapshot, limit, portal } from "./app";
import { openPortal } from "./accounts";
import { schema } from "./schema";
import { portalAssets } from "./assets";

if (process.env.NODE_ENV === "production" || process.env.NETLIFY || process.env.VERCEL) {
  throw Error("This server runs only in development.");
}
const port = Number(process.env.PORT ?? 3100);
const host = process.env.CODEX_PREVIEW_HOST;
if (host && (!/^[a-z0-9.-]+$/.test(host) || !host.includes("."))) throw Error("Invalid preview host");
const allowed = new Set(["http://127.0.0.1:" + port, "http://localhost:" + port]);
if (host) allowed.add("https://" + host);
const assets = portalAssets();
const engageOrigin = process.env.BOSS_LOCAL_UI_ORIGIN;
if (engageOrigin && !/^http:\/\/(localhost|127\.0\.0\.1):[0-9]{2,5}$/.test(engageOrigin)) throw Error("Use a local platform origin.");
const keyDir = resolve(process.env.PORTAL_KEYS_DIR ?? ".next/back-office");
mkdirSync(keyDir, { recursive: true, mode: 0o700 });
const keyFile = resolve(keyDir, "accounts.json");
const credentials = new Map<string, string>();
for (const person of accounts) credentials.set(person, randomBytes(24).toString("base64url"));
// The portal identity store persists across restarts. Sessions, codes and
// simulated fundraiser activity stay scoped to this process.
const database = openPortal(schema(), { dir: resolve(keyDir, "boss") });
let snapshot = initialSnapshot();
function revision() {
  try { return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(); }
  catch { return "local"; }
}
const head = revision();
async function serve(req: IncomingMessage) {
  const origin = (host && req.headers.host === host ? "https://" : "http://") + req.headers.host;
  if (!allowed.has(origin) || !req.url?.startsWith("/") || req.url.startsWith("//")) return new Response(null, { status: 421 });
  const parts: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) return new Response(null, {status: 422});
    parts.push(chunk);
  }
  const headers = new Headers();
  for (const [key, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(key, v);
  return portal(new Request(origin + req.url, { method: req.method, headers,
    body: req.method === "POST" ? new Uint8Array(Buffer.concat(parts)) : undefined }), {
    origin, engageOrigin, revision: head, asset: path => assets.get(path),
    verify(id, passcode) {
      const code = credentials.get(id);
      return !!code && Buffer.byteLength(code) === Buffer.byteLength(passcode) &&
        timingSafeEqual(Buffer.from(code), Buffer.from(passcode));
    },
    async load() {
      const prior = snapshot;
      const state = structuredClone(prior);
      return { state, database: () => database, async save(accountWrite = false) {
        if (accountWrite) return true; // Local PostgreSQL already committed atomically.
        if (snapshot !== prior) return false;
        snapshot = state;
        return true;
      } };
    },
  });
}
const server = createServer((req, res) => {
  serve(req).then(async response => {
    const body = Buffer.from(await response.arrayBuffer());
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(body);
  }).catch(() => {
    if (!res.headersSent) res.writeHead(500);
    res.end("The preview could not complete this request.");
  });
});
void database.then(() => server.listen(port, host ? "0.0.0.0" : "127.0.0.1", () => {
  writeFileSync(keyFile, JSON.stringify(Object.fromEntries(credentials), null, 2) + "\n", { mode: 0o600 });
  console.info("Synthetic back office ready. Test account codes are in " + keyFile);
}));
