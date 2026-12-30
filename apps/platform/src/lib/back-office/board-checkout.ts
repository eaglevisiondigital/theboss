import { randomUUID } from "node:crypto";
import { sharePath } from "../fundraising/contracts";
import { parseCartCommand, safeBoard, safeCart, type Cart, type MoneyBoard } from "../money-board/contracts";
import { statUuid } from "../stat-intelligence/input";
import type { Db } from "../trials/database";

const actions = ["open", "read", "add", "remove", "reserve", "prepare", "cancel"] as const;
export type CartAction = typeof actions[number];
export type FixtureOutcome = "captured" | "declined" | "authorized";
export type Preparation = { intentId: string; amountCents: number; expiresAt: string };
const donor = "TEST Money Board supporter";
const source = "boss_money_board_test";

// The caller owns a single transaction and must roll it back on any error.
// Even a signed-in TEST operator uses only the anonymous RPCs for shopping.
async function guest(db: Db, sql: string, params: string[]) {
  try {
    await db.exec("set local role anon");
    try {
      const { rows } = await db.query<{ value: unknown }>(sql, params);
      return rows.length === 1 ? rows[0].value : null;
    } finally {
      await db.exec("reset role");
    }
  } catch {
    // Never include the cart capability, RPC arguments or SQL in a page error.
    throw Error("The board or checkout changed. Refresh and try again.");
  }
}

export async function readBoard(db: Db, path: string): Promise<MoneyBoard> {
  if (!sharePath(path)) throw Error("Invalid board link.");
  const board = safeBoard(await guest(db, "select public.boss_money_board_public($1::text) as value", [path]));
  if (!board) throw Error("Board unavailable.");
  return board;
}

export async function cart(db: Db, path: string, capability: string, action: CartAction, tileId?: string): Promise<Cart> {
  const edit = action === "add" || action === "remove";
  if (!sharePath(path) || typeof capability !== "string" || !/^[0-9a-f]{64}$/.test(capability) ||
      !actions.includes(action) || (edit ? !statUuid(tileId) : tileId !== undefined)) {
    throw Error("Invalid cart request.");
  }
  const input = edit ? { tile_id: tileId } : action === "prepare" ? { display_name: donor, anonymous: true } : {};
  const command = parseCartCommand({ action, input, request_id: randomUUID() }, path);
  if (!command) throw Error("Invalid cart request.");
  const result = safeCart(await guest(db, "select public.boss_money_board_cart($1::jsonb, $2::text) as value",
    [JSON.stringify(command), capability]));
  if (!result || (action === "reserve" && result.state !== "reserved") ||
      (action === "prepare" && result.state !== "awaiting_payment") ||
      (["reserved", "awaiting_payment", "payment_pending", "confirmed"].includes(result.state) &&
        (!result.reservation_expires_at || !result.items.length || result.items.some(item => item.available)))) {
    throw Error("Checkout unavailable.");
  }
  return result;
}

// Only the TEST operator console calls the functions below. No connection to
// a hosted database and no independent payment provider are needed or allowed.
async function requireFixtureDb(db: Db, boardId: string) {
  if (!statUuid(boardId)) throw Error("Invalid board.");
  const { rows } = await db.query(`select inet_server_addr() is null and current_database() = 'postgres'
    and to_regclass('boss_private.mission_review') is not null as allowed`);
  if (rows[0]?.allowed !== true) throw Error("Disposable TEST database required.");
}

type Held = Preparation & { boardId: string; groupId: string; currency: string };

// The same query populates the console and revalidates a selected intent
// under lock. PostgreSQL owns the clock, the hold window and every line price.
async function eligible(db: Db, boardId: string, intentId: string | null) {
  const { rows } = await db.query<Held>(`
    select x.board_id as "boardId", p.intent_id as "intentId", g.id as "groupId",
      g.amount_minor::integer as "amountCents", g.currency,
      to_char(g.expires_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "expiresAt"
    from public.money_board_carts x
    join public.money_boards b on b.id = x.board_id and b.campaign_id = x.campaign_id
    join boss_private.mission_review m on m.board_id = b.id and m.campaign_id = x.campaign_id
    join public.money_board_groups g on g.cart_id = x.id
    join public.money_board_checkout_preparations p on p.group_id = g.id
    join public.fundraising_intents i on i.id = p.intent_id and i.request_id = p.request_id
    join public.fundraising_donors d on d.id = i.donor_id
    where x.board_id = $1 and ($2::uuid is null or p.intent_id = $2) and b.status = 'published'
      and m.accepted_at is not null and m.accepted_by is not null
      and x.generation_id = (select id from public.money_board_generations where board_id = b.id
                             order by generation desc limit 1)
      and x.actor_person_id is null and i.anonymous and not i.fee_cover
      and d.display_name = $3 and d.email is null and d.mobile is null
      and i.campaign_id = x.campaign_id and i.fundraiser_id is not distinct from x.fundraiser_id
      and i.provenance->>'channel' = 'money_board_group' and i.provenance->>'group_id' = g.id::text
      and i.provenance->>'board_id' = b.id::text and i.provenance->>'generation_id' = x.generation_id::text
      and i.amount_minor = g.amount_minor and i.currency = g.currency and g.currency = x.currency
      and i.expires_at = g.expires_at and g.starts_at <= clock_timestamp() and g.expires_at > clock_timestamp()
      and g.expires_at - g.starts_at between interval '480 seconds' and interval '600 seconds'
      and boss_private.money_board_group_state(g.id) = 'awaiting_payment'
      and not exists (select 1 from public.payment_checkouts where intent_id = i.id)
      and (select bool_and(state = 'awaiting_payment') from public.fundraising_intent_events where intent_id = i.id)
      and g.amount_minor = (select sum(amount_minor) from public.money_board_group_items where group_id = g.id)
      and not exists (
        select 1 from public.money_board_group_items l
        join public.money_board_reservations r on r.id = l.reservation_id
        join public.money_board_tiles t on t.id = l.tile_id
        where l.group_id = g.id and (r.released_at is not null or r.tile_id <> l.tile_id
          or r.starts_at <> g.starts_at or r.expires_at <> g.expires_at
          or t.board_id <> b.id or t.generation_id <> x.generation_id or t.amount_minor <> l.amount_minor
          or exists (select 1 from public.money_board_tile_claims where tile_id = l.tile_id)))
    order by g.expires_at, g.id`, [boardId, intentId, donor]);
  for (const row of rows) {
    if (row.boardId !== boardId || !statUuid(row.groupId) || !statUuid(row.intentId) ||
        (intentId !== null && row.intentId !== intentId) || row.currency !== "USD" ||
        !Number.isSafeInteger(row.amountCents) || row.amountCents < 1 || row.amountCents > 1_000_000_000 ||
        typeof row.expiresAt !== "string" || !Number.isFinite(Date.parse(row.expiresAt))) {
      throw Error("Invalid TEST preparation.");
    }
  }
  return rows;
}

export async function pending(db: Db, boardId: string): Promise<Preparation[]> {
  await requireFixtureDb(db, boardId);
  return (await eligible(db, boardId, null)).map(({ intentId, amountCents, expiresAt }) =>
    ({ intentId, amountCents, expiresAt }));
}

export async function verifyFixture(db: Db, boardId: string, intentId: string, outcome: FixtureOutcome): Promise<FixtureOutcome> {
  if (!statUuid(intentId) || !["captured", "declined", "authorized"].includes(outcome)) {
    throw Error("Invalid TEST result.");
  }
  await requireFixtureDb(db, boardId);
  // Use the cart RPC's own campaign, board and cart lock order, then read
  // again in a fresh statement so a waiting replay sees the winner's result.
  const lock = await db.query(`
    select (boss_private.money_board_cart_fence(x.id, boss_private.money_board_cart_path(x.id), false)).id
    from public.money_board_carts x
    join public.money_board_groups g on g.cart_id = x.id
    join public.money_board_checkout_preparations p on p.group_id = g.id
    where x.board_id = $1 and p.intent_id = $2`, [boardId, intentId]);
  if (lock.rows.length !== 1) throw Error("Unknown TEST checkout.");
  const matches = await eligible(db, boardId, intentId);
  if (matches.length !== 1) throw Error("This checkout has ended or is no longer eligible.");
  const hold = matches[0];
  if (outcome === "authorized") return outcome; // No success evidence, no extension.
  if (outcome === "declined") {
    await db.query("select boss_private.money_board_end_group($1::uuid, 'supporter_cancel')", [hold.groupId]);
    return outcome;
  }

  // This is the canonical six-argument trusted settlement contract on a
  // disposable fixture. The DB trigger alone may create permanent claims.
  const reference = `fixture:${hold.intentId}`;
  const receipt = [hold.intentId, source, reference, hold.amountCents, hold.currency];
  const { rows } = await db.query(`
    select boss_private.fundraising_ingest_success(
      $1::uuid, $2::text, $3::text, $4::bigint, $5::text, clock_timestamp()) as evidence`, receipt);
  const evidence = rows[0]?.evidence;
  if (!statUuid(evidence)) throw Error("Missing TEST success evidence.");
  const claims = await db.query(`
    select e.id from public.fundraising_success_evidence e
    join public.money_board_tile_claims c on c.evidence_id = e.id
    join public.money_board_group_items l on l.group_id = c.group_id and l.tile_id = c.tile_id
    where e.intent_id = $1 and e.source_system = $2 and e.source_reference = $3
      and e.amount_minor = $4 and e.currency = $5 and e.id = $6
      and c.group_id = $7 and l.amount_minor = c.amount_minor
    group by e.id
    having sum(c.amount_minor) = e.amount_minor
      and count(*) = (select count(*) from public.money_board_group_items where group_id = $7)
      and count(*) = (select count(*) from public.money_board_tile_claims where evidence_id = e.id)`,
  [...receipt, evidence, hold.groupId]);
  if (claims.rows.length !== 1 || claims.rows[0].id !== evidence) throw Error("TEST claims did not match the receipt.");
  return outcome;
}
