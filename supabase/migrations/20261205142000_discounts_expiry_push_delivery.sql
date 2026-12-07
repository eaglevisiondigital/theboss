-- Decision 20. The worker can deliver existing reminder slots only.
create role boss_discounts_push_worker nologin noinherit nosuperuser nobypassrls;
grant boss_discounts_push_worker to authenticator;
grant boss_discounts_push_worker to postgres;
grant usage on schema public, boss_private to boss_discounts_push_worker;

create table boss_private.discounts_expiry_subscriptions (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id),
  endpoint_digest bytea not null unique check (octet_length(endpoint_digest) = 32),
  endpoint text check (length(endpoint) between 20 and 2048),
  public_key text check (public_key ~ '^[A-Za-z0-9_-]{87}$'),
  auth_secret text check (auth_secret ~ '^[A-Za-z0-9_-]{22}$'),
  check ((endpoint is null and public_key is null and auth_secret is null)
    or (endpoint is not null and public_key is not null and auth_secret is not null
      and endpoint_digest = sha256(convert_to(endpoint, 'UTF8'))))
);
create index discounts_expiry_subscriptions_person_idx
  on boss_private.discounts_expiry_subscriptions(person_id);

create table boss_private.discounts_expiry_deliveries (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references boss_private.discounts_expiry_subscriptions(id) on delete cascade,
  membership_id uuid not null references public.discount_memberships(id),
  expires_at timestamptz not null,
  days_before integer not null check (days_before in (1,2,3,4,5,6,7,30)),
  status text not null default 'sending' check (status in ('sending','retry','sent','failed')),
  attempts integer not null default 1 check (attempts between 1 and 5),
  lease_id uuid,
  due_at timestamptz not null,
  unique (subscription_id, membership_id, expires_at, days_before)
);
create index discounts_expiry_deliveries_membership_idx
  on boss_private.discounts_expiry_deliveries(membership_id);
alter table boss_private.discounts_expiry_subscriptions enable row level security;
alter table boss_private.discounts_expiry_deliveries enable row level security;
revoke all on boss_private.discounts_expiry_subscriptions, boss_private.discounts_expiry_deliveries
  from public, anon, authenticated, service_role, boss_payment_worker, boss_discounts_push_worker;

create or replace function boss_private.discounts_reminder_preference(p_enabled boolean)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare actor uuid;
begin
  perform boss_private.require_live_auth();
  actor := boss_private.current_person_id();
  if actor is null or not boss_private.notification_person_active(actor) then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  if p_enabled is not null then
    insert into public.notification_preferences(person_id, channel, category, enabled)
    values (actor, 'push', 'discounts_expiry', p_enabled)
    on conflict (person_id, organization_id, team_id, channel, category)
    do update set enabled = excluded.enabled, updated_at = clock_timestamp();
  end if;
  if p_enabled is false then
    update boss_private.discounts_expiry_subscriptions
    set endpoint = null, public_key = null, auth_secret = null
    where person_id = actor and endpoint is not null;
  end if;
  return coalesce((select enabled from public.notification_preferences
    where person_id = actor and channel = 'push' and category = 'discounts_expiry'
    and organization_id is null and team_id is null), false);
end
$$;

create function boss_private.discounts_expiry_push_subscription(
  p_endpoint text, p_public_key text, p_auth_secret text
) returns boolean language plpgsql security definer set search_path = '' as $$
declare actor uuid; fingerprint bytea; opted_in boolean;
begin
  perform boss_private.require_live_auth();
  actor := boss_private.current_person_id();
  if actor is null or not boss_private.notification_person_active(actor) then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  if p_endpoint is null or length(p_endpoint) > 2048 or p_endpoint !~
    '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|([a-z0-9-]+\.)?notify\.windows\.com)/[A-Za-z0-9_.?&=%:/~,+-]+$'
  then return false; end if;
  fingerprint := sha256(convert_to(p_endpoint, 'UTF8'));
  if p_public_key is null and p_auth_secret is null then
    update boss_private.discounts_expiry_subscriptions
    set endpoint = null, public_key = null, auth_secret = null
    where endpoint_digest = fingerprint and person_id = actor;
    return true;
  end if;
  if p_public_key is null or p_public_key !~ '^[A-Za-z0-9_-]{87}$'
    or p_auth_secret is null or p_auth_secret !~ '^[A-Za-z0-9_-]{22}$' then return false; end if;
  -- Serialize enrollment with account opt-out so a completed opt-out leaves no keys.
  select enabled into opted_in from public.notification_preferences
  where person_id = actor and channel = 'push' and category = 'discounts_expiry'
    and organization_id is null and team_id is null for update;
  if opted_in is not true then return false; end if;
  insert into boss_private.discounts_expiry_subscriptions as s(person_id, endpoint_digest, endpoint, public_key, auth_secret)
  values (actor, fingerprint, p_endpoint, p_public_key, p_auth_secret)
  on conflict (endpoint_digest) do update set endpoint = excluded.endpoint,
    public_key = excluded.public_key, auth_secret = excluded.auth_secret
  where s.person_id = excluded.person_id;
  return found;
end
$$;

create function public.boss_discounts_expiry_push_subscription(
  p_endpoint text, p_public_key text default null, p_auth_secret text default null
) returns boolean language sql security invoker set search_path = '' as $$
  select boss_private.discounts_expiry_push_subscription(p_endpoint, p_public_key, p_auth_secret)
$$;

-- Keep eligibility and timing shared between the existing scheduler contract
-- and the worker. Limit the worker after excluding delivered slots.
create function boss_private.discounts_expiry_candidates(
  p_at timestamptz, p_membership uuid default null, p_recipient uuid default null
)
returns table(recipient uuid, membership_id uuid, expires_at timestamptz, days_before integer)
language sql volatile security definer set search_path = '' as $$
  with expiring as (
    select m.id, m.subject_type, m.subject_id, s.ends_at, s.organization_id,
      ceil(extract(epoch from s.ends_at - p_at) / 86400)::integer as days_before
    from public.discount_memberships m
    join lateral (
      select d.ends_at, d.organization_id from public.discount_member_sources d
      where d.membership_id = m.id and boss_private.discount_source_valid(d.id)
      order by d.ends_at desc, d.id limit 1
    ) s on true
    where p_at is not null and s.ends_at > p_at and s.ends_at <= p_at + interval '720 hours'
      and (p_membership is null or m.id = p_membership)
  )
  select preference.person_id, e.id, e.ends_at, e.days_before
  from expiring e
  join public.notification_preferences preference
    on preference.channel = 'push' and preference.category = 'discounts_expiry' and preference.enabled
  where e.days_before in (1,2,3,4,5,6,7,30)
    and (p_recipient is null or preference.person_id = p_recipient)
    and boss_private.notification_person_active(preference.person_id)
    and boss_private.notification_preference(preference.person_id, e.organization_id,
      null, 'push', 'discounts_expiry', false)
    and boss_private.discount_subject(preference.person_id, e.subject_type, e.subject_id, true)
$$;

create or replace function boss_private.discounts_expiry_due(p_at timestamptz, p_limit integer)
returns table(recipient uuid, membership_id uuid, expires_at timestamptz, days_before integer)
language sql volatile security definer set search_path = '' as $$
  select c.recipient, c.membership_id, c.expires_at, c.days_before
  from boss_private.discounts_expiry_candidates(p_at) c
  order by c.expires_at, c.membership_id, c.recipient
  limit least(greatest(coalesce(p_limit, 1), 1), 100)
$$;

create function boss_private.discounts_expiry_push_claim(p_limit integer) returns jsonb
language sql security definer set search_path = '' as $$
  with due as (
    select s.id as subscription_id, c.membership_id, c.expires_at, c.days_before
    from boss_private.discounts_expiry_candidates(clock_timestamp()) c
    join boss_private.discounts_expiry_subscriptions s on s.person_id = c.recipient and s.endpoint is not null
    left join boss_private.discounts_expiry_deliveries d
      on (d.subscription_id, d.membership_id, d.expires_at, d.days_before)
        = (s.id, c.membership_id, c.expires_at, c.days_before)
    where d.id is null or (d.status in ('sending','retry') and d.attempts < 5 and d.due_at <= now())
    order by c.expires_at, c.membership_id, s.id
    limit least(greatest(coalesce(p_limit, 1), 1), 32)
  ), claimed as (
    insert into boss_private.discounts_expiry_deliveries as d(
      subscription_id, membership_id, expires_at, days_before, lease_id, due_at
    )
    select subscription_id, membership_id, expires_at, days_before, gen_random_uuid(), now() + interval '5 minutes'
    from due
    on conflict (subscription_id, membership_id, expires_at, days_before) do update
      set lease_id = excluded.lease_id, due_at = excluded.due_at, status = 'sending', attempts = d.attempts + 1
      where d.status in ('sending','retry') and d.attempts < 5 and d.due_at <= now()
    returning d.id, d.lease_id
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'lease_id', lease_id)), '[]'::jsonb)
  from claimed
$$;

-- Return credentials only after rechecking the live lease and current eligibility.
create function boss_private.discounts_expiry_push_authorize(p_id uuid, p_lease uuid) returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object('endpoint', s.endpoint, 'public_key', s.public_key, 'auth_secret', s.auth_secret)
  from boss_private.discounts_expiry_deliveries d
  join boss_private.discounts_expiry_subscriptions s on s.id = d.subscription_id and s.endpoint is not null
  where d.id = p_id and d.lease_id = p_lease and d.status = 'sending' and d.due_at > now()
    and exists (
      select 1 from boss_private.discounts_expiry_candidates(clock_timestamp(), d.membership_id, s.person_id) c
      where (c.expires_at, c.days_before) = (d.expires_at, d.days_before)
    )
$$;

create function boss_private.discounts_expiry_push_finish(p_id uuid, p_lease uuid, p_result text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare subscription uuid;
begin
  if p_result is null or p_result not in ('sent','failed','retry','expired_subscription') then return false; end if;
  update boss_private.discounts_expiry_deliveries
  set status = case when p_result = 'sent' then 'sent'
    when p_result = 'retry' and attempts < 5 then 'retry' else 'failed' end,
    lease_id = null, due_at = now() + (attempts * interval '1 minute')
  where id = p_id and lease_id = p_lease and status = 'sending'
  returning subscription_id into subscription;
  if not found then return false; end if;
  if p_result = 'expired_subscription' then
    update boss_private.discounts_expiry_subscriptions
    set endpoint = null, public_key = null, auth_secret = null where id = subscription;
  end if;
  return true;
end
$$;

create function public.boss_discounts_expiry_push_claim(p_limit integer) returns jsonb
language sql security invoker set search_path = '' as $$
  select boss_private.discounts_expiry_push_claim(p_limit)
$$;
create function public.boss_discounts_expiry_push_authorize(p_id uuid, p_lease uuid) returns jsonb
language sql security invoker set search_path = '' as $$
  select boss_private.discounts_expiry_push_authorize(p_id, p_lease)
$$;
create function public.boss_discounts_expiry_push_finish(p_id uuid, p_lease uuid, p_result text)
returns boolean language sql security invoker set search_path = '' as $$
  select boss_private.discounts_expiry_push_finish(p_id, p_lease, p_result)
$$;

revoke all on function boss_private.discounts_expiry_candidates(timestamptz,uuid,uuid),
  boss_private.discounts_expiry_push_subscription(text,text,text), public.boss_discounts_expiry_push_subscription(text,text,text),
  boss_private.discounts_expiry_push_claim(integer), public.boss_discounts_expiry_push_claim(integer),
  boss_private.discounts_expiry_push_authorize(uuid,uuid), public.boss_discounts_expiry_push_authorize(uuid,uuid),
  boss_private.discounts_expiry_push_finish(uuid,uuid,text), public.boss_discounts_expiry_push_finish(uuid,uuid,text)
  from public, anon, authenticated, service_role, boss_payment_worker, boss_discounts_push_worker;
grant execute on function boss_private.discounts_expiry_push_subscription(text,text,text),
  public.boss_discounts_expiry_push_subscription(text,text,text) to authenticated;
grant execute on function boss_private.discounts_expiry_push_claim(integer), public.boss_discounts_expiry_push_claim(integer),
  boss_private.discounts_expiry_push_authorize(uuid,uuid), public.boss_discounts_expiry_push_authorize(uuid,uuid),
  boss_private.discounts_expiry_push_finish(uuid,uuid,text), public.boss_discounts_expiry_push_finish(uuid,uuid,text)
  to boss_discounts_push_worker;
