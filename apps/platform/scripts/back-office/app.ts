import { randomBytes } from "node:crypto";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Account, Document, Login, handoff, screen, sharedScreen } from "../../src/components/back-office/shell";
import { href } from "../../src/components/back-office/common";
import { directory, initialState } from "../../src/lib/back-office/fixtures";
import { resolveOffice } from "../../src/lib/back-office/access";
import { updateBooks } from "../../src/lib/back-office/books";
import { updateAgreement, payoutRows } from "../../src/lib/back-office/agreements";
import { earningsRows, rosterRows, updateCampaign } from "../../src/lib/back-office/campaign";

export const accounts = ["coordinator", "coach", "parent", "team-admin", "school-admin", "org-admin",
  "platform-admin", "kid", "merchant"];
export const limit = 65536;
type Session = { person: string; csrf: string; expires: number };
export function initialSnapshot() {
  return { ...initialState(), sessions: {} as Record<string, Session> };
}
export type Snapshot = ReturnType<typeof initialSnapshot>;
export type Asset = { type: string; body: Uint8Array<ArrayBuffer> };
export type Adapter = {
  origin: string;
  revision: string;
  engageOrigin?: string;
  verify: (account: string, code: string) => boolean;
  asset: (path: string) => Asset | undefined;
  load: () => Promise<{ state: Snapshot; save: () => Promise<boolean> }>;
};

export function csv(rows: (string | number)[][]) {
  function cell(value: string | number) {
    const text = String(value).replaceAll("\u2014", "-");
    const prefix = typeof value === "string" && /^\s*[=+@\-\t\r\n]/u.test(text) ? "'" : "";
    return '"' + prefix + text.replaceAll('"', '""') + '"';
  }
  return rows.map(row => row.map(cell).join(",")).join("\r\n") + "\r\n";
}

async function fields(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (!/^(application\/x-www-form-urlencoded|multipart\/form-data)(;|$)/i.test(type) ||
      Number(request.headers.get("content-length")) > limit || !request.body) return null;
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const form = await new Response(Buffer.concat(chunks), {headers: {"Content-Type": type}}).formData();
  if ([...form.keys()].some(k => form.getAll(k).length !== 1)) return null;
  return form;
}

function sharePath(value: unknown) {
  return typeof value === "string" && /^\/share\/[\w-]+(?:\/[\w-]+)?$/.test(value) ? value : undefined;
}

export async function portal(request: Request, store: Adapter): Promise<Response> {
  const url = new URL(request.url);
  const headers = new Headers({
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin", "X-Robots-Tag": "noindex, nofollow, noarchive",
    "X-Portal-Revision": store.revision,
    "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  });
  function send(body: BodyInit | null, type: string, status = 200) {
    headers.set("Content-Type", type);
    return new Response(body, { status, headers });
  }
  function html(child: ReactNode, status = 200) {
    return send("<!doctype html>" + renderToStaticMarkup(createElement(Document, { children: child })),
      "text/html; charset=utf-8", status);
  }
  const stop = (status = 403) => send(status === 409 ? "The records changed. Reload and try again." :
    "Unavailable.", "text/plain; charset=utf-8", status);
  if (url.origin !== store.origin) return stop(421);
  const post = request.method === "POST";
  const home = url.pathname === "/";
  if (!post && request.method !== "GET") return stop(405);
  const site = request.headers.get("sec-fetch-site");
  if (post && (!home || request.headers.get("origin") !== store.origin || (site && site !== "same-origin"))) return stop();
  const asset = !post && store.asset(url.pathname);
  if (asset) return send(asset.body, asset.type);

  const cookie = request.headers.get("cookie")?.match(/(?:^|;\s*)bossOffice=([\w-]{32})(?:;|$)/)?.[1] ?? "";
  function setSession(id: string, age: number) {
    headers.set("Set-Cookie", "bossOffice=" + id + "; HttpOnly; Path=/; SameSite=Strict; Max-Age=" + age +
      (url.protocol === "https:" ? "; Secure" : ""));
  }
  const form = post ? await fields(request).catch(() => null) : null;
  if (post && !form) return stop(422);
  const action = form?.get("action");
  const person = String(form?.get("account") ?? "");
  const returnTo = sharePath(post ? form?.get("returnTo") : url.pathname);
  const loginPage = () => !post && ((home && !url.search) || returnTo) ?
    html(createElement(Login, { returnTo })) : stop(401);
  if (action === "login") {
    if (url.search || !accounts.includes(person) || !store.verify(person, String(form?.get("passcode") ?? ""))) {
      return html(createElement(Login, { failed: true, returnTo }), 401);
    }
  } else if (!cookie) return loginPage();

  const { state, save } = await store.load();
  async function commit(location: string, session?: string) {
    if (!await save()) return stop(409);
    if (session !== undefined) setSession(session, session ? 3600 : 0);
    headers.set("Location", location);
    return send(null, "text/plain", 303);
  }
  if (action === "login") {
    for (const [key, item] of Object.entries(state.sessions)) if (item.expires <= Date.now()) delete state.sessions[key];
    delete state.sessions[cookie];
    const id = randomBytes(24).toString("base64url");
    state.sessions[id] = { person, csrf: randomBytes(24).toString("base64url"), expires: Date.now() + 3600000 };
    return commit(returnTo ?? "/", id);
  }
  const session = state.sessions[cookie];
  if (!session || session.expires <= Date.now()) return loginPage();
  if (form && form.get("csrf") !== session.csrf) return stop();
  if (action === "logout") {
    delete state.sessions[cookie];
    return commit("/", "");
  }

  const result = resolveOffice(directory, session.person, state, url, session.csrf);
  if (!result) return stop();
  const { actor, office } = result;
  if (!office) return post ? stop() : html(createElement(Account, {name: actor.name, csrf: session.csrf}));
  const { ctx } = office;
  if (!home) {
    if (url.pathname === "/app/messages" && ctx.page === "overview" && url.searchParams.has("campaign")) {
      return html(handoff(ctx, store.engageOrigin));
    }
    const shared = sharedScreen(office, url.pathname);
    return shared ? html(shared) : stop();
  }
  if (url.searchParams.has("export")) {
    const kind = url.searchParams.get("export");
    const project = kind === "earnings" && ctx.page === "overview" ? earningsRows :
      kind === "roster" && ctx.page === "roster" ? rosterRows :
      kind === "payouts" && ctx.page === "payouts" ? payoutRows : null;
    if (post || !project) return stop();
    headers.set("Content-Disposition", 'attachment; filename="' + kind + '.csv"');
    return send(csv(project(ctx)), "text/csv; charset=utf-8");
  }
  if (!form) return html(await screen(office));
  if (form.get("revision") !== String(state.revision)) return stop(409);
  try {
    switch (ctx.page) {
      case "books": case "family": updateBooks(ctx, form); break;
      case "payouts": updateAgreement(ctx, form); break;
      case "overview": case "roster": case "challenges": await updateCampaign(ctx, form); break;
      default: return stop();
    }
  } catch (error) {
    const message = error instanceof Error && error.constructor === Error ? error.message : "Check your entries and try again.";
    return html(await screen(office, message), 422);
  }
  state.revision++;
  return commit(href(ctx));
}
