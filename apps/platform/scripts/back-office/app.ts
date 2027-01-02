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
import { updateGroups, withGroups } from "../../src/lib/back-office/groups";
import { updateSponsors } from "../../src/lib/back-office/sponsors";
import { recordTestSale } from "../../src/lib/back-office/fundraising-receipts";
import { readFundraising, saveFundraising } from "./fundraising-store";
import { activePerson, type Accounts } from "./accounts";
import { canUseTrials, landing, trialPath, trialScreen } from "./trials";

export const accounts = ["coordinator", "coach", "parent", "team-admin", "school-admin", "org-admin",
  "platform-admin", "kid", "merchant", "trial-one", "trial-two", "trial-three"];
export const limit = 65536;
type Session = { person: string; csrf: string; expires: number; trialCampaign?: string };
export function initialSnapshot() {
  return { ...initialState(), postgres: null as string | null, sessions: {} as Record<string, Session> };
}
export type Snapshot = ReturnType<typeof initialSnapshot>;
export type Asset = { type: string; body: Uint8Array<ArrayBuffer> };
export type Adapter = {
  origin: string;
  revision: string;
  engageOrigin?: string;
  fundraising?: boolean;
  member?: {
    route: typeof import("../member/route").memberRoute;
    accounts: readonly string[];
    alertCoupons: typeof import("../member/preview").alertCoupons;
    onSignup: typeof import("../member/preview").sampleHistory;
    onActivity: typeof import("../../src/lib/member/deals").publishMemberDealAlerts;
  };
  settlementProof?: Promise<{ district: import("../../src/lib/back-office/books").SettlementReport }>;
  trialClock?: () => string;
  board?: typeof import("./board-route").boardRoute;
  verify: (account: string, code: string) => boolean;
  asset: (path: string) => Asset | undefined;
  load: () => Promise<{ state: Snapshot; database: () => Promise<Accounts>; save: (accountWrite?: boolean) => Promise<boolean> }>;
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
  if (form.get("action") === "fundraiser-create" && form.getAll("teamId").length > 1) {
    const ids = form.getAll("teamId");
    if (ids.some(id => typeof id !== "string" || !/^[\w-]+$/.test(id))) return null;
    form.set("teamId", ids.join(","));
  }
  if ([...form.keys()].some(k => form.getAll(k).length !== 1)) return null;
  return form;
}

function boardPath(value: string) {
  return /^\/(?:missions|(?:missions|give)\/[a-f0-9-]{36})$/.test(value);
}

function entryPath(value: unknown, board: boolean) {
  return typeof value === "string" && ((board && boardPath(value)) || trialPath(value) || /^\/team\/[\w-]+$/.test(value) || /^\/share\/[\w-]+(?:\/[\w-]+)?$/.test(value)) ? value : undefined;
}

export async function portal(request: Request, store: Adapter): Promise<Response> {
  const url = new URL(request.url);
  const headers = new Headers({
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin", "X-Robots-Tag": "noindex, nofollow, noarchive",
    "X-Portal-Revision": store.revision,
    "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" + (store.board || store.member ? "; script-src 'self'" : ""),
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
  const entry = post ? form?.get("returnTo") : url.pathname;
  // A card or fundraiser can hand off to the same signed-in member flow.
  const spanish = !!store.member && typeof entry === "string" && entry.startsWith("/es/trial/") &&
    !!trialPath(entry.slice(3));
  const returnTo = spanish ? String(entry) : store.member && typeof entry === "string" &&
    /^\/wallet(?:\/deal\/[0-9a-f-]{36})?$/.test(entry) ? entry : entryPath(entry, !!store.board);
  const campaignId = returnTo && trialPath(spanish ? returnTo.slice(3) : returnTo);
  const loginPage = async (failed = false) => {
    if (!failed && (post || url.search || (!home && !returnTo))) return stop(401);
    const trial = campaignId ? await landing(await (await store.load()).database(), campaignId) : undefined;
    if (campaignId && !trial) return stop(404);
    return html(createElement(Login, { returnTo, trial, failed }), failed ? 401 : 200);
  };
  if (action === "login") {
    if (url.search || (!accounts.includes(person) && !store.member?.accounts.includes(person)) || !store.verify(person, String(form?.get("passcode") ?? ""))) {
      return loginPage(true);
    }
  } else if (!cookie) return loginPage();

  const { state, save, database } = await store.load();
  const engine = await database();
  async function commit(location: string, session?: string, accountWrite = false) {
    if (!await save(accountWrite)) return stop(409);
    if (session !== undefined) setSession(session, session ? 3600 : 0);
    headers.set("Location", location);
    return send(null, "text/plain", 303);
  }
  if (action === "login") {
    if (!await activePerson(engine, person)) return stop();
    if (campaignId && !await landing(engine, campaignId)) return stop(404);
    for (const [key, item] of Object.entries(state.sessions)) if (item.expires <= Date.now()) delete state.sessions[key];
    delete state.sessions[cookie];
    const id = randomBytes(24).toString("base64url");
    state.sessions[id] = { person, trialCampaign: campaignId, csrf: randomBytes(24).toString("base64url"), expires: Date.now() + 3600000 };
    return commit(returnTo ?? "/", id);
  }
  const session = state.sessions[cookie];
  if (!session || session.expires <= Date.now()) return loginPage();
  if (form && form.get("csrf") !== session.csrf) return stop();
  if (action === "logout") {
    delete state.sessions[cookie];
    return commit("/", "");
  }

  const account = await activePerson(engine, session.person);
  if (!account) return stop();
  // Sweep newly available placements before signup or a change in consent.
  // Only the isolated member preview has a local TEST inbox.
  const publish = store.member?.onActivity;
  if (publish) await engine.transaction(db => publish(db, new Date().toISOString()));
  if (store.board && (boardPath(url.pathname) || (typeof action === "string" && action.startsWith("mission-")))) {
    const local = resolveOffice(directory, session.person, state, new URL("/", store.origin), session.csrf);
    if (!local || !canUseTrials(local.actor) || url.search || (post && returnTo)) return stop();
    const reply = await store.board(engine, {
      name: account.name, actor: account.id, csrf: session.csrf, role: local.office?.ctx.role,
      session: cookie, path: url.pathname, form,
    });
    if ("location" in reply) return commit(reply.location, undefined, true);
    if ("view" in reply) return html(reply.view, reply.status);
    return stop(reply.status);
  }
  if (store.member && (url.pathname === "/wallet" || url.pathname.startsWith("/wallet/") || action === "member-redeem")) {
    const access = resolveOffice(directory, session.person, state, new URL("/", store.origin), session.csrf);
    const search = url.searchParams.get("find") ?? "";
    if (url.search && (post || url.pathname !== "/wallet" || url.searchParams.size !== 1 ||
        !url.searchParams.has("find") || search.length > 80 || /[\p{Cc}\p{Cf}]/u.test(search))) return stop();
    if (!access || !canUseTrials(access.actor) || !account.choice || (post && returnTo)) return stop();
    const reply = await store.member.route(engine, account, session.csrf, url.pathname, form, search.trim());
    if (reply.status === 303) return commit(reply.location, undefined, true);
    if ("view" in reply) return html(reply.view, reply.status);
    return stop(reply.status);
  }
  const isAdminPath = url.pathname === "/trial-admin";
  const trialPost = typeof action === "string" && action.startsWith("trial-");
  const membership = url.pathname === "/membership";
  const trialRoute = Boolean(campaignId || isAdminPath || trialPost || membership);
  if (trialRoute && (url.search || (post && (!trialPost || returnTo)))) return stop();
  const before = store.fundraising && !trialRoute ? await readFundraising(engine) : undefined;
  // Only the database retains fundraising records. The session snapshot
  // carries no extra copy of entered roster, fee or receipt information.
  const workspace = before ? (form ? structuredClone(before) : before) : state;
  const result = resolveOffice(withGroups(directory, workspace), session.person, workspace,
    trialRoute ? new URL("/", store.origin) : url, session.csrf);
  if (!result) return stop();
  const { actor, office } = result;
  const participant = canUseTrials(actor);
  if (trialRoute || (participant && !office && home && !url.search)) {
    if (membership && !account.choice) return stop();
    if (!post && (isAdminPath ? office?.ctx.role !== "platform-admin" : !participant)) return stop();
    if (campaignId && !session.trialCampaign) {
      if (!await landing(engine, campaignId)) return stop(404);
      session.trialCampaign = campaignId;
      if (!await save()) return stop(409);
    }
    const reply = await trialScreen(engine, { ...actor, name: account.name }, account.id, session.csrf, session.trialCampaign, form, isAdminPath, store.member, spanish, store.trialClock?.());
    if (reply.status === 303) return commit(office && reply.location === "/" ? "/membership" : reply.location, undefined, true);
    if ("view" in reply) return html(reply.view, reply.status);
    return stop(reply.status);
  }
  if (!office) return post ? stop() : html(createElement(Account, {name: actor.name, csrf: session.csrf}));
  const { ctx } = office;
  if (store.settlementProof && ctx.page === "settlement" && ctx.role === "org-admin" && !ctx.actor.minor) {
    ctx.testReport = (await store.settlementProof).district;
  }
  if (!home) {
    if (url.pathname === "/app/messages" && ctx.page === "overview" && url.searchParams.has("campaign")) {
      return html(handoff(ctx, store.engageOrigin));
    }
    const shared = sharedScreen(office, url.pathname, !!store.member && participant && !!account.choice);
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
  if (!form) return html(await screen(office, undefined, account.choice, !!store.board, !!store.member && participant));
  if (form.get("revision") !== String(workspace.revision)) return stop(409);
  let destination = href(ctx);
  try {
    switch (ctx.page) {
      case "books": case "family": updateBooks(ctx, form); break;
      case "payouts": updateAgreement(ctx, form); break;
      case "sponsors": updateSponsors(ctx, form); break;
      case "groups": destination = updateGroups(ctx, form); break;
      case "overview":
        if (action === "record-test-sale") recordTestSale(ctx, form);
        else await updateCampaign(ctx, form);
        break;
      case "roster": case "challenges": await updateCampaign(ctx, form); break;
      default: return stop();
    }
  } catch (error) {
    const message = error instanceof Error && error.constructor === Error ? error.message : "Check your entries and try again.";
    return html(await screen(office, message, account.choice, !!store.board, !!store.member && participant), 422);
  }
  workspace.revision++;
  if (before && !await saveFundraising(engine, before, workspace)) return stop(409);
  return commit(destination, undefined, !!before);
}
