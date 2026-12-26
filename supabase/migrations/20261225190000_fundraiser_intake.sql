-- Generated page sets have no payment adapters, checkout records or wallet grants.
-- Use only operator-approved, public display labels. They are never resolved to
-- canonical people, youth enrollments or a beneficiary's cash account.
create schema boss_intake_public;
revoke all on schema boss_intake_public from public, anon, authenticated, service_role, boss_payment_worker;
grant usage on schema boss_intake_public to anon, authenticated;

create table boss_private.intake_sets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  created_by uuid not null references public.people(id),
  created_at timestamptz not null default clock_timestamp(),
  source_id uuid references boss_private.intake_sets(id),
  intake jsonb not null,
  status text not null default 'active' check (status in ('active', 'paused', 'ended')),
  version integer not null default 1 check (version > 0),
  ends_on date not null,
  payout_route text generated always as (case intake->>'purpose'
    when 'camp' then 'parent_boss_bucks_then_organization'
    else 'designated_purpose' end) stored,
  personal_cash boolean not null default false check (not personal_cash)
);
create index intake_sets_owner on boss_private.intake_sets (created_by, created_at desc, id);
create index intake_sets_org on boss_private.intake_sets (organization_id, created_at desc, id);
create index intake_sets_source on boss_private.intake_sets (source_id);

create table boss_private.intake_pages (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references boss_private.intake_sets(id),
  ordinal integer not null check (ordinal > 0),
  display_name text not null check (length(btrim(display_name)) between 1 and 60),
  unique (set_id, ordinal)
);

-- An exact retry gets the original result, including the same page IDs.
create table boss_private.intake_receipts (
  actor_id uuid not null references public.people(id),
  request_id uuid not null,
  input_hash bytea not null,
  result jsonb not null,
  primary key (actor_id, request_id)
);

alter table boss_private.intake_sets enable row level security;
alter table boss_private.intake_pages enable row level security;
alter table boss_private.intake_receipts enable row level security;
revoke all on boss_private.intake_sets, boss_private.intake_pages, boss_private.intake_receipts
  from public, anon, authenticated, service_role, boss_payment_worker;

-- Explicit approval on the active fundraising module. Existing organizations
-- remain opted out. A suspension or revocation hides every generated link.
create function boss_private.intake_approved(org uuid)
returns boolean language sql volatile security invoker set search_path = '' as $$
  select boss_private.fundraising_module(org, 'fundraising')
    and boss_private.fundraising_module(org, 'money_board')
    and exists (
      select from public.organization_modules m
      join public.modules c on c.id = m.module_id and c.key = 'fundraising'
      where m.organization_id = org and m.status = 'active'
        and m.starts_at <= clock_timestamp() and (m.ends_at is null or m.ends_at > clock_timestamp())
        and m.configuration @> '{"intake_approved":true}'
    )
$$;
revoke all on function boss_private.intake_approved(uuid)
  from public, anon, authenticated, service_role, boss_payment_worker;

create function boss_private.intake_can_manage(actor uuid, org uuid)
returns boolean language sql volatile security invoker set search_path = '' as $$
  select actor is not null
    and boss_private.intake_approved(org)
    and boss_private.fundraising_role(actor, 'fundraising.create', org)
    and boss_private.fundraising_role(actor, 'fundraising.publish', org)
    and boss_private.fundraising_role(actor, 'fundraising.manage', org)
    and boss_private.fundraising_role(actor, 'money_board.manage', org)
$$;
revoke all on function boss_private.intake_can_manage(uuid, uuid)
  from public, anon, authenticated, service_role, boss_payment_worker;

create function boss_private.intake_text(value jsonb, max_length integer)
returns boolean language sql immutable security invoker set search_path = '' as $$
  select jsonb_typeof(value) = 'string'
    and length(btrim(value #>> '{}')) between 1 and max_length
    and (value #>> '{}') !~* '[[:cntrl:]]|benefit[[:space:]]*hub'
    and strpos(value #>> '{}', chr(8212)) = 0
$$;
revoke all on function boss_private.intake_text(jsonb, integer)
  from public, anon, authenticated, service_role, boss_payment_worker;

-- Validate again in the database. Direct RPCs cannot add payout instructions,
-- contact information fields, arbitrary URLs or alternate sponsor prices.
create function boss_private.intake_valid(payload jsonb)
returns boolean language plpgsql immutable security invoker set search_path = '' as $$
declare
  fields constant text[] := array['orgType','name','why','goal','photo','youtube','roster','support','board','purpose','endsOn'];
  photo text := payload->>'photo';
  board jsonb := payload->'board';
begin
  return jsonb_typeof(payload) = 'object' and payload ?& fields and payload - fields = '{}'
    and payload->>'orgType' in ('school_team', 'church', 'nonprofit', 'individual')
    and payload->>'purpose' in ('designated', 'camp')
    and boss_private.intake_text(payload->'name', 120)
    and boss_private.intake_text(payload->'why', 1200)
    and (payload->'goal')::text ~ '^[1-9][0-9]{0,8}$'
    and (payload->>'goal')::integer <= 100000000
    and payload->>'endsOn' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    and (photo is null or (
      length(photo) <= 500000
      and photo ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]+={0,2}$'
      and right(encode(decode(right(photo, 8), 'base64'), 'hex'), 4) = 'ffd9'
      and (length(photo) - 23) % 4 = 0
    ))
    and jsonb_array_length(payload->'youtube') <= 3
    and not exists (select from jsonb_array_elements_text(payload->'youtube') v
      where v is null or v !~ '^https://www[.]youtube[.]com/watch[?]v=[A-Za-z0-9_-]{11}$')
    and jsonb_array_length(payload->'roster') between 1 and 200
    and not exists (select from jsonb_array_elements(payload->'roster') n
      where boss_private.intake_text(n, 60) is not true or n::text like '%@%')
    and jsonb_array_length(payload->'support') between 1 and 12
    and not exists (select from jsonb_array_elements(payload->'support') amount
      where amount::text !~ '^[1-9][0-9]{0,5}$' or amount::integer > 100000)
    and (select count(distinct amount) from jsonb_array_elements(payload->'support') amount)
      = jsonb_array_length(payload->'support')
    and jsonb_typeof(board) = 'object' and board ?& array['enabled','count','step']
    and board - array['enabled','count','step'] = '{}'
    and jsonb_typeof(board->'enabled') = 'boolean'
    and (board->'count')::text ~ '^[0-9]{1,3}$' and (board->>'count')::integer between 3 and 120
    and (board->'step')::text ~ '^[0-9]{1,3}$' and (board->>'step')::integer between 1 and 100;
exception when data_exception then
  return false;
end
$$;
revoke all on function boss_private.intake_valid(jsonb)
  from public, anon, authenticated, service_role, boss_payment_worker;
alter table boss_private.intake_sets
  add constraint intake_sets_valid check (boss_private.intake_valid(intake) is true);

create function boss_private.intake_mutate(command jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid;
  org uuid;
  request uuid;
  action text := command->>'action';
  hash bytea;
  receipt boss_private.intake_receipts;
  target boss_private.intake_sets;
  fields text[] := array['action','organization_id','request_id'];
  payload jsonb;
  today date;
  closing date;
  response jsonb;
begin
  perform boss_private.games_require_live_auth();
  actor := boss_private.current_person_id();
  if action is null or action not in ('create','duplicate','extend','pause','resume','end')
      or jsonb_typeof(command) is distinct from 'object' or octet_length(command::text) > 640000 then
    raise exception 'Invalid request' using errcode = 'PT422';
  end if;
  if action = 'create' then
    fields := fields || array['intake'];
  else
    fields := fields || array['id','version'];
    if action = 'extend' then fields := fields || array['endsOn']; end if;
  end if;
  if not command ?& fields or command - fields <> '{}' or
      (action <> 'create' and (command->'version')::text !~ '^[1-9][0-9]{0,8}$') then
    raise exception 'Invalid request' using errcode = 'PT422';
  end if;
  org := boss_private.athlete_uuid(command, 'organization_id');
  request := boss_private.athlete_uuid(command, 'request_id');
  perform pg_advisory_xact_lock(hashtextextended('intake:' || actor || ':' || request, 0));
  if action <> 'create' then
    select * into target from boss_private.intake_sets s
    where s.id = boss_private.athlete_uuid(command, 'id') and s.organization_id = org
    for update;
  end if;
  perform boss_private.fundraising_fence(org, actor);
  perform boss_private.games_require_live_auth();
  if actor is distinct from boss_private.current_person_id()
      or boss_private.intake_can_manage(actor, org) is not true then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  hash := sha256(convert_to(command::text, 'UTF8'));
  select * into receipt from boss_private.intake_receipts r
  where r.actor_id = actor and r.request_id = request;
  if found then
    if receipt.input_hash <> hash then
      raise exception 'Request conflict' using errcode = 'PT409';
    end if;
    return receipt.result;
  end if;

  today := (clock_timestamp() at time zone 'UTC')::date;
  if action <> 'create' then
    if target.id is null then
      raise exception 'Fundraiser unavailable' using errcode = 'PT404';
    end if;
    if target.version <> (command->>'version')::integer
        or (action <> 'duplicate' and target.status = 'ended')
        or (action = 'pause' and target.status <> 'active')
        or (action = 'resume' and target.status <> 'paused')
        or (action in ('pause','resume') and target.ends_on < today) then
      raise exception 'Fundraiser changed' using errcode = 'PT409';
    end if;
  end if;

  if action in ('create','duplicate') then
    if action = 'create' then
      payload := command->'intake';
      closing := (payload->>'endsOn')::date;
      if closing not between today and today + 365 then
        raise exception 'Invalid end date' using errcode = 'PT422';
      end if;
    else
      -- An independent copy gets new page IDs and its own closing date.
      closing := greatest(target.ends_on, today + 30);
      payload := target.intake || jsonb_build_object('endsOn', closing);
    end if;
    insert into boss_private.intake_sets(organization_id, created_by, source_id, intake, ends_on)
      values (org, actor, target.id, payload, closing)
      returning * into target;
    insert into boss_private.intake_pages(set_id, ordinal, display_name)
      select target.id, n, label
      from jsonb_array_elements_text(payload->'roster') with ordinality as roster(label, n);
  else
    if action = 'extend' then
      closing := (command->>'endsOn')::date;
      if closing is null or command->>'endsOn' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          or closing <= target.ends_on or closing not between today and today + 365 then
        raise exception 'Invalid extension' using errcode = 'PT422';
      end if;
    end if;
    update boss_private.intake_sets s set
      status = case action when 'pause' then 'paused' when 'resume' then 'active'
        when 'end' then 'ended' else s.status end,
      ends_on = coalesce(closing, s.ends_on), version = s.version + 1
    where s.id = target.id returning * into target;
  end if;

  response := jsonb_build_object('id', target.id, 'version', target.version);
  insert into boss_private.intake_receipts(actor_id, request_id, input_hash, result)
    values (actor, request, hash, response);
  insert into public.audit_events(organization_id, actor_person_id, actor_auth_user_id, action,
      resource_type, resource_id, scope_type, scope_id, request_id, after_data)
    values (org, actor, auth.uid(), 'intake.' || action, 'intake_set', target.id,
      'organization', org, request, response);
  return response;
exception when data_exception or check_violation or not_null_violation then
  raise exception 'Invalid fundraiser details' using errcode = 'PT422';
end
$$;

-- The only participant fields returned are the entered public label and an
-- opaque, per-copy page ID. Internal organization and coordinator IDs stay out.
create function boss_private.intake_projection(target boss_private.intake_sets, participant_id uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'id', target.id,
    'status', case when target.ends_on < (now() at time zone 'UTC')::date then 'ended' else target.status end,
    'endsOn', target.ends_on,
    'intake', (target.intake - 'roster') || jsonb_build_object('endsOn', target.ends_on),
    'participants', jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name) order by p.ordinal)
  ) from boss_private.intake_pages p
  where p.set_id = target.id and (participant_id is null or p.id = participant_id)
  having count(*) > 0
$$;
revoke all on function boss_private.intake_projection(boss_private.intake_sets, uuid)
  from public, anon, authenticated, service_role, boss_payment_worker;

create function boss_intake_public.read(set_id uuid, participant_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  page jsonb;
begin
  select boss_private.intake_projection(s, participant_id) into page
    from boss_private.intake_sets s
    where s.id = set_id and s.status = 'active'
      and s.ends_on >= (clock_timestamp() at time zone 'UTC')::date
      and boss_private.intake_approved(s.organization_id);
  if page is null then
    raise exception 'Fundraiser unavailable' using errcode = 'PT404';
  end if;
  return page;
end
$$;

create function boss_private.intake_read(organization_id uuid, set_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid;
  orgs uuid[];
  response jsonb;
begin
  perform boss_private.games_require_live_auth();
  actor := boss_private.current_person_id();
  select array_agg(o.id) into orgs from public.organizations o
  where (intake_read.organization_id is null or o.id = intake_read.organization_id)
    and boss_private.intake_can_manage(actor, o.id);
  if organization_id is not null and orgs is null then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  if set_id is not null then
    select boss_private.intake_projection(s, null) || jsonb_build_object('organizationId', s.organization_id,
        'version', s.version, 'payoutRoute', s.payout_route, 'personalCash', s.personal_cash)
      into response
    from boss_private.intake_sets s where s.organization_id = any(orgs) and s.id = set_id;
    if response is null then
      raise exception 'Fundraiser unavailable' using errcode = 'PT404';
    end if;
    return response;
  end if;
  return jsonb_build_object(
    'organizations', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name)
      order by o.name, o.id) from public.organizations o where o.id = any(orgs)), '[]'::jsonb),
    'sets', coalesce((select jsonb_agg(jsonb_build_object(
      'id', s.id, 'name', s.intake->>'name', 'endsOn', s.ends_on, 'version', s.version,
      'organizationId', s.organization_id, 'participantCount', jsonb_array_length(s.intake->'roster'),
      'status', case when s.ends_on < (now() at time zone 'UTC')::date then 'ended' else s.status end
    ) order by s.created_at desc, s.id) from boss_private.intake_sets s
    where s.organization_id = any(orgs)), '[]'::jsonb)
  );
end
$$;

create function public.boss_intake_public(set_id uuid, participant_id uuid default null)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_intake_public.read(set_id, participant_id)
$$;
create function public.boss_intake_read(organization_id uuid default null, set_id uuid default null)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.intake_read(organization_id, set_id)
$$;
create function public.boss_intake_mutate(command jsonb)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.intake_mutate(command)
$$;

revoke all on function boss_intake_public.read(uuid, uuid), public.boss_intake_public(uuid, uuid),
  boss_private.intake_read(uuid, uuid), public.boss_intake_read(uuid, uuid),
  boss_private.intake_mutate(jsonb), public.boss_intake_mutate(jsonb)
  from public, anon, authenticated, service_role, boss_payment_worker;
grant execute on function boss_intake_public.read(uuid, uuid), public.boss_intake_public(uuid, uuid)
  to anon, authenticated;
grant execute on function boss_private.intake_read(uuid, uuid), public.boss_intake_read(uuid, uuid),
  boss_private.intake_mutate(jsonb), public.boss_intake_mutate(jsonb)
  to authenticated;
