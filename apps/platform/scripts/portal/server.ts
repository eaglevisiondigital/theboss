// Development-only HTTP adapter. Deliberately outside Next routes and all Netlify builds.
// One process owns the disposable fixture data. Mutations commit synchronously after
// the entire request has been read. No session, upload or balance survives a restart.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { portalAccess, recordRsvp, type PortalRsvp } from "../../src/lib/portal/access";
import { setFamilyGoal } from "../../src/lib/portal/bucks";
import { portalFixtures as directory, portalPreviewTime } from "../../src/lib/portal/fixtures";
import { attachDocument, changeRegistration, createOffering, initialBook, readDocument, value } from "../../src/lib/portal/registrations";
import { MAX_DOCUMENT_BYTES } from "../../src/lib/registration/documents";
import { Document, Login, portalScreen } from "../../src/components/portal/shell";
import { offerIds } from "../../src/components/portal/discounts";

if (process.env.NODE_ENV === "production" || process.env.NETLIFY || process.env.VERCEL) {
  throw Error("This server runs only in development.");
}
const port = Number(process.env.PORT ?? 3000);
const host = process.env.CODEX_PREVIEW_HOST;
if (host && (!/^[a-z0-9.-]+$/.test(host) || !host.includes("."))) throw Error("Invalid preview host");
const local = "http://127.0.0.1:" + port;
const allowed = new Set([local, "http://localhost:" + port]);
if (host) allowed.add("https://" + host);
const root = resolve("scripts/portal");
const assets = new Map<string, { type: string; body: Buffer }>();
function asset(path: string, file: string, type: string) {
  assets.set(path, { type, body: readFileSync(file) });
}
asset("/brand/boss-plus-approved.png", "public/brand/boss-plus-approved.png", "image/png");
for (const weight of [400, 500, 800, 900]) {
  const name = "/inter-" + weight + ".woff2";
  asset(name, "public/money-board" + name, "font/woff2");
}
for (const file of ["family-hub-approved.png", "boss-bucks-wallet-approved.png", "boss-bucks-discounts.jpeg", "hero-team-single-b.webp"]) {
  const path = "/assets/" + file;
  asset(path, root + path, "image/" + file.split(".").pop());
}
assets.set("/portal.css", { type: "text/css", body: Buffer.concat(["portal", "discounts", "funds"]
  .map(name => readFileSync(root + "/" + name + ".css"))) });

const token = () => randomBytes(24).toString("base64url");
const keyDir = resolve(process.env.PORTAL_KEYS_DIR ?? ".next/portal-preview");
mkdirSync(keyDir, { recursive: true, mode: 0o700 });
const keyFile = resolve(keyDir, "accounts.json");
const accounts = directory.people.filter(p => p.active && p.id !== "serving");
const credentials = new Map<string, string>();
for (const { id } of accounts) credentials.set(id, token());
const sessions = new Map<string, { person: string; expires: number }>();
const book = initialBook();
const files = new Map<string, Buffer>();
const favorites = new Map<string, string[]>();
let responses: PortalRsvp[] = [];
const now = new Date(portalPreviewTime);

async function body(req: IncomingMessage, origin: string): Promise<FormData | null> {
  const type = req.headers["content-type"] ?? "";
  if (!/^(application\/x-www-form-urlencoded|multipart\/form-data)(;|$)/i.test(type)) return null;
  const max = type.startsWith("multipart/") ? MAX_DOCUMENT_BYTES + 16384 : 32768;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > max) return null;
    chunks.push(chunk);
  }
  try {
    return await new Request(origin, { method: "POST", headers: { "content-type": type },
      body: new Uint8Array(Buffer.concat(chunks)) }).formData();
  } catch { return null; }
}

function html(res: ServerResponse, child: ReactNode, status = 200) {
  const markup = renderToStaticMarkup(createElement(Document, { children: child }));
  res.writeHead(status, { "Content-Type": "text/html; charset=utf-8" });
  res.end("<!doctype html>" + markup);
}

async function serve(req: IncomingMessage, res: ServerResponse) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("Content-Security-Policy", "default-src 'none'; img-src 'self'; style-src 'self'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
  const stop = (status = 403) => {
    res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(status === 422 ? "Check your entries and try again. Use a sample PDF, PNG or JPEG up to 5 MB for uploads." :
      status === 409 ? "This change could not be saved. Check the form and current record." : "Unavailable.");
  };
  const redirect = (location: string) => { res.writeHead(303, { Location: location }); res.end(); };
  const remote = !!host && req.headers.host === host;
  const origin = (remote ? "https://" : "http://") + req.headers.host;
  if (!allowed.has(origin) || !req.url?.startsWith("/") || req.url.startsWith("//")) return stop(421);
  const url = new URL(req.url, origin);
  if (url.origin !== origin) return stop();
  const path = url.pathname;
  const cookie = req.headers.cookie?.match(/(?:^|;\s*)bossPortal=([\w-]{32})(?:;|$)/)?.[1] ?? "";
  const setSession = (id: string, age: number) => res.setHeader("Set-Cookie",
    "bossPortal=" + id + "; HttpOnly; Path=/; SameSite=Strict; Max-Age=" + age + (remote ? "; Secure" : ""));
  const post = req.method === "POST";
  if (!post && req.method !== "GET") return stop(405);
  if (post && (path !== "/" || req.headers.origin !== origin ||
      (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin"))) return stop();
  const data = post ? await body(req, origin) : null;
  if (post && !data) return stop(422);
  const action = data ? value(data, "action") : "";
  if (data && action === "login") {
    const person = value(data, "account");
    const code = credentials.get(person);
    const candidate = Buffer.from(value(data, "passcode"));
    if (!code || candidate.length !== code.length || !timingSafeEqual(Buffer.from(code), candidate)) {
      return html(res, createElement(Login, { failed: true }), 401);
    }
    for (const [key, item] of sessions) if (item.expires <= Date.now()) sessions.delete(key);
    sessions.delete(cookie);
    const id = token();
    sessions.set(id, { person, expires: Date.now() + 3600000 });
    setSession(id, 3600);
    return redirect("/");
  }
  if (action === "logout") {
    sessions.delete(cookie);
    setSession("", 0);
    return redirect("/");
  }
  const session = sessions.get(cookie);
  const access = session && session.expires > Date.now() && portalAccess(directory, session.person, now);
  const file = assets.get(path);
  if (file && !post) {
    if (path.startsWith("/assets/boss-bucks-discounts") && (!access || !access.sections.includes("Boss Bucks Discounts"))) return stop();
    if (path.startsWith("/assets/boss-bucks-wallet") && (!access || !access.sections.includes("My Funds"))) return stop();
    if (path.startsWith("/assets/family-") && (!access || access.minor ||
        !(access.kids.length || access.teams.some(team => team.actions.includes("registration"))))) return stop();
    res.writeHead(200, { "Content-Type": file.type });
    return res.end(file.body);
  }
  if (!access) return !post && path === "/" && !url.search ? html(res, createElement(Login)) : stop(401);
  if (path.startsWith("/document/")) {
    const info = readDocument(directory, access, book, path.slice("/document/".length));
    const bytes = info && files.get(info.id);
    if (!info || !bytes) return stop();
    res.writeHead(200, { "Content-Type": info.mime,
      "Content-Disposition": 'attachment; filename="sample.' + info.mime.split("/")[1] + '"' });
    return res.end(bytes);
  }
  if (path !== "/") return stop(404);
  const saved = favorites.get(access.personId) ?? [];
  const query = url.searchParams;
  const screen = portalScreen({ access, query, book, responses, favorites: saved });
  if (!screen) return stop();
  if (!data) return html(res, screen);
  if (action === "rsvp") {
    const result = recordRsvp(directory, access.personId, {
      teamId: value(data, "teamId"), eventId: value(data, "eventId"),
      subjectId: value(data, "subjectId"), status: value(data, "status") as PortalRsvp["status"],
    }, now, responses);
    if (!result) return stop();
    responses = result;
  } else if (action === "goal") {
    if (query.get("view") !== "fundraising") return stop();
    const updated = setFamilyGoal(access, book.ledger, value(data, "kidId"), value(data, "goal"));
    if (!updated) return stop();
    book.ledger = updated;
  } else if (action === "favorite") {
    const offer = value(data, "offer");
    if (!access.sections.includes("Boss Bucks Discounts") || !offerIds.includes(offer)) return stop();
    favorites.set(access.personId, saved.includes(offer) ? saved.filter(o => o !== offer) : [...saved, offer]);
  } else {
    if (access.minor || query.get("view") !== "registrations") return stop();
    if (action === "create") {
      if (value(data, "teamId") !== query.get("team")) return stop();
      const created = createOffering(access, book, data);
      if (!created) return stop(409);
      return redirect("/?view=registrations&team=" + created.teamId);
    }
    if (query.get("form") !== value(data, "offeringId") || query.get("kid") !== value(data, "kidId")) return stop();
    if (action === "upload") {
      const upload = data.get("file");
      if (!(upload instanceof File) || upload.size > MAX_DOCUMENT_BYTES) return stop(422);
      const bytes = Buffer.from(await upload.arrayBuffer());
      const attachment = attachDocument(directory, access, book, data, bytes, upload.type);
      if (!attachment) return stop(422);
      files.set(attachment.id, bytes);
    } else if (!changeRegistration(directory, access, book, data)) return stop(409);
  }
  return redirect("/" + url.search);
}

const server = createServer((req, res) => {
  serve(req, res).catch(() => {
    if (!res.headersSent) res.writeHead(500);
    res.end("The preview could not complete this request.");
  });
});
server.listen(port, host ? "0.0.0.0" : "127.0.0.1", () => {
  writeFileSync(keyFile, JSON.stringify(Object.fromEntries(credentials), null, 2) + "\n", { mode: 0o600 });
  console.info("Synthetic portal ready. Test account codes are in " + keyFile);
});
