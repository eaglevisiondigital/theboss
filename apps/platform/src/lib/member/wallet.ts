import type { Db } from "../trials/database";

export type WalletEntry = {
  id: string;
  kind: "earn" | "spend" | "redemption";
  label: string;
  cents: number;
  balanceCents: number;
  recordedAt: string;
};

export type Wallet = {
  balanceCents: number;
  earnedCents: number;
  spentCents: number;
  varianceCents: number;
  older?: string;
  entries: WalletEntry[];
};

type Posting = { kind: "earn" | "spend"; reference: string; label: string; cents: number };

function clock(now: string) {
  const date = new Date(now);
  if (!Number.isFinite(date.getTime()) || date.toISOString() !== now.replace(/:([0-9]{2})Z$/, ":$1.000Z")) {
    throw Error("Use a UTC timestamp.");
  }
  return now;
}

// Only for trusted, noncash TEST events. Resolve person from the session or
// recorder, and amounts and references from the event, never from member input.
export async function postWallet(db: Db, person: string, event: Posting, now: string) {
  const { kind, reference, label, cents } = event;
  if ((kind !== "earn" && kind !== "spend") || !Number.isSafeInteger(cents) || cents <= 0 ||
      ![reference, label].every(value => typeof value === "string" && value.trim() && value.trim() === value &&
        value.length <= 160 && !/[\p{Cc}\p{Cf}\u2014]/u.test(value))) {
    throw Error("Check the TEST wallet entry.");
  }
  const { rows } = await db.query<{ id: string }>(
    "select boss_private.post_member_wallet($1, $2, $3, $4, $5, $6) as id",
    [person, kind, reference, label, cents, clock(now)]);
  return rows[0].id;
}

// One snapshot. Window totals cover the entire journal before the activity
// limit. Compare the latest recorded balance to the independent clearing side.
// Cancelled and expired members retain their own history while signed in.
export async function wallet(db: Db, person: string, now: string, before?: string): Promise<Wallet | null> {
  if (!person) return null;
  type Row = Pick<WalletEntry, "id" | "kind" | "label" | "recordedAt"> & {
    current_balance: string | null; cents: string; balance: string | null; earned: string; spent: string; clearing: string;
  };
  const { rows } = await db.query<Row>(`
    with journal as (
    select e.entry_no, first_value(e.balance_cents) over (order by e.entry_no desc) as current_balance,
      e.id, e.kind, e.label, e.cents::text, e.balance_cents::text as balance,
      to_char(e.recorded_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "recordedAt",
      sum(greatest(e.cents, 0)) over () as earned,
      sum(greatest(-e.cents, 0)) over () as spent,
      coalesce(sum(e.clearing_cents) over (), 0) as clearing
    from public.people p join public.user_accounts a on a.person_id = p.id
    left join boss_private.member_wallet_entries e on e.person = p.id
    where p.id = $1 and p.status = 'active' and p.trial_start <= $2
      and a.account_status = 'active' and a.auth_user_id is not null
    )
    select * from journal
    where $3::uuid is null or entry_no < (select entry_no from journal where id = $3)
    order by entry_no desc limit 51`, [person, clock(now), before ?? null]);
  if (!rows.length) return null;
  const first = rows[0];
  const balanceCents = Number(first.current_balance ?? 0);
  return {
    balanceCents,
    earnedCents: Number(first.earned),
    spentCents: Number(first.spent),
    varianceCents: balanceCents + Number(first.clearing),
    ...(rows.length > 50 ? { older: rows[49].id } : {}),
    entries: first.id ? rows.slice(0, 50).map(({ id, kind, label, cents, recordedAt, balance }) =>
      ({ id, kind, label, cents: Number(cents), recordedAt, balanceCents: Number(balance) })) : [],
  };
}
