-- Isolated TEST records only. A row carries both sides of one noncash posting.
-- No household grants, donations or provider balances fund this journal.
create table if not exists boss_private.member_wallet_entries (
  id uuid primary key default gen_random_uuid(),
  person uuid not null references public.people(id),
  entry_no bigint not null check (entry_no > 0),
  kind text not null,
  reference text not null unique check (length(reference) between 1 and 160 and reference = btrim(reference)),
  label text not null check (length(btrim(label)) between 1 and 160 and label !~ '[[:cntrl:]]'),
  recorded_at timestamptz not null check (isfinite(recorded_at)),
  cents bigint not null,
  clearing_cents bigint not null check (clearing_cents = -cents),
  -- Keep all signed projections exactly representable by the TypeScript reader.
  earned_cents bigint not null check (earned_cents between 0 and 9007199254740991),
  balance_cents bigint not null check (balance_cents between 0 and earned_cents),
  mode text not null default 'TEST' check (mode = 'TEST'),
  unique (person, entry_no),
  unique (person, id, kind),
  check ((kind = 'earn' and cents > 0) or (kind = 'spend' and cents < 0)
    or (kind = 'redemption' and cents = 0))
);

create or replace function boss_private.guard_member_wallet() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  prior boss_private.member_wallet_entries%rowtype;
  latest boss_private.member_wallet_entries%rowtype;
begin
  if tg_op <> 'INSERT' then
    raise exception 'Wallet history cannot change' using errcode = '23514';
  end if;

  -- Serialize even the first posting with trial cancellation and account changes.
  -- A discount has no posted Bucks cost. It consumes a use, never wallet value.
  perform 1 from public.people p join public.user_accounts a on a.person_id = p.id
    where p.id = new.person and p.status = 'active'
      and a.account_status = 'active' and a.auth_user_id is not null
      -- The signup anniversary limits the first gift. The registry sets the
      -- premium anniversary from that gift, even when the trial already ended.
      and ((p.trial_status = 'premium' and p.trial_premium_at <= new.recorded_at
            and new.recorded_at < p.trial_premium_end)
        or (p.trial_status = 'trial' and p.trial_start <= new.recorded_at
            and new.recorded_at < p.trial_end and new.kind <> 'redemption'))
    for no key update of p for share of a;
  if not found then
    raise exception 'Check the membership and benefit dates' using errcode = '23514';
  end if;

  select * into prior from boss_private.member_wallet_entries where reference = new.reference;
  if found then
    if (prior.person, prior.kind, prior.cents, prior.label) is distinct from
       (new.person, new.kind, new.cents, new.label) then
      raise exception 'Wallet reference already used' using errcode = '23505';
    end if;
    return null;
  end if;

  select * into latest from boss_private.member_wallet_entries
    where person = new.person order by entry_no desc limit 1;
  new.entry_no := coalesce(latest.entry_no, 0) + 1;
  new.clearing_cents := -new.cents;
  new.earned_cents := coalesce(latest.earned_cents, 0) + greatest(new.cents, 0);
  new.balance_cents := coalesce(latest.balance_cents, 0) + new.cents;
  if new.balance_cents < 0 then
    raise exception 'Insufficient Boss Bucks' using errcode = '23514';
  end if;
  return new;
end;
$$;

create or replace trigger member_wallet_post before insert on boss_private.member_wallet_entries
  for each row execute function boss_private.guard_member_wallet();
create or replace trigger member_wallet_keep before update or delete or truncate on boss_private.member_wallet_entries
  for each statement execute function boss_private.guard_member_wallet();

-- Trusted TEST sources supply the event reference and magnitude, never a browser.
-- An exact retry returns the original entry even if its balance was later spent.
create or replace function boss_private.post_member_wallet(
  p_person uuid, p_kind text, p_reference text, p_label text, p_cents bigint, p_recorded_at timestamptz
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  entry_id uuid;
begin
  insert into boss_private.member_wallet_entries(person, kind, reference, label, cents, recorded_at)
    values (p_person, p_kind, p_reference, p_label, case when p_kind = 'spend' then -p_cents else p_cents end,
      p_recorded_at) returning id into entry_id;
  if not found then
    select id into strict entry_id from boss_private.member_wallet_entries
      where reference = p_reference and person = p_person;
  end if;
  return entry_id;
end;
$$;

alter table boss_private.member_wallet_entries enable row level security;
revoke all on boss_private.member_wallet_entries from public, anon, authenticated, service_role;
revoke all on function boss_private.guard_member_wallet(),
  boss_private.post_member_wallet(uuid, text, text, text, bigint, timestamptz)
  from public, anon, authenticated, service_role;
