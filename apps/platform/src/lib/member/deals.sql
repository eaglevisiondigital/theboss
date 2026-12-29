-- TEST only. Each authorized synthetic counter names an independent merchant
-- clerk assignment. No assignment, method, role or limit comes from a member.
-- The merchant schema supplies lifetime limits. These TEST-only extensions
-- fill the missing daily cap, BOSS display mode and location-specific copy.
create table if not exists boss_private.member_test_rules (
  family_id uuid primary key references public.merchant_offer_families(id),
  daily_limit integer not null check (daily_limit between 1 and 1000000),
  mode text not null check (mode in ('show','code','barcode','qr'))
);
create table if not exists boss_private.member_test_counters (
  assignment_id uuid not null references public.merchant_access_assignments(id),
  revision_id uuid not null,
  location_id uuid not null,
  variant text not null check (length(btrim(variant)) between 1 and 200),
  instructions text not null check (length(btrim(instructions)) between 1 and 300
    and instructions ~ '^[A-Za-z ,]+[.!]?$'),
  primary key (revision_id,location_id),
  foreign key (revision_id,location_id) references public.merchant_offer_locations(revision_id,location_id)
);
alter table boss_private.member_test_rules enable row level security;
alter table boss_private.member_test_counters enable row level security;

-- Intake sends a single nearby offer per opted-in channel, even when two
-- participating locations reach the same home. Keep both location records.
-- Only native revision/location pairs are covered. Existing trial-only
-- discounts continue to use the registry's original delivery key.
create or replace function boss_private.member_alert_once() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if exists (
    select 1 from boss_private.member_test_counters current_site
    join boss_private.member_test_counters previous_site using (revision_id)
    join boss_private.trial_test_inbox previous_alert
      on previous_alert.deal_id = previous_site.revision_id || ':' || previous_site.location_id
      and previous_alert.person = new.person and previous_alert.channel = new.channel
    where current_site.revision_id || ':' || current_site.location_id = new.deal_id
  ) then return null; end if;
  return new;
end;
$$;
create or replace trigger member_alert_once before insert on boss_private.trial_test_inbox
  for each row execute function boss_private.member_alert_once();

-- Use the merchant family's day, even across locations, revisions and DST.
-- Restored allowances follow the same correction rule as merchant_usage.
create or replace function boss_private.member_daily_uses(actor uuid, family uuid, p_zone text,
  at_time timestamptz default clock_timestamp()) returns integer
language sql volatile security invoker set search_path = '' as $$
  select count(*)::int from public.merchant_redemptions r
  where r.person_id = actor and r.family_id = family
    and (r.created_at at time zone p_zone)::date = (at_time at time zone p_zone)::date
    and not exists (select 1 from public.merchant_redemption_corrections c
      where c.redemption_id = r.id and c.restore_allowance)
$$;

-- Use the canonical merchant inventory and its exact location, publication,
-- local schedule and eligibility checks. No second offer or allowance store.
create or replace view boss_private.member_offers with (security_invoker = true) as
  select m.id as merchant_id, m.name as merchant, l.id as location_id, l.name as location,
    m.description as merchant_description, m.logo_ref, l.address, l.city, g.region, l.postal_code, l.phone,
    c.latitude, c.longitude, r.starts_at, r.ends_at, t.variant,
    r.id as revision_id, r.family_id, boss_private.merchant_terms(r) as terms,
    f.usage_limit, f.reset_period, f.usage_timezone, boss_private.merchant_window(f) as usage_window,
    rules.daily_limit, a.person_id as clerk
  from boss_private.member_test_counters t
  join public.merchant_access_assignments a on a.id = t.assignment_id and a.status = 'active'
  join public.merchants m on m.id = a.merchant_id
  join boss_private.merchant_redemption_methods h on h.merchant_id = m.id and h.method = 'honor'
  join public.merchant_locations l on l.id = a.location_id and l.merchant_id = m.id
  join public.merchant_markets g on g.id = l.market_id
  join boss_private.discounts_location_coordinates c on c.location_id = l.id
  join public.merchant_offer_revisions r on r.merchant_id = m.id and r.id = t.revision_id
  join public.merchant_offer_families f on f.id = r.family_id and f.reset_period = 'lifetime'
  join boss_private.member_test_rules rules on rules.family_id = f.id
  where l.id = t.location_id and l.phone is not null and m.logo_ref is not null and f.usage_limit is not null
    and boss_private.merchant_available(r.id,l.id)
    and boss_private.merchant_feature(m.id,'redemption')
    and boss_private.merchant_can(a.person_id,'merchant_redemptions.manage',m.id,l.id);

-- A receipt joins the canonical redemption and its noncash wallet entry.
create table if not exists boss_private.member_deal_receipts (
  person uuid not null references public.people(id),
  request_id uuid not null,
  redemption_id uuid not null unique references public.merchant_redemptions(id),
  entry_id uuid not null unique,
  kind text generated always as ('redemption'::text) stored,
  merchant text not null,
  location text not null,
  variant text not null,
  mode text not null,
  instructions text not null,
  asset text not null unique default upper(left(replace(gen_random_uuid()::text,'-',''),12)),
  total_limit integer not null,
  remaining integer not null check (remaining between 0 and total_limit),
  daily_limit integer not null,
  daily_remaining integer not null check (daily_remaining between 0 and daily_limit),
  primary key (person,request_id),
  foreign key (person,entry_id,kind) references boss_private.member_wallet_entries(person,id,kind)
);
alter table boss_private.member_deal_receipts enable row level security;
create or replace trigger keep_member_receipts before update or delete or truncate on boss_private.member_deal_receipts
  for each statement execute function boss_private.reject_audit_rewrite();

-- Even a direct call to the private wallet function cannot post a made-up
-- redemption, another person's receipt or a duplicate merchant event.
create or replace function boss_private.check_member_redemption() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.merchant_redemptions r
    where r.id = new.reference::uuid and r.person_id = new.person and r.id::text = new.reference) then
    raise exception 'A matching merchant redemption is required' using errcode = '23514';
  end if;
  return new;
end;
$$;
create or replace trigger check_member_redemption before insert on boss_private.member_wallet_entries
  for each row when (new.kind = 'redemption') execute function boss_private.check_member_redemption();

create or replace function boss_private.redeem_member_deal(p_person uuid, p_revision uuid, p_location uuid,
  p_request uuid, p_now timestamptz) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  merchant uuid;
  offer boss_private.member_offers;
  prior public.merchant_redemptions;
  payload jsonb;
  result jsonb;
  redeemed uuid;
  entry uuid;
  day_uses integer;
begin
  -- Check the current signed-in account under the same lock as wallet posts.
  -- The trial grants browsing. Showing a deal needs the qualifying TEST gift.
  perform 1 from public.people p where p.id = p_person and p.trial_status = 'premium'
    and p.trial_premium_at <= p_now and p_now < p.trial_premium_end
    and boss_private.rails_actor_current(p.id) for no key update;
  if not found then
    raise exception 'Active premium membership required' using errcode = 'PT403';
  end if;

  select r.* into prior from boss_private.member_deal_receipts b
    join public.merchant_redemptions r on r.id = b.redemption_id and r.person_id = b.person
    where b.person = p_person and b.request_id = p_request;
  if found then
    if (prior.revision_id, prior.location_id) is distinct from (p_revision, p_location) then
      raise exception 'Request already used for another deal' using errcode = 'PT409';
    end if;
    return true;
  end if;

  -- Fence the merchant before reading its mutable show-and-redeem method.
  select r.merchant_id into merchant from public.merchant_offer_revisions r where r.id = p_revision;
  perform boss_private.merchant_fence(p_person,merchant);
  select o.* into offer from boss_private.member_offers o
    where o.revision_id = p_revision and o.location_id = p_location and o.clerk <> p_person;
  if not found then
    raise exception 'Deal unavailable' using errcode = 'PT404';
  end if;
  perform boss_private.merchant_fence(offer.clerk,offer.merchant_id);
  -- One statement simulates the two parties at a TEST counter. Reuse the
  -- actual merchant functions for source, role, usage window and correction
  -- checks. Only the digest persists. The proof never reaches the browser.
  payload := jsonb_build_object('merchant_id',offer.merchant_id,'location_id',p_location,
    'capability',replace(gen_random_uuid()::text || gen_random_uuid()::text,'-',''));
  perform boss_private.merchant_redemption_operate(p_person,'intent.create',
    payload || jsonb_build_object('revision_id',p_revision),p_request);
  -- The member row lock serializes this check across every variant.
  if boss_private.member_daily_uses(p_person,offer.family_id,offer.usage_timezone) >= offer.daily_limit then
    raise exception 'Daily deal limit reached' using errcode = 'PT409';
  end if;

  result := boss_private.merchant_redemption_operate(offer.clerk,'token.redeem',payload,gen_random_uuid());
  redeemed := (result->>'redemption_id')::uuid;
  entry := boss_private.post_member_wallet(p_person,'redemption',redeemed::text,
    left(offer.merchant || ' · ' || (result->>'title'),160),0,p_now);
  -- Snapshot the selected counter and its instructions only on consumption.
  -- The BOSS display asset is unique to this receipt. It is never a URL or
  -- the short-lived authorization proof consumed by the merchant operation.
  select boss_private.member_daily_uses(p_person,offer.family_id,offer.usage_timezone,r.created_at)
    into day_uses from public.merchant_redemptions r where r.id = redeemed;
  insert into boss_private.member_deal_receipts(person,request_id,redemption_id,entry_id,merchant,
    location,variant,mode,instructions,total_limit,remaining,daily_limit,daily_remaining)
    select p_person,p_request,redeemed,entry,offer.merchant,offer.location,offer.variant,
      rules.mode,t.instructions,offer.usage_limit,(result->>'remaining_uses')::integer,
      offer.daily_limit,offer.daily_limit - day_uses
    from boss_private.member_test_counters t join boss_private.member_test_rules rules on rules.family_id = offer.family_id
    where t.revision_id = p_revision and t.location_id = p_location;
  if not found then
    raise exception 'Coupon unavailable' using errcode = 'PT404';
  end if;
  return false;
end;
$$;

revoke all on boss_private.member_test_rules, boss_private.member_test_counters, boss_private.member_offers,
  boss_private.member_deal_receipts from public, anon, authenticated, service_role, boss_payment_worker;
revoke all on function boss_private.check_member_redemption(), boss_private.member_alert_once(),
  boss_private.member_daily_uses(uuid,uuid,text,timestamptz),
  boss_private.redeem_member_deal(uuid,uuid,uuid,uuid,timestamptz)
  from public, anon, authenticated, service_role, boss_payment_worker;
