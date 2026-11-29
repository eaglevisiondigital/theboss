-- Engage team coordination. The existing calendar event and attendance response
-- remain the records of an occurrence, an RSVP and an attendance check-in.
create table boss_private.engage_rsvp_capacity (
  event_id uuid not null references public.events(id),
  occurrence_key text not null,
  capacity integer not null check (capacity between 1 and 1000),
  primary key (event_id, occurrence_key)
);
alter table boss_private.engage_rsvp_capacity enable row level security;
revoke all on boss_private.engage_rsvp_capacity from public, anon, authenticated, service_role;

alter table public.attendance_responses drop constraint attendance_responses_status_check;
alter table public.attendance_responses
  add constraint attendance_responses_status_check
    check (status in ('attending', 'not_attending', 'maybe', 'pending', 'unknown', 'waitlisted')),
  add column waitlisted_at timestamptz,
  add constraint attendance_responses_waitlisted_at_check
    check ((status = 'waitlisted') = (waitlisted_at is not null));
create index engage_attendance_waitlist_idx
  on public.attendance_responses (event_id, occurrence_key, waitlisted_at, id)
  where status = 'waitlisted';

create function boss_private.engage_rsvp_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare seats integer;
begin
  if tg_op = 'UPDATE' and new.status = old.status then
    return new;
  end if;
  -- Upserts exercise both triggers. The UPDATE carries the requested status.
  if tg_op = 'INSERT' and exists (
    select 1 from public.attendance_responses r
    where (r.event_id, r.occurrence_key, r.person_id, r.subject_kind) =
      (new.event_id, new.occurrence_key, new.person_id, new.subject_kind)
  ) then
    return new;
  end if;
  new.waitlisted_at := null;
  if new.status <> 'attending' then return new; end if;

  -- The canonical attendance command locks this event before writing. The
  -- capacity command also locks it before changing capacity or promoting.
  perform 1 from public.events e where e.id = new.event_id for update;
  select capacity into seats from boss_private.engage_rsvp_capacity
    where event_id = new.event_id and occurrence_key = case when new.occurrence_mode = 'single' then '*' else new.occurrence_key end;
  if seats is not null and (
    select count(*) from public.attendance_responses r
    where r.event_id = new.event_id and r.occurrence_key = new.occurrence_key and r.status = 'attending'
  ) >= seats then
    new.status := 'waitlisted';
    if tg_op = 'UPDATE' then new.waitlisted_at := old.waitlisted_at; end if;
    new.waitlisted_at := coalesce(new.waitlisted_at, clock_timestamp());
  end if;
  return new;
end $$;

create function boss_private.engage_rsvp_promote(p_event uuid, p_key text) returns void
language plpgsql security definer set search_path = '' as $$
declare occurrence jsonb; seats integer; available integer; promoted public.attendance_responses;
begin
  occurrence := boss_private.attendance_occurrence(p_event, p_key);
  if occurrence is null or occurrence->>'status' not in ('scheduled', 'confirmed')
    or (occurrence->>'end_at')::timestamptz <= now() then return; end if;
  select capacity into seats from boss_private.engage_rsvp_capacity
    where event_id = p_event and occurrence_key = case when (select e.recurrence from public.events e where e.id = p_event) is null then '*' else p_key end;
  available := coalesce(seats, 1000) - (
    select count(*) from public.attendance_responses r
    where r.event_id = p_event and r.occurrence_key = p_key and r.status = 'attending'
  );
  if available <= 0 then return; end if;

  for promoted in
    with next_up as (
      select r.id from public.attendance_responses r
      where r.event_id = p_event and r.occurrence_key = p_key and r.status = 'waitlisted'
        and not r.needs_reconfirmation
        and boss_private.attendance_can_subject(r.responder_person_id, p_event, r.person_id,
          r.participant_id, r.subject_kind, 'respond')
      order by r.waitlisted_at, r.id limit available
    )
    update public.attendance_responses r
    set status = 'attending', waitlisted_at = null, updated_at = now(), version = version + 1
    from next_up where r.id = next_up.id returning r.*
  loop
    insert into public.attendance_response_history
      (organization_id, response_id, version, event_id, occurrence_key, person_id,
       subject_kind, change_kind, snapshot)
    values (promoted.organization_id, promoted.id, promoted.version, p_event, p_key,
      promoted.person_id, promoted.subject_kind, 'response',
      to_jsonb(promoted) || jsonb_build_object('effective_occurrence', occurrence, 'reason_code', 'automatic_waitlist_promotion'));
  end loop;
end $$;

create function boss_private.engage_rsvp_vacancy() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform boss_private.engage_rsvp_promote(old.event_id, old.occurrence_key);
  return new;
end $$;

create trigger engage_rsvp_limit before insert or update of status
  on public.attendance_responses for each row execute function boss_private.engage_rsvp_limit();
create trigger engage_rsvp_vacancy after update of status
  on public.attendance_responses for each row when (old.status = 'attending' and new.status <> 'attending')
  execute function boss_private.engage_rsvp_vacancy();

create function boss_private.engage_team_viewer(p_person uuid, p_team uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select boss_private.notification_person_active(p_person) and exists (
    select 1 from public.teams t join public.organizations o on o.id = t.organization_id
    where t.id = p_team and t.status = 'active' and o.status = 'active'
      and boss_private.comm_feature(o.id, 'communications')
      and (
        boss_private.notification_permission_at(p_person, 'communications.view', o.id, 'team', t.id, now())
        or boss_private.notification_permission_at(p_person, 'events.view', o.id, 'team', t.id, now())
        or (
          boss_private.notification_context_at(p_person, o.id, 'team', t.id, now())
          and (
            boss_private.comm_participant_allowed(p_person, o.id)
            or (boss_private.comm_feature(o.id, 'guardian_visibility') and exists (
              select 1 from public.team_memberships m
              where m.organization_id = o.id and m.team_id = t.id and m.status = 'active'
                and m.starts_at <= now() and (m.ends_at is null or m.ends_at > now())
                and boss_private.notification_guardian(p_person, m.person_id, 'can_receive_communications', now())
            ))
          )
        )
      )
  )
$$;

create function boss_private.engage_team_manage(p_person uuid, p_team uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select boss_private.engage_team_viewer(p_person, p_team) and exists (
    select 1 from public.teams t where t.id = p_team and (
      boss_private.notification_permission_at(p_person, 'communications.manage', t.organization_id, 'team', t.id, now())
      or boss_private.notification_permission_at(p_person, 'events.manage', t.organization_id, 'team', t.id, now())
    )
  )
$$;

create table boss_private.engage_polls (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id),
  author_id uuid not null references public.people(id),
  question text not null check (length(question) between 1 and 200),
  options text[] not null check (cardinality(options) between 2 and 6),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index engage_polls_team_idx on boss_private.engage_polls (team_id, created_at desc);
create table boss_private.engage_poll_votes (
  poll_id uuid not null references boss_private.engage_polls(id),
  person_id uuid not null references public.people(id),
  option_number integer not null check (option_number between 1 and 6),
  primary key (poll_id, person_id)
);
create index engage_poll_votes_count_idx on boss_private.engage_poll_votes (poll_id, option_number);

create table boss_private.engage_outdoor_events (
  event_id uuid primary key references public.events(id),
  latitude numeric(6,4) not null check (latitude between -90 and 90),
  longitude numeric(7,4) not null check (longitude between -180 and 180)
);
create table boss_private.engage_calendar_subscriptions (
  token_hash bytea primary key,
  team_id uuid not null references public.teams(id),
  person_id uuid not null references public.people(id),
  unique (team_id, person_id)
);
do $$ declare relation text; begin
  foreach relation in array array['engage_polls', 'engage_poll_votes', 'engage_outdoor_events', 'engage_calendar_subscriptions']
  loop
    execute format('alter table boss_private.%I enable row level security', relation);
    execute format('revoke all on boss_private.%I from public, anon, authenticated, service_role', relation);
  end loop;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('boss-engage-team-files', 'boss-engage-team-files', false, 5242880,
  array['image/jpeg', 'image/png', 'application/pdf', 'text/plain', 'text/csv']);

create function boss_private.engage_file_scope(p_path text, p_write boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select case when p_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}_[A-Za-z0-9._-]{1,120}$'
    and split_part(p_path, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then case when p_write
      then boss_private.engage_team_manage(boss_private.current_person_id(), split_part(p_path, '/', 1)::uuid)
      else boss_private.engage_team_viewer(boss_private.current_person_id(), split_part(p_path, '/', 1)::uuid)
    end else false end
$$;
-- Listing uses the team folder. Object reads are scoped to that same team.
create policy engage_team_files_read on storage.objects for select to authenticated
  using (bucket_id = 'boss-engage-team-files' and boss_private.engage_file_scope(name, false));
create policy engage_team_files_create on storage.objects for insert to authenticated
  with check (bucket_id = 'boss-engage-team-files' and boss_private.engage_file_scope(name, true));
create policy engage_team_files_remove on storage.objects for delete to authenticated
  using (bucket_id = 'boss-engage-team-files' and boss_private.engage_file_scope(name, true));
revoke all on function boss_private.engage_file_scope(text,boolean) from public, anon, authenticated, service_role;
grant execute on function boss_private.engage_file_scope(text,boolean) to authenticated;

-- Only one team room owns a displayed event. Calendar target membership stays canonical.
create function boss_private.engage_team_events(p_team uuid, p_person uuid, p_from timestamptz, p_to timestamptz)
returns table(event_id uuid, occurrence_key text, feed_id text, title text, start_at timestamptz, end_at timestamptz,
  timezone text, all_day boolean, status text, stamp timestamptz, sequence bigint, latitude numeric, longitude numeric,
  capacity integer, waitlisted integer, can_manage_attendance boolean, can_manage_event boolean)
language sql stable security definer set search_path = '' as $$
  select e.id, key.value, e.id::text || case when e.recurrence is null then '' else '-' || occurrence.occurrence_key end,
    occurrence.title, occurrence.start_at, occurrence.end_at, e.timezone, e.all_day, occurrence.status,
    greatest(e.updated_at, ex.updated_at), e.version + coalesce(ex.version, 0),
    outdoor.latitude, outdoor.longitude, limits.capacity,
    (select count(*)::integer from public.attendance_responses r
      where r.event_id = e.id and r.occurrence_key = key.value and r.status = 'waitlisted'),
    boss_private.attendance_permission(p_person, 'attendance.manage', e.id, true),
    boss_private.calendar_can_manage_event('events.manage', e.id)
  from public.event_targets target
  join public.events e on (e.organization_id, e.id) = (target.organization_id, target.event_id)
  cross join lateral boss_private.calendar_occurrences(e, p_from, p_to) occurrence
  cross join lateral (select boss_private.attendance_effective_key(e.id, occurrence.occurrence_key) value) key
  left join public.event_occurrence_exceptions ex on ex.id = occurrence.exception_id
  left join boss_private.engage_outdoor_events outdoor on outdoor.event_id = e.id
  left join boss_private.engage_rsvp_capacity limits on limits.event_id = e.id and limits.occurrence_key = case when e.recurrence is null then '*' else key.value end
  where target.target_type = 'team' and target.target_id = p_team
    and boss_private.notification_event_visible(e.id, p_person, now())
  order by occurrence.start_at, e.id, occurrence.occurrence_key limit 500
$$;

create table boss_private.engage_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id),
  person_id uuid not null references public.people(id),
  endpoint text not null check (length(endpoint) between 20 and 2048),
  public_key text not null check (public_key ~ '^[A-Za-z0-9_-]{87}$'),
  auth_secret text not null check (auth_secret ~ '^[A-Za-z0-9_-]{22}$'),
  unique (team_id, person_id, endpoint)
);
create table boss_private.engage_push_deliveries (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references boss_private.engage_push_subscriptions(id) on delete cascade,
  notification_id uuid not null references public.notifications(id),
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed', 'suppressed')),
  lease_id uuid,
  due_at timestamptz not null default now(),
  attempts integer not null default 0 check (attempts between 0 and 5),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (subscription_id, notification_id)
);
create index engage_push_due_idx on boss_private.engage_push_deliveries (due_at, id)
  where status in ('queued', 'sending');
alter table boss_private.engage_push_subscriptions enable row level security;
alter table boss_private.engage_push_deliveries enable row level security;
revoke all on boss_private.engage_push_subscriptions, boss_private.engage_push_deliveries from public, anon, authenticated, service_role;

create function boss_private.engage_push_enqueue() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into boss_private.engage_push_deliveries (subscription_id, notification_id)
  select distinct on (s.endpoint) s.id, new.id
  from public.notification_events ne
  join public.event_targets target on target.event_id = ne.source_id and target.target_type = 'team'
  join boss_private.engage_push_subscriptions s on s.team_id = target.target_id and s.person_id = new.recipient_person_id
  where ne.id = new.notification_event_id and ne.source_type = 'event'
    and ne.event_type in ('event.rescheduled', 'event.canceled')
    and boss_private.engage_team_viewer(s.person_id, s.team_id)
  order by s.endpoint, s.id
  on conflict do nothing;
  return new;
end $$;
create trigger engage_push_enqueue after insert on public.notifications
  for each row execute function boss_private.engage_push_enqueue();

create function boss_private.engage_push_claim(p_limit integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare work jsonb;
begin
  with due as (
    select d.id, s.endpoint, s.public_key, s.auth_secret,
      boss_private.engage_team_viewer(s.person_id, s.team_id)
      and boss_private.notification_source_visible(ne, s.person_id)
      and exists (select 1 from public.event_targets target where target.event_id = ne.source_id
        and target.target_type = 'team' and target.target_id = s.team_id) as allowed
    from boss_private.engage_push_deliveries d
    join boss_private.engage_push_subscriptions s on s.id = d.subscription_id
    join public.notifications n on n.id = d.notification_id
    join public.notification_events ne on ne.id = n.notification_event_id
    where d.status in ('queued', 'sending') and d.due_at <= now()
    order by d.due_at, d.id limit least(greatest(coalesce(p_limit, 1), 1), 100)
    for update of d skip locked
  ), claimed as (
    update boss_private.engage_push_deliveries d
    set status = case when due.allowed is not true then 'suppressed'
      when d.attempts >= 5 then 'failed' else 'sending' end,
      lease_id = gen_random_uuid(), attempts = least(d.attempts + 1, 5),
      due_at = now() + interval '1 minute'
    from due where due.id = d.id
    returning d.id, d.status, d.lease_id, due.endpoint, due.public_key, due.auth_secret
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'lease_id', lease_id, 'endpoint', endpoint,
    'public_key', public_key, 'auth_secret', auth_secret))
    filter (where status = 'sending'), '[]'::jsonb) into work from claimed;
  return work;
end $$;

create function boss_private.engage_push_finish(p_id uuid, p_lease uuid, p_result text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_result not in ('sent', 'retry', 'failed') then return false; end if;
  update boss_private.engage_push_deliveries
  set status = case when p_result = 'retry' then case when attempts < 5 then 'queued' else 'failed' end else p_result end,
    sent_at = case when p_result = 'sent' then now() end,
    lease_id = null,
    due_at = now() + (attempts * interval '1 minute')
  where id = p_id and lease_id = p_lease and status = 'sending';
  return found;
end $$;

create function boss_private.engage_team_read(p_team uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare actor uuid; team public.teams; can_manage boolean;
begin
  actor := boss_private.require_admin_actor();
  if p_team is null then
    return (
      select jsonb_build_object('teams', coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by name, id), '[]'::jsonb))
      from (select t.id, t.name from public.teams t where t.status = 'active'
        and boss_private.engage_team_viewer(actor, t.id) order by t.name, t.id limit 100) allowed
    );
  end if;
  if not boss_private.engage_team_viewer(actor, p_team) then raise exception 'Access denied' using errcode = 'PT403'; end if;
  select * into strict team from public.teams where id = p_team;
  can_manage := boss_private.engage_team_manage(actor, p_team);
  return jsonb_build_object('team', jsonb_build_object('id', team.id, 'name', team.name, 'organization_id', team.organization_id),
    'can_manage', can_manage,
    'has_subscription', exists(select 1 from boss_private.engage_calendar_subscriptions where team_id = p_team and person_id = actor),
    'events', (
      select coalesce(jsonb_agg(to_jsonb(x) - 'feed_id' - 'stamp' - 'sequence' ||
        jsonb_build_object('waitlisted', case when x.can_manage_attendance then x.waitlisted end)
        order by x.start_at, x.event_id), '[]'::jsonb)
      from boss_private.engage_team_events(p_team, actor, now() - interval '1 day', now() + interval '60 days') x
    ),
    'polls', (
      select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'question', p.question, 'closed', p.closed_at is not null,
        'vote', (select v.option_number from boss_private.engage_poll_votes v where v.poll_id = p.id and v.person_id = actor),
        'options', (select jsonb_agg(jsonb_build_object('text', opt.label,
          'votes', (select count(*) from boss_private.engage_poll_votes v where v.poll_id = p.id and v.option_number = opt.i))
          order by opt.i) from unnest(p.options) with ordinality opt(label, i))) order by p.created_at desc, p.id), '[]'::jsonb)
      from (select * from boss_private.engage_polls where team_id = p_team order by created_at desc, id limit 50) p
    ),
    'push_records', (
      select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc, r.status), '[]'::jsonb)
      from (
        select d.status, d.created_at, d.sent_at, ne.event_type
        from boss_private.engage_push_subscriptions s
        join boss_private.engage_push_deliveries d on d.subscription_id = s.id
        join public.notifications n on n.id = d.notification_id
        join public.notification_events ne on ne.id = n.notification_event_id
        where s.team_id = p_team and s.person_id = actor
        order by d.created_at desc, d.id limit 20
      ) r
    )
  );
end $$;


create function boss_private.engage_team_mutate(p_team uuid, p_command jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare actor uuid; operation text; event public.events; occurrence jsonb; v_occurrence_key text; v_capacity_key text;
  seats integer; poll boss_private.engage_polls; options text[]; v_option_number integer;
  question text; v_endpoint text; token text; v_latitude numeric; v_longitude numeric;
begin
  actor := boss_private.require_admin_actor();
  if not boss_private.engage_team_viewer(actor, p_team) then raise exception 'Access denied' using errcode = 'PT403'; end if;
  if jsonb_typeof(p_command) is distinct from 'object' or octet_length(p_command::text) > 8192 then
    raise exception 'Invalid Engage command' using errcode = 'PT422';
  end if;
  operation := p_command->>'operation';

  if operation = 'calendar.subscribe' then
    token := p_command->>'token';
    if token is null or token !~ '^[0-9a-f]{64}$' then raise exception 'Invalid subscription' using errcode = 'PT422'; end if;
    insert into boss_private.engage_calendar_subscriptions (team_id, person_id, token_hash)
    values (p_team, actor, sha256(convert_to(token, 'UTF8')))
    on conflict (team_id, person_id) do update set token_hash = excluded.token_hash;
  elsif operation = 'calendar.unsubscribe' then
    delete from boss_private.engage_calendar_subscriptions where team_id = p_team and person_id = actor;
  elsif operation in ('push.subscribe', 'push.unsubscribe') then
    v_endpoint := p_command->>'endpoint';
    if v_endpoint is null or length(v_endpoint) > 2048 or v_endpoint !~
      '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|notify\.windows\.com|[a-z0-9-]+\.notify\.windows\.com)/[A-Za-z0-9_.?&=%:/~,+-]+$' then
      raise exception 'Unsupported push endpoint' using errcode = 'PT422';
    end if;
    if operation = 'push.subscribe' then
      -- A browser endpoint follows the signed-in account even on shared devices.
      perform pg_advisory_xact_lock(hashtextextended('engage-push:' || v_endpoint, 0));
      delete from boss_private.engage_push_subscriptions s where s.endpoint = v_endpoint and s.person_id <> actor;
      insert into boss_private.engage_push_subscriptions (team_id, person_id, endpoint, public_key, auth_secret)
        values (p_team, actor, v_endpoint, p_command->>'public_key', p_command->>'auth_secret')
        on conflict (team_id, person_id, endpoint) do update
        set public_key = excluded.public_key, auth_secret = excluded.auth_secret;
    else
      delete from boss_private.engage_push_subscriptions s where s.team_id = p_team and s.person_id = actor and s.endpoint = v_endpoint;
    end if;
  elsif operation in ('rsvp.capacity', 'event.weather') then
    select e.* into event from public.events e
      join public.event_targets t on t.event_id = e.id and t.target_type = 'team' and t.target_id = p_team
      where e.id = (p_command->>'event_id')::uuid for update of e;
    if not found then raise exception 'Access denied' using errcode = 'PT403'; end if;
    if operation = 'rsvp.capacity' then
      if not boss_private.attendance_permission(actor, 'attendance.manage', event.id, true) then
        raise exception 'Access denied' using errcode = 'PT403';
      end if;
      v_occurrence_key := boss_private.attendance_effective_key(event.id, p_command->>'occurrence_key');
      occurrence := boss_private.attendance_occurrence(event.id, v_occurrence_key);
      v_capacity_key := case when event.recurrence is null then '*' else v_occurrence_key end;
      seats := (p_command->>'capacity')::integer;
      if occurrence is null or occurrence->>'status' not in ('scheduled', 'confirmed')
        or (occurrence->>'end_at')::timestamptz <= now() or seats not between 1 and 1000 then
        raise exception 'Invalid attendance capacity' using errcode = 'PT422';
      end if;
      if seats < (select count(*) from public.attendance_responses r where r.event_id = event.id
        and r.occurrence_key = v_occurrence_key and r.status = 'attending') then
        raise exception 'Capacity is below confirmed attendance' using errcode = 'PT409';
      end if;
      if seats is null then
        delete from boss_private.engage_rsvp_capacity c where c.event_id = event.id and c.occurrence_key = v_capacity_key;
      else
        insert into boss_private.engage_rsvp_capacity (event_id, occurrence_key, capacity) values (event.id, v_capacity_key, seats)
        on conflict on constraint engage_rsvp_capacity_pkey do update set capacity = excluded.capacity;
      end if;
      perform boss_private.engage_rsvp_promote(event.id, v_occurrence_key);
    else
      if not boss_private.calendar_can_manage_event('events.manage', event.id) then raise exception 'Access denied' using errcode = 'PT403'; end if;
      v_latitude := (p_command->>'latitude')::numeric;
      v_longitude := (p_command->>'longitude')::numeric;
      if (v_latitude is null) <> (v_longitude is null) or v_latitude not between -90 and 90 or v_longitude not between -180 and 180 then
        raise exception 'Invalid weather coordinates' using errcode = 'PT422';
      end if;
      if v_latitude is null then
        delete from boss_private.engage_outdoor_events where event_id = event.id;
      else
        insert into boss_private.engage_outdoor_events (event_id, latitude, longitude) values (event.id, v_latitude, v_longitude)
        on conflict (event_id) do update set latitude = excluded.latitude, longitude = excluded.longitude;
      end if;
    end if;
  elsif operation = 'poll.create' then
    if not boss_private.engage_team_manage(actor, p_team) then raise exception 'Access denied' using errcode = 'PT403'; end if;
    question := btrim(p_command->>'question');
    if jsonb_typeof(p_command->'options') is distinct from 'array'
      or question is null or length(question) not between 1 and 200 then
      raise exception 'Invalid poll' using errcode = 'PT422';
    end if;
    if jsonb_array_length(p_command->'options') not between 2 and 6 or exists(
      select 1 from jsonb_array_elements(p_command->'options') val where jsonb_typeof(val) <> 'string'
        or length(btrim(val #>> '{}')) not between 1 and 100
    ) then raise exception 'Invalid poll options' using errcode = 'PT422'; end if;
    select array_agg(btrim(value) order by position) into options
      from jsonb_array_elements_text(p_command->'options') with ordinality opt(value, position);
    if cardinality(options) <> (select count(distinct lower(label)) from unnest(options) label) then
      raise exception 'Duplicate poll options' using errcode = 'PT422';
    end if;
    insert into boss_private.engage_polls (id, team_id, author_id, question, options)
      values ((p_command->>'poll_id')::uuid, p_team, actor, question, options)
      on conflict (id) do nothing;
  elsif operation in ('poll.vote', 'poll.close') then
    select * into poll from boss_private.engage_polls where id = (p_command->>'poll_id')::uuid and team_id = p_team for update;
    if not found then raise exception 'Access denied' using errcode = 'PT403'; end if;
    if operation = 'poll.close' then
      if not boss_private.engage_team_manage(actor, p_team) then raise exception 'Access denied' using errcode = 'PT403'; end if;
      update boss_private.engage_polls set closed_at = now() where id = poll.id and closed_at is null;
    else
      v_option_number := (p_command->>'option_number')::integer;
      if poll.closed_at is not null then raise exception 'Poll has closed' using errcode = 'PT409'; end if;
      if v_option_number is null or v_option_number not between 1 and cardinality(poll.options) then
        raise exception 'Invalid vote' using errcode = 'PT422';
      end if;
      insert into boss_private.engage_poll_votes (poll_id, person_id, option_number) values (poll.id, actor, v_option_number)
        on conflict on constraint engage_poll_votes_pkey do update set option_number = excluded.option_number;
    end if;
  else
    raise exception 'Invalid Engage command' using errcode = 'PT422';
  end if;
  return jsonb_build_object('ok', true);
exception when invalid_text_representation or numeric_value_out_of_range or not_null_violation or check_violation then
  raise exception 'Invalid Engage command' using errcode = 'PT422';
end $$;

-- Calendar clients use a scoped bearer URL and need no account cookie.
create schema boss_engage_public;
revoke all on schema boss_engage_public from public, anon, authenticated, service_role;
grant usage on schema boss_engage_public to anon, authenticated;

create function boss_engage_public.engage_team_calendar(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare subscription boss_private.engage_calendar_subscriptions;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into subscription from boss_private.engage_calendar_subscriptions where token_hash = sha256(convert_to(p_token, 'UTF8'));
  if not found or not boss_private.engage_team_viewer(subscription.person_id, subscription.team_id) then return null; end if;
  return jsonb_build_object('name', (select name from public.teams where id = subscription.team_id),
    'events', (
      select coalesce(jsonb_agg(jsonb_build_object('id', x.feed_id, 'title', x.title, 'start_at', x.start_at, 'end_at', x.end_at,
        'timezone', x.timezone, 'all_day', x.all_day, 'status', x.status, 'stamp', x.stamp, 'sequence', x.sequence)
        order by x.start_at, x.feed_id), '[]'::jsonb)
      from boss_private.engage_team_events(subscription.team_id, subscription.person_id,
        now() - interval '30 days', now() + interval '180 days') x
    ));
end $$;

create function public.boss_engage_team_read(p_team uuid default null) returns jsonb
language sql stable security invoker set search_path = '' as $$ select boss_private.engage_team_read(p_team) $$;
create function public.boss_engage_team_mutate(p_team uuid, p_command jsonb) returns jsonb
language sql security invoker set search_path = '' as $$ select boss_private.engage_team_mutate(p_team, p_command) $$;
create function public.boss_engage_team_calendar(p_token text) returns jsonb
language sql stable security invoker set search_path = '' as $$ select boss_engage_public.engage_team_calendar(p_token) $$;
create function public.boss_engage_push_claim(p_limit integer) returns jsonb
language sql security invoker set search_path = '' as $$ select boss_private.engage_push_claim(p_limit) $$;
create function public.boss_engage_push_finish(p_id uuid, p_lease uuid, p_result text) returns boolean
language sql security invoker set search_path = '' as $$ select boss_private.engage_push_finish(p_id, p_lease, p_result) $$;

revoke all on function boss_private.engage_rsvp_limit(), boss_private.engage_rsvp_promote(uuid,text),
  boss_private.engage_rsvp_vacancy(), boss_private.engage_team_viewer(uuid,uuid), boss_private.engage_team_manage(uuid,uuid),
  boss_private.engage_team_events(uuid,uuid,timestamptz,timestamptz), boss_private.engage_push_enqueue()
  from public, anon, authenticated, service_role;
revoke all on function public.boss_engage_team_read(uuid), boss_private.engage_team_read(uuid),
  public.boss_engage_team_mutate(uuid,jsonb), boss_private.engage_team_mutate(uuid,jsonb),
  public.boss_engage_team_calendar(text), boss_engage_public.engage_team_calendar(text),
  public.boss_engage_push_claim(integer), boss_private.engage_push_claim(integer),
  public.boss_engage_push_finish(uuid,uuid,text), boss_private.engage_push_finish(uuid,uuid,text)
  from public, anon, authenticated, service_role;
grant execute on function public.boss_engage_team_read(uuid), boss_private.engage_team_read(uuid),
  public.boss_engage_team_mutate(uuid,jsonb), boss_private.engage_team_mutate(uuid,jsonb) to authenticated;
grant execute on function public.boss_engage_team_calendar(text), boss_engage_public.engage_team_calendar(text) to anon, authenticated;
grant execute on function public.boss_engage_push_claim(integer), boss_private.engage_push_claim(integer),
  public.boss_engage_push_finish(uuid,uuid,text), boss_private.engage_push_finish(uuid,uuid,text) to service_role;
