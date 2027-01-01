// Opt-in native PostgreSQL 17 proof. Each action commits or rolls back its
// own transaction so that competing carts and later reviews see durable state.
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { cart, pending, readBoard, type CartAction, type FixtureOutcome } from "../../src/lib/back-office/board-checkout";
import type { Db } from "../../src/lib/trials/database";
import { personId } from "../../src/lib/trials/identity";
import { initialSnapshot, portal, type Adapter } from "./app";
import { boardRoute } from "./board-route";
import { openBoardDatabase, sponsor } from "./board-database";
import { acceptTerms, createMission, missionList, payoutStep, receipts, recordFixture, review, runs, type Review } from "./mission-data";

const coordinator = personId("coordinator");
const admin = personId("platform-admin");
let engine: Awaited<ReturnType<typeof openBoardDatabase>>;
before(async () => { engine = await openBoardDatabase(); });
after(async () => { await engine?.close(); });
function transaction<T>(work: (db: Db) => Promise<T>) {
  return engine.database.transaction(work);
}

function intake(reference: string, fields: Record<string, string> = {}) {
  const form = new FormData();
  const endsOn = new Date(Date.now() + 40 * 86_400_000).toISOString().slice(0, 10);
  for (const [key, value] of Object.entries({
    type: "missions-trip", name: "Blair in Belize", individual: "Blair West", destination: "Belize", endsOn,
    why: "I am volunteering to open a school library.", purpose: "Library equipment and books",
    goal: "2500", tileCount: "12", start: "10", increment: "10", holdMinutes: "9",
    agreement: reference, platformPercent: "10", processingPercent: "3.5", ...fields,
  })) form.set(key, value);
  return form;
}

function locked<T>(id: string, work: (db: Db, board: Review) => Promise<T>) {
  return transaction(async db => {
    const board = await review(db, id, true);
    assert.ok(board);
    return work(db, board);
  });
}
function accept(id: string, actor = admin) {
  return locked(id, (db, board) => acceptTerms(db, board, actor));
}
async function mission(reference: string, fields?: Record<string, string>) {
  const id = await transaction(db => createMission(db, intake(reference, fields), coordinator));
  await accept(id);
  const board = await transaction(db => review(db, id));
  assert.ok(board?.accepted);
  return board;
}
function publicBoard(board: Review) {
  return transaction(db => readBoard(db, board.path));
}
function shopper(board: Review) {
  const capability = randomBytes(32).toString("hex");
  return (action: CartAction, tile?: string) => transaction(db => cart(db, board.path, capability, action, tile));
}
function fixture(board: Review, intent: string, outcome: FixtureOutcome, actor = admin) {
  return locked(board.id, (db, current) => recordFixture(db, current, actor, intent, outcome));
}
function payout(board: Review, step: string, actor: string, run = "") {
  return locked(board.id, (db, current) => payoutStep(db, current, actor, step, run));
}
async function prepare(board: Review, ...ordinals: number[]) {
  const view = await publicBoard(board);
  const shop = shopper(board);
  await shop("open");
  for (const ordinal of ordinals) await shop("add", view.tiles[ordinal - 1].id);
  const held = await shop("reserve");
  assert.equal(held.state, "reserved");
  const prepared = await shop("prepare");
  assert.equal(prepared.state, "awaiting_payment");
  assert.equal(prepared.reservation_expires_at, held.reservation_expires_at);
  const queue = await transaction(db => pending(db, board.boardId));
  assert.equal(queue.length, 1);
  assert.equal(queue[0].amountCents, held.subtotal_minor);
  assert.equal(Date.parse(queue[0].expiresAt), Date.parse(held.reservation_expires_at!));
  return { shop, intent: queue[0].intentId, expires: held.reservation_expires_at };
}

test("[1] only verified TEST settlement claims a group, including on simultaneous capture and replay", async () => {
  const board = await mission("TEST-GROUP");
  const other = await mission("TEST-OTHER");
  const { intent, shop, expires } = await prepare(board, 2, 10);
  const initial = await publicBoard(board);
  assert.equal(initial.progress.reserved_count, 2);
  assert.equal(initial.progress.claimed_count, 0);
  assert.equal(initial.progress.verified_gross_minor, 0);
  assert.equal(initial.progress.pending_checkout_minor, 12000);
  await assert.rejects(fixture(board, intent, "captured", coordinator), /reviewer/);
  await assert.rejects(fixture(other, intent, "captured"), /Unknown TEST checkout/);
  await assert.rejects(fixture(board, randomUUID(), "captured"), /Unknown TEST checkout/);
  await fixture(board, intent, "authorized");
  assert.equal((await shop("read")).reservation_expires_at, expires);
  assert.deepEqual((await publicBoard(board)).progress, initial.progress);
  assert.deepEqual(await transaction(db => receipts(db, board)), []);

  const attempts = await Promise.allSettled([fixture(board, intent, "captured"), fixture(board, intent, "captured")]);
  assert.equal(attempts.filter(result => result.status === "fulfilled").length, 1);
  await assert.rejects(fixture(board, intent, "captured"), /ended/);
  await assert.rejects(fixture(board, intent, "declined"), /ended/);
  await assert.rejects(shop("cancel"));
  assert.equal((await shop("read")).state, "confirmed");
  assert.deepEqual(await transaction(db => pending(db, board.boardId)), []);
  const confirmed = await publicBoard(board);
  assert.deepEqual(confirmed.tiles.filter(t => t.state === "claimed").map(t => t.ordinal), [2, 10]);
  assert.equal(confirmed.progress.claimed_count, 2);
  assert.equal(confirmed.progress.reserved_count, 0);
  assert.equal(confirmed.progress.verified_gross_minor, 12000);
  const next = shopper(board);
  await next("open");
  await assert.rejects(next("add", confirmed.tiles[9].id));
  assert.equal((await publicBoard(other)).progress.claimed_count, 0);

  const { rows } = await transaction(db => db.query(`
    select e.id, e.source_system, e.source_reference, e.currency, e.amount_minor::int as principal,
      e.settled_at <= clock_timestamp() as settled, count(*)::int as claims,
      sum(c.amount_minor)::int as claimed
    from public.fundraising_success_evidence e join public.money_board_tile_claims c on c.evidence_id=e.id
    where e.intent_id=$1 group by e.id`, [intent]));
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0], { id: rows[0].id, source_system: "boss_money_board_test", source_reference: "fixture:" + intent,
    currency: "USD", principal: 12000, settled: true, claims: 2, claimed: 12000 });
  assert.deepEqual(await transaction(db => receipts(db, board)), [{
    evidenceId: rows[0].id, campaignId: board.id, organizationId: sponsor, grossCents: 12000, refundCents: 0,
    verified: true, settled: true, reconciled: true,
  }]);
});

test("[1] decline releases an unpaid tile and invalidates the old intent even after a new checkout", async () => {
  const board = await mission("TEST-DECLINE");
  const first = await prepare(board, 1);
  await fixture(board, first.intent, "declined");
  assert.equal((await first.shop("read")).state, "canceled");
  const released = await publicBoard(board);
  assert.equal(released.tiles[0].state, "available");
  assert.equal(released.progress.claimed_count, 0);
  assert.equal(released.progress.verified_gross_minor, 0);
  const second = await prepare(board, 1);
  assert.notEqual(first.intent, second.intent);
  await assert.rejects(fixture(board, first.intent, "captured"), /ended/);
  assert.deepEqual(await transaction(db => receipts(db, board)), []);
  await fixture(board, second.intent, "captured");
  assert.equal((await publicBoard(board)).progress.claimed_count, 1);
});

test("[2] two campaign agreements retain their own approved fees on equal verified receipts", async () => {
  const first = await mission("TEST-RATE-A");
  const second = await mission("TEST-RATE-B", { platformPercent: "7.25", processingPercent: "2.99" });
  for (const [board, reference, platform, processing] of [
    [first, "TEST-RATE-A", 1000, 350], [second, "TEST-RATE-B", 725, 299],
  ] as const) {
    const { intent } = await prepare(board, 10);
    await fixture(board, intent, "captured");
    await payout(board, "calculate", coordinator);
    const [run] = await transaction(db => runs(db, board.id));
    assert.deepEqual(run.calculation.agreement, {
      organizationId: sponsor, campaignId: board.id, reference, platformBps: platform, processingBps: processing,
    });
    assert.equal(run.calculation.grossCents, 10000);
    assert.equal(run.calculation.platformCents, platform);
    assert.equal(run.calculation.processingCents, processing);
    assert.equal(run.calculation.organizationCents, 10000 - platform - processing);
  }
});

for (const minutes of [8, 9, 10]) {
  test(`[3] PostgreSQL holds the contested tile for one cart for ${minutes} minutes or until release`, async () => {
    const board = await mission("TEST-HOLD-" + minutes, { holdMinutes: String(minutes) });
    const view = await publicBoard(board);
    assert.equal(view.reservation_seconds, minutes * 60);
    const tile = view.tiles[0].id;
    const carts = [shopper(board), shopper(board)];
    for (const shop of carts) {
      await shop("open");
      await shop("add", tile);
    }
    assert.equal((await publicBoard(board)).tiles[0].state, "available");
    const attempts = await Promise.allSettled(carts.map(shop => shop("reserve")));
    assert.equal(attempts.filter(r => r.status === "fulfilled").length, 1);
    const winner = carts[attempts.findIndex(r => r.status === "fulfilled")];
    const loser = carts[attempts.findIndex(r => r.status === "rejected")];
    const { rows } = await transaction(db => db.query(`
      select extract(epoch from r.expires_at - r.starts_at)::int as seconds,
        r.starts_at = g.starts_at and r.expires_at = g.expires_at as aligned,
        r.released_at is null and r.expires_at > clock_timestamp() as active
      from public.money_board_reservations r join public.money_board_group_items i on i.reservation_id=r.id
      join public.money_board_groups g on g.id=i.group_id where r.tile_id=$1`, [tile]));
    assert.deepEqual(rows, [{ seconds: minutes * 60, aligned: true, active: true }]);
    assert.equal((await publicBoard(board)).tiles[0].state, "reserved");
    assert.equal((await loser("read")).items[0].available, false);
    await assert.rejects(loser("reserve"));
    assert.equal((await winner("cancel")).state, "canceled");
    assert.equal((await loser("reserve")).state, "reserved");
    assert.equal((await publicBoard(board)).progress.claimed_count, 0);
  });
}

test("[4] a coordinator creates a sponsored missions trip while a separate reviewer accepts the agreement", async () => {
  await assert.rejects(transaction(db => createMission(db, intake("TEST-DENIED"), admin)), /Coordinator/);
  await assert.rejects(transaction(db => createMission(db, intake("TEST-CASH", { personalCash: "yes" }), coordinator)));
  const form = intake("TEST-MISSION");
  const id = await transaction(db => createMission(db, form, coordinator));
  const draft = await transaction(db => review(db, id));
  assert.ok(draft && !draft.accepted);
  await assert.rejects(accept(id, coordinator), /agreement/);
  await assert.rejects(payout(draft, "calculate", coordinator), /agreement/);
  await accept(id);
  await assert.rejects(accept(id), /agreement/);
  const board = await transaction(db => review(db, id));
  assert.ok(board?.accepted);
  assert.equal(board.terms.organizationId, sponsor);
  assert.ok((await transaction(missionList)).some(row => row.id === id && row.name === board.intake.name));
  assert.equal(board.intake.type, "missions-trip");
  for (const key of ["name", "individual", "destination", "why", "purpose", "endsOn"] as const) {
    assert.equal(board.intake[key], form.get(key));
  }
  const view = await publicBoard(board);
  assert.equal(view.title, form.get("name"));
  assert.equal(view.goal_minor, 250000);
  assert.equal(view.tile_count, 12);
  assert.equal(view.tiles[9].amount_minor, 10000);
  assert.doesNotMatch(JSON.stringify([view, board.intake]), /TEST-MISSION|platformBps|processingBps|personalCash/);
});

test("[5] new receipts invalidate an approval and require a fresh calculation and review", async () => {
  const board = await mission("TEST-STALE");
  const first = await prepare(board, 10);
  await fixture(board, first.intent, "captured");
  await payout(board, "calculate", coordinator);
  const [original] = await transaction(db => runs(db, board.id));
  await payout(board, "approve", admin, original.id);
  const second = await prepare(board, 1);
  await fixture(board, second.intent, "captured");
  await assert.rejects(payout(board, "run", admin, original.id), /Approve the current/);
  assert.equal((await transaction(db => receipts(db, board))).length, 2);
  await payout(board, "calculate", coordinator);
  const [updated] = await transaction(db => runs(db, board.id));
  assert.notEqual(updated.id, original.id);
  assert.equal(updated.calculation.grossCents, 11000);
  assert.equal(updated.approver, null);
  await assert.rejects(payout(board, "approve", admin, original.id), /calculation/);
  await assert.rejects(payout(board, "run", admin, updated.id), /approve/);
});

test("[5] the approved $100 TEST payout assigns $86.50 to the sponsor once without contacting payment rails", async t => {
  const network = t.mock.method(globalThis, "fetch", () => { throw Error("Unexpected external request"); });
  const board = await mission("TEST-PAYOUT");
  const { intent } = await prepare(board, 10);
  await fixture(board, intent, "authorized");
  await assert.rejects(payout(board, "calculate", coordinator), /No receipts/);
  await fixture(board, intent, "captured");
  await assert.rejects(payout(board, "calculate", admin), /Coordinator/);
  await payout(board, "calculate", coordinator);
  const [draft] = await transaction(db => runs(db, board.id));
  assert.equal(draft.approver, null);
  assert.equal(draft.result, null);
  await assert.rejects(payout(board, "run", admin, draft.id), /approve/);
  await assert.rejects(payout(board, "approve", coordinator, draft.id), /calculation/);
  await payout(board, "approve", admin, draft.id);
  await assert.rejects(payout(board, "run", coordinator, draft.id), /calculation/);
  const attempts = await Promise.allSettled([payout(board, "run", admin, draft.id), payout(board, "run", admin, draft.id)]);
  assert.equal(attempts.filter(r => r.status === "fulfilled").length, 1);
  await assert.rejects(payout(board, "run", admin, draft.id), /calculation/);
  await assert.rejects(payout(board, "calculate", coordinator), /No receipts/);
  assert.deepEqual(await transaction(db => receipts(db, board)), []);
  const completed = await transaction(db => runs(db, board.id));
  assert.equal(completed.length, 1);
  const result = completed[0].result;
  assert.ok(result);
  assert.equal(result.mode, "TEST");
  assert.equal(result.approver, admin);
  assert.equal(result.payeeOrganizationId, sponsor);
  assert.equal(result.personalCents, 0);
  assert.deepEqual([result.grossCents, result.refundCents, result.platformCents,
    result.processingCents, result.organizationCents, result.varianceCents], [10000, 0, 1000, 350, 8650, 0]);
  assert.equal(result.lines.length, 1);
  const { rows } = await transaction(db => db.query(`
    select (select count(*)::int from boss_private.mission_run_sources where run_id=$1 and evidence_id=$2) as sources,
      (select count(*)::int from public.payment_checkouts) as checkouts,
      (select count(*)::int from public.provider_operations) as operations,
      (select count(*)::int from public.provider_event_evidence) as events`, [draft.id, result.lines[0].evidenceId]));
  assert.deepEqual(rows, [{ sources: 1, checkouts: 0, operations: 0, events: 0 }]);
  assert.equal(network.mock.callCount(), 0);
});

// Exercise the signed portal boundary as well as the database operations.
function signedIn(person: string, localBoard = true) {
  const origin = "http://127.0.0.1:3100";
  const state = initialSnapshot();
  const session = randomBytes(24).toString("base64url");
  const csrf = randomUUID();
  state.sessions[session] = { person, csrf, expires: Date.now() + 60_000 };
  const adapter: Adapter = {
    origin, revision: "local", asset: () => undefined, verify: () => false,
    board: localBoard ? boardRoute : undefined,
    load: async () => ({ state, database: async () => engine.database, save: async () => true }),
  };
  return (path: string, fields?: Record<string, string>) => portal(new Request(origin + path, {
    method: fields ? "POST" : "GET", headers: { origin, cookie: "bossOffice=" + session },
    body: fields && new URLSearchParams({ csrf, ...fields }),
  }), adapter);
}

test("[1] the signed supporter cannot report success and the operator cannot supply a substitute price", async () => {
  const board = await mission("TEST-ROUTES");
  const { intent } = await prepare(board, 3);
  const fields = { action: "mission-fixture", campaignId: board.id, intentId: intent, outcome: "captured" };
  const reviewer = signedIn("platform-admin");
  const supporter = signedIn("trial-one");
  assert.equal((await supporter("/", fields)).status, 403);
  assert.equal((await reviewer("/", { ...fields, csrf: "stale" })).status, 403);
  assert.equal((await reviewer("/", { ...fields, amountCents: "1" })).status, 403);
  assert.equal((await reviewer("/", { ...fields, outcome: "success" })).status, 403);
  assert.equal((await publicBoard(board)).progress.claimed_count, 0);
  assert.equal((await reviewer("/", fields)).status, 303);
  assert.equal((await reviewer("/", fields)).status, 409);
  assert.equal((await publicBoard(board)).progress.net_raised_minor, 3000);
});

test("[4] only a signed-in eligible adult can open an accepted trip in local board mode", async () => {
  const id = await transaction(db => createMission(db, intake("TEST-ACCESS"), coordinator));
  const give = "/give/" + id;
  const manage = "/missions/" + id;
  const member = signedIn("trial-one");
  assert.equal((await member(give)).status, 403);
  await accept(id);
  for (const role of ["kid", "merchant"]) {
    const client = signedIn(role);
    assert.equal((await client(give)).status, 403);
    assert.equal((await client(manage)).status, 403);
  }
  const preview = signedIn("platform-admin", false);
  assert.equal((await preview(manage)).status, 403);
  assert.equal((await preview(give)).status, 403);
  assert.doesNotMatch(await (await preview("/")).text(), /href="\/missions"/);
  assert.equal((await member(manage)).status, 403);
  const page = await member(give);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /Blair in Belize/);
  assert.doesNotMatch(html, /TEST-ACCESS|Processing fee|Platform fee|mission-fixture|intentId/);
  for (const role of ["coordinator", "platform-admin"]) {
    const client = signedIn(role);
    assert.match(await (await client("/")).text(), /href="\/missions"/);
    assert.match(await (await client(manage)).text(), /TEST-ACCESS/);
  }
});
