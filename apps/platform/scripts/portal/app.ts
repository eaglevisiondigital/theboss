// Shared Web Request handler for the local adapter and the isolated PR function.
// No application backend, hosted business identities or payment adapters are used.
import { randomBytes } from "node:crypto";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { portalAccess, recordRsvp, type PortalRsvp } from "../../src/lib/portal/access";
import { advanceMerchant, merchantPage, type MerchantPreviews } from "../../src/lib/portal/merchant";
import { setFamilyGoal } from "../../src/lib/portal/bucks";
import { portalPreviewTime } from "../../src/lib/portal/fixtures";
import { changeTeamTools, getStatsCsv, initialTools, teamDirectory } from "../../src/lib/portal/team-tools";
import { attachDocument, changeRegistration, createOffering, initialBook, readDocument, value } from "../../src/lib/portal/registrations";
import { MAX_DOCUMENT_BYTES } from "../../src/lib/registration/documents";
import { Document, Login, portalScreen } from "../../src/components/portal/shell";
import { validOffer } from "../../src/components/portal/discounts";

export function initialSnapshot() {
  return {
    merchants: {} as MerchantPreviews, book: initialBook(), tools: initialTools(), responses: [] as PortalRsvp[],
    favorites: {} as Record<string, string[]>, sessions: {} as Record<string, { person: string; expires: number }>,
  };
}
export type Snapshot = ReturnType<typeof initialSnapshot>;
export type Asset = { type: string; body: Uint8Array<ArrayBuffer> };
export type Adapter = {
  origin: string;
  revision: string;
  verify: (account: string, code: string) => boolean;
  asset: (path: string) => Asset | undefined;
  load: () => Promise<{ state: Snapshot; save: () => Promise<boolean> }>;
  upload: (id: string, data: ArrayBuffer) => Promise<void>;
  download: (id: string) => Promise<ArrayBuffer | null>;
};
export const limit = MAX_DOCUMENT_BYTES + 16384;
const now = new Date(portalPreviewTime);

export async function portal(request: Request, store: Adapter): Promise<Response> {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "X-Portal-Revision": store.revision,
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'self'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  });
  function send(body: BodyInit | null, type: string, status = 200) {
    headers.set("Content-Type", type);
    return new Response(body, { status, headers });
  }
  function html(child: ReactNode, status = 200) {
    return send("<!doctype html>" + renderToStaticMarkup(createElement(Document, { children: child })),
      "text/html; charset=utf-8", status);
  }
  const stop = (status = 403) => send(status === 422 ? "Check your entries and try again. Use a sample PDF, PNG or JPEG up to 5 MB for uploads." :
    status === 409 ? "This change could not be saved. Check the form and current record." : "Unavailable.",
  "text/plain; charset=utf-8", status);
  const url = new URL(request.url);
  if (url.origin !== store.origin) return stop(421);
  const path = url.pathname;
  const post = request.method === "POST";
  if (!post && request.method !== "GET") return stop(405);
  const origin = url.origin;
  const site = request.headers.get("sec-fetch-site");
  if (post && (path !== "/" || request.headers.get("origin") !== origin || (site && site !== "same-origin"))) return stop();
  const cookie = request.headers.get("cookie")?.match(/(?:^|;\s*)bossPortal=([\w-]{32})(?:;|$)/)?.[1] ?? "";
  const setSession = (id: string, age: number) => headers.set("Set-Cookie",
    "bossPortal=" + id + "; HttpOnly; Path=/; SameSite=Strict; Max-Age=" + age + (url.protocol === "https:" ? "; Secure" : ""));
  const asset = post ? undefined : store.asset(path);
  if (asset && (!path.startsWith("/assets/") || path.endsWith(".webp"))) return send(asset.body, asset.type);
  if (!post && !cookie && path === "/" && !url.search) return html(createElement(Login));
  let data: FormData | null = null;
  if (post) {
    const type = request.headers.get("content-type") || "";
    if (!/^(application\/x-www-form-urlencoded|multipart\/form-data)(;|$)/i.test(type)) return stop(422);
    const max = type.startsWith("multipart/") ? limit : 32768;
    if (Number(request.headers.get("content-length")) > max) return stop(422);
    try {
      const raw = await request.arrayBuffer();
      if (raw.byteLength > max) return stop(422);
      data = await new Response(raw, {headers: {"Content-Type": type}}).formData();
    } catch { return stop(422); }
  }
  const action = data ? value(data, "action") : "";
  if (data && action === "login" && !store.verify(value(data, "account"), value(data, "passcode"))) {
    return html(createElement(Login, { failed: true }), 401);
  }
  if (!cookie && action !== "login") return stop(401);
  const { state, save } = await store.load();
  const { book, tools, sessions } = state;
  const directory = teamDirectory(tools);
  async function commit(location: string) {
    if (!(await save())) return stop(409);
    headers.set("Location", location);
    return send(null, "text/plain", 303);
  }
  if (data && action === "login") {
    const person = value(data, "account");
    if (!portalAccess(directory, person, now)) return stop();
    for (const [key, item] of Object.entries(sessions)) if (item.expires <= Date.now()) delete sessions[key];
    delete sessions[cookie];
    const id = randomBytes(24).toString("base64url");
    sessions[id] = { person, expires: Date.now() + 3600000 };
    setSession(id, 3600);
    return commit("/");
  }
  if (action === "logout") {
    delete sessions[cookie];
    setSession("", 0);
    return commit("/");
  }
  const session = sessions[cookie];
  const access = session && session.expires > Date.now() && portalAccess(directory, session.person, now);
  if (!access) return !post && path === "/" && !url.search ? html(createElement(Login)) : stop(401);
  if (asset) {
    if (path.includes("boss-bucks-discounts") && !access.sections.includes("Boss Bucks Discounts")) return stop();
    if (path.includes("money-board") && !access.sections.includes("Fundraising")) return stop();
    if (path.includes("boss-bucks-wallet") && !access.sections.includes("My Funds")) return stop();
    if (path.includes("family-") && (access.minor ||
        !(access.kids.length || access.teams.some(team => team.actions.includes("registration"))))) return stop();
    return send(asset.body, asset.type);
  }
  if (path.startsWith("/document/")) {
    const info = readDocument(directory, access, book, path.slice("/document/".length));
    const bytes = info && await store.download(info.id);
    if (!info || !bytes) return stop();
    headers.set("Content-Disposition", 'attachment; filename="sample.' + info.mime.split("/")[1] + '"');
    return send(bytes, info.mime);
  }
  if (path !== "/") return stop(404);
  const saved = state.favorites[access.personId] ?? [];
  const query = url.searchParams;
  const view = query.get("view");
  const merchant = view === "merchant" ? merchantPage(access, state.merchants, query) : null;
  if (view === "merchant" && !merchant) return stop();
  const screen = portalScreen({ access, query, merchant, book, tools, origin, responses: state.responses, favorites: saved });
  if (!screen) return stop();
  if (query.has("download")) {
    if (post || view !== "teams" || query.get("tab") !== "Boss Stats" || query.get("download") !== "csv") return stop();
    const csv = getStatsCsv(access, tools, query.get("team") ?? "");
    if (!csv) return stop();
    headers.set("Content-Disposition", 'attachment; filename="season-stats.csv"');
    return send(csv, "text/csv; charset=utf-8");
  }
  if (!data) return html(screen);
  if (merchant) {
    const location = advanceMerchant(merchant, state.merchants, data);
    return location ? commit(location) : stop(409);
  }
  if (action.startsWith("tool-")) {
    if ((view !== "staff" && view !== "teams") ||
        (view === "teams" && (query.get("team") ?? access.teams[0]?.id) !== value(data, "teamId")) ||
        !changeTeamTools(access, tools, data)) return stop();
  } else if (action === "rsvp") {
    const result = recordRsvp(directory, access.personId, {
      teamId: value(data, "teamId"), eventId: value(data, "eventId"),
      subjectId: value(data, "subjectId"), status: value(data, "status") as PortalRsvp["status"],
    }, now, state.responses);
    if (!result) return stop();
    state.responses = result;
  } else if (action === "goal") {
    if (view !== "fundraising") return stop();
    const updated = setFamilyGoal(access, book.ledger, value(data, "kidId"), value(data, "goal"));
    if (!updated) return stop();
    book.ledger = updated;
  } else if (action === "favorite") {
    const offer = value(data, "offer");
    if (view !== "discounts" || !access.sections.includes("Boss Bucks Discounts") || !validOffer(offer, tools)) return stop();
    state.favorites[access.personId] = saved.includes(offer) ? saved.filter(o => o !== offer) : [...saved, offer];
  } else {
    if (access.minor || view !== "registrations") return stop();
    if (action === "create") {
      if (value(data, "teamId") !== query.get("team")) return stop();
      const created = createOffering(access, book, data);
      if (!created) return stop(409);
      return commit("/?view=registrations&team=" + created.teamId);
    }
    if (query.get("form") !== value(data, "offeringId") || query.get("kid") !== value(data, "kidId")) return stop();
    if (action === "upload") {
      const upload = data.get("file");
      if (!(upload instanceof File) || upload.size > MAX_DOCUMENT_BYTES) return stop(422);
      const bytes = await upload.arrayBuffer();
      const attachment = attachDocument(directory, access, book, data, new Uint8Array(bytes), upload.type);
      if (!attachment) return stop(422);
      await store.upload(attachment.id, bytes);
    } else if (!changeRegistration(directory, access, book, data)) return stop(409);
  }
  return commit("/" + url.search);
}
