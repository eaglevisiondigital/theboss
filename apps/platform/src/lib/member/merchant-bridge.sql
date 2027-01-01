-- Optional TEST integration. Load after wallet.sql, deals.sql and the merchant
-- discounts draft. Only the server can call these functions. It must install
-- the signed-in session for this transaction. Never accept a member's identity
-- or clock from a form. The merchant RPC owns issuance and all three limits.

-- Keep the existing wallet check for the standalone counter. A PR 76 use has
-- its own immutable intent at issue time, before the clerk confirms it.
create or replace function boss_private.check_member_redemption() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.merchant_redemptions r
      where r.id = new.reference::uuid and r.person_id = new.person and r.id::text = new.reference)
    and not exists (select 1 from boss_private.merchant_discount_intents i
      where i.id = new.reference::uuid and i.person_id = new.person and i.id::text = new.reference
        and i.person_id = boss_private.current_person_id()) then
    raise exception 'A matching merchant redemption is required' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- Receipt refresh is read-only. Keep the token out of the journal, and
-- recover it only for this account's current, unconfirmed issue. Retired
-- versions, expired codes and changes to the coverage source fail closed.
create or replace function boss_private.member_receipt(person uuid, request_id uuid, at_time timestamptz)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  receipt jsonb;
begin
  perform boss_private.require_live_auth();
  if person is null or person is distinct from boss_private.current_person_id()
    or not boss_private.rails_actor_current(person) then return null; end if;

  select jsonb_build_object(
    'id', i.id, 'dealId', i.deal_id || ':' || i.location_id || ':' || i.version,
    'merchant', site.merchant_name, 'location', site.location_name,
    'title', i.terms->>'description', 'variant', coalesce(i.terms->>'variant', i.terms->>'description'),
    'mode', case when i.terms->>'redemption_method' = 'app' then 'show' else i.terms->>'redemption_method' end,
    'instructions', i.terms->>'instructions', 'asset', boss_private.deal_code(i.seed),
    'redeemedAt', to_char(i.redeemed_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'expiresAt', to_char(least(i.expires_at, p.trial_premium_end) at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'limit', d.total_limit, 'remaining', counts.value->'remaining_total',
    'dailyLimit', d.daily_limit, 'dailyRemaining', counts.value->'remaining_today',
    'globalLimit', d.usage_limit, 'globalRemaining', counts.value->'remaining_global',
    'replayed', false
  ) into receipt
  from boss_private.merchant_discount_intents i
  join public.people p on p.id = i.person_id
  join boss_private.member_wallet_entries w on w.person = i.person_id and w.kind = 'redemption'
    and w.reference = i.id::text
  join boss_private.merchant_discount_deals d on d.id = i.deal_id and d.version = i.version
  join boss_private.merchant_discount_placements site on site.deal_id = i.deal_id and site.location_id = i.location_id
  cross join lateral (select boss_private.deal_remaining(d,i.person_id,clock_timestamp()) as value) counts
  where i.person_id = member_receipt.person and i.request_id = member_receipt.request_id
    and p.trial_status = 'premium' and p.trial_premium_at <= at_time and at_time < p.trial_premium_end
    and w.recorded_at <= at_time and date_trunc('milliseconds', i.expires_at) > greatest(at_time, clock_timestamp())
    and boss_private.merchant_membership_source(i.person_id,i.location_id) = i.source_id
    and not exists (select 1 from boss_private.merchant_discount_confirmations c where c.intent_id = i.id);
  return receipt;
end;
$$;

create or replace function boss_private.member_issue(person uuid, deal uuid, location uuid, version integer,
  request_id uuid, at_time timestamptz)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  issued jsonb;
  receipt jsonb;
  label text;
  replayed boolean;
begin
  perform boss_private.require_live_auth();
  if person is null or person is distinct from boss_private.current_person_id()
    or not boss_private.rails_actor_current(person) then
    raise exception 'Active member required' using errcode = 'PT403';
  end if;
  -- Serialize attempts by this member across merchants before the RPC takes
  -- its shared identity locks and the journal takes the posting lock.
  perform pg_advisory_xact_lock(hashtextextended('boss-member-issue:' || person,0));
  if not exists (select 1 from public.people p where p.id = member_issue.person
      and p.trial_status = 'premium' and p.trial_premium_at <= at_time and at_time < p.trial_premium_end) then
    raise exception 'Active premium membership required' using errcode = 'PT403';
  end if;

  issued := public.boss_merchant_discounts(jsonb_build_object('action','issue',
    'deal_id',deal,'location_id',location,'version',version,'request_id',request_id));

  -- Exact retries still go through the RPC. It rejects altered, stale or
  -- confirmed requests. A second tap with a fresh key spends a separate use.
  select exists (select 1 from boss_private.member_wallet_entries w
    where w.person = member_issue.person and w.reference = issued->>'redemption_id' and w.kind = 'redemption')
    into replayed;
  if not replayed then
    select left(m.name || ' · ' || (i.terms->>'description'),160) into strict label
      from boss_private.merchant_discount_intents i
      join public.merchants m on m.id = (i.terms->>'merchant_id')::uuid
      where i.id = (issued->>'redemption_id')::uuid and i.person_id = member_issue.person
        and i.request_id = member_issue.request_id;
    perform boss_private.post_member_wallet(person,'redemption',issued->>'redemption_id',label,0,at_time);
  end if;
  receipt := boss_private.member_receipt(person,request_id,at_time);
  if receipt is null or receipt->>'id' is distinct from issued->>'redemption_id'
    or receipt->>'asset' is distinct from issued->>'token' then
    raise exception 'Receipt unavailable' using errcode = 'PT409';
  end if;
  return receipt || jsonb_build_object('replayed',replayed);
end;
$$;

revoke all on function boss_private.check_member_redemption(),
  boss_private.member_issue(uuid,uuid,uuid,integer,uuid,timestamptz),
  boss_private.member_receipt(uuid,uuid,timestamptz)
  from public, anon, authenticated, service_role, boss_payment_worker, boss_discounts_push_worker;

-- The registry stores each placement's distance, but a nearby deal reaches
-- a member only once per opted-in channel, even between two branches.
create or replace function boss_private.member_alert_once() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if exists (
    select 1 from boss_private.merchant_discount_locations site
    join boss_private.merchant_discount_locations other using (deal_id)
    join boss_private.trial_test_inbox prior
      on prior.deal_id = other.deal_id || ':' || other.location_id
      and prior.person = new.person and prior.channel = new.channel
    where site.deal_id || ':' || site.location_id = new.deal_id
  ) then return null; end if;
  return new;
end;
$$;
