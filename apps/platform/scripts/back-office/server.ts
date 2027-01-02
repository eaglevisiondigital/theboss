// Local development only. Each run starts with empty sessions, fresh codes and synthetic fixtures.
import { createServer, type IncomingMessage } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { accounts, initialSnapshot, limit, portal } from "./app";
import { openPortal } from "./accounts";
import { schema } from "./schema";
import schedule from "./trial-schedule.fixture.json";
import { portalAssets } from "./assets";
import { openBoardDatabase } from "./board-database";
import { alertCoupons, memberAccounts, memberAssets, openMemberPortal, sampleHistory } from "../member/preview";
import { publishMemberDealAlerts } from "../../src/lib/member/deals";
import { memberRoute } from "../member/route";
import { boardRoute } from "./board-route";
import { initializeFundraising } from "./fundraising-store";

if (process.env.NODE_ENV === "production" || process.env.NETLIFY || process.env.VERCEL) {
  throw Error("This server runs only in development.");
}
const port = Number(process.env.PORT ?? 3100);
const host = process.env.CODEX_PREVIEW_HOST;
if (host && (!/^[a-z0-9.-]+$/.test(host) || !host.includes("."))) throw Error("Invalid preview host");
const allowed = new Set(["http://127.0.0.1:" + port, "http://localhost:" + port]);
if (host) allowed.add("https://" + host);
const assets = portalAssets();
const settlementMode = process.argv.includes("--settlement-proof");
if (settlementMode && host) throw Error("Use settlement review on loopback only.");
const settlementProof = settlementMode ? import("./settlement-proof").then(m => m.settlementProof()) : undefined;
const boardMode = process.argv.includes("--local-board");
const memberMode = process.argv.includes("--local-member");
if (memberMode) {
  if (host || boardMode) throw Error("Use the member review on loopback only.");
  memberAssets(assets);
}
const trialProof = process.argv.includes("--trial-proof");
if (trialProof && (host || boardMode || memberMode || !process.env.PORTAL_KEYS_DIR)) {
  throw Error("Use an isolated local trial proof with a dedicated code directory.");
}
// Only this disposable proof has a fixed schedule. The app clock, session
// expiry, hosted review and ordinary local preview keep their actual clocks.
const trialClock = trialProof ? () => schedule.start : undefined;
if (boardMode) {
  if (host) throw Error("Use the Money Board review on loopback only.");
  const file = (name: string) => readFileSync("scripts/back-office/" + name);
  const css = Buffer.concat([assets.get("/portal.css")!.body, ...["missions.css", "board.css", "board-manager.css"].map(file)]);
  assets.set("/portal.css", { type: "text/css", body: new Uint8Array(css) });
  assets.set("/board-clock.js", { type: "text/javascript", body: new Uint8Array(file("board-clock.js")) });
}
const engageOrigin = process.env.BOSS_LOCAL_UI_ORIGIN;
if (engageOrigin && !/^http:\/\/(localhost|127\.0\.0\.1):[0-9]{2,5}$/.test(engageOrigin)) throw Error("Use a local platform origin.");
const keyDir = resolve(process.env.PORTAL_KEYS_DIR ?? (memberMode ? ".next/member-review" : ".next/back-office"));
mkdirSync(keyDir, { recursive: true, mode: 0o700 });
const keyFile = resolve(keyDir, "accounts.json");
const credentials = new Map<string, string>();
for (const person of memberMode ? new Set([...accounts, ...memberAccounts]) : accounts) credentials.set(person, randomBytes(24).toString("base64url"));
// The ordinary preview keeps account data across restarts. Money Board
// sessions use a new disposable cluster, including a fresh set of accounts.
const cluster = boardMode ? openBoardDatabase() : undefined;
const sql = schema();
const dir = resolve(keyDir, "boss");
const local = cluster ? undefined : memberMode ? openMemberPortal(dir) : openPortal(sql, trialProof ? {} : { dir });
const database = (cluster ? cluster.then(pg => pg.database) : local!)
  .then(async engine => {
    await initializeFundraising(engine, sql.fundraising);
    return engine;
  });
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
    origin, engageOrigin, trialClock, settlementProof, fundraising: true, board: cluster ? boardRoute : undefined, revision: head, asset: path => assets.get(path),
    member: memberMode ? { route: memberRoute, alertCoupons, accounts: memberAccounts, onSignup: sampleHistory, onActivity: publishMemberDealAlerts } : undefined,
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
let closing = false;
void database.then(() => !closing && server.listen(port, host ? "0.0.0.0" : "127.0.0.1", () => {
  writeFileSync(keyFile, JSON.stringify(Object.fromEntries(credentials), null, 2) + "\n", { mode: 0o600, flag: trialProof ? "wx" : "w" });
  console.info("Synthetic back office ready. Test account codes are in " + keyFile);
}));

{
  const stop = () => {
    if (closing) return;
    closing = true;
    server.close(() => {
      void database.then(async () => {
        if (cluster) await (await cluster).close();
        else await (await local!).close();
      });
    });
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  server.once("error", () => {
    console.error("Could not listen on the local TEST port.");
    process.exitCode = 1;
    stop();
  });
}
