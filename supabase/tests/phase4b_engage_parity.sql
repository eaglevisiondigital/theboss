-- Synthetic team-space acceptance through the signed RPCs. All fixtures roll back.
begin;
create temp table engage_fixture (name text primary key, event_id uuid);
create temp table engage_assertions (label text primary key) on commit drop;
grant select, insert on engage_fixture to authenticated;
grant insert on engage_assertions to authenticated, anon, service_role;
create function pg_temp.id(label text) returns uuid language sql immutable as $$
  select md5('engage-parity:' || label)::uuid
$$;
create function pg_temp.actor(label text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('sub', pg_temp.id('auth-' || label),
    'role', 'authenticated', 'is_anonymous', false, 'session_id', pg_temp.id('session-' || label))::text, true)
$$;
create function pg_temp.proof(label text, ok boolean) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'FAIL %', label; end if;
  insert into pg_temp.engage_assertions values (label);
  raise notice 'PASS %', label;
end $$;
create function pg_temp.denied(label text, statement text, sql_code text) returns void language plpgsql as $$
begin
  begin execute statement;
  exception when others then
    if sqlstate <> sql_code then raise; end if;
    perform pg_temp.proof(label, true);
    return;
  end;
  raise exception 'FAIL % unexpectedly permitted', label;
end $$;
create function pg_temp.start_at(hours integer default 0) returns timestamptz language sql stable as $$
  select date_trunc('day', now()) + interval '3 days 16 hours' + hours * interval '1 hour'
$$;
create function pg_temp.event_command(op text, hours integer, wanted_status text, include_version boolean default false) returns jsonb
language sql stable as $$
  select jsonb_build_object('operation', op, 'input', jsonb_build_object('organization_id', pg_temp.id('org'),
    'title', 'Synthetic outdoor practice', 'event_type_key', 'practice',
    'start_at', to_char(pg_temp.start_at(hours) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'end_at', to_char((pg_temp.start_at(hours) + interval '1 hour') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'timezone', 'UTC', 'all_day', false, 'status', wanted_status, 'visibility', 'member',
    'publication_state', 'unpublished', 'rsvp_mode', 'required', 'audience', jsonb_build_array('participants', 'guardians'),
    'targets', jsonb_build_array(jsonb_build_object('target_type','team','target_id',pg_temp.id('team'))), 'reminders', '[]'::jsonb)
    || case when include_version then jsonb_build_object('event_id', (select event_id from engage_fixture where name = 'event'), 'expected_version', hours + 1)
      else '{}'::jsonb end)
$$;
create function pg_temp.rsvp(label text, wanted_status text, revision integer) returns jsonb language sql stable as $$
  select jsonb_build_object('operation', 'response.set', 'input', jsonb_build_object(
    'event_id', (select event_id from engage_fixture where name = 'event'),
    'occurrence_key', to_char(pg_temp.start_at() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS'),
    'person_id', pg_temp.id(label), 'participant_id', pg_temp.id('participant-' || label),
    'subject_kind', 'participant', 'status', wanted_status, 'expected_version', revision))
$$;
grant execute on function pg_temp.id(text), pg_temp.actor(text), pg_temp.proof(text,boolean),
  pg_temp.denied(text,text,text), pg_temp.start_at(integer), pg_temp.event_command(text,integer,text,boolean),
  pg_temp.rsvp(text,text,integer) to authenticated, anon, service_role;

insert into public.people (id, display_name, date_of_birth)
select pg_temp.id(label), 'Synthetic club ' || label, '1990-01-01'::date
from unnest(array['admin','player1','player2','player3','visitor']) label;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id('auth-' || label), label || '@engage.example.invalid', now() - interval '2 days'
from unnest(array['admin','player1','player2','player3','visitor']) label;
insert into auth.sessions (id, user_id)
select pg_temp.id('session-' || label), pg_temp.id('auth-' || label)
from unnest(array['admin','player1','player2','player3','visitor']) label;
insert into public.user_accounts (person_id, auth_user_id, account_status)
select pg_temp.id(label), pg_temp.id('auth-' || label), 'active'
from unnest(array['admin','player1','player2','player3','visitor']) label;
insert into public.organizations (id, name, slug) values (pg_temp.id('org'), 'Synthetic club', 'synthetic-engage-parity');
insert into public.teams (id, organization_id, name, slug, status)
values (pg_temp.id('team'), pg_temp.id('org'), 'Synthetic Owls', 'engage-parity-team', 'active'),
  (pg_temp.id('other-team'), pg_temp.id('org'), 'Synthetic Bears', 'engage-parity-other-team', 'active');
insert into public.participants (id, person_id)
select pg_temp.id('participant-' || label), pg_temp.id(label) from unnest(array['player1','player2','player3']) label;
insert into public.team_memberships (organization_id, team_id, person_id, participant_id, membership_type, starts_at, created_at)
select pg_temp.id('org'), pg_temp.id('team'), pg_temp.id(label), pg_temp.id('participant-' || label),
  'athlete', now() - interval '2 days', now() - interval '2 days'
from unnest(array['player1','player2','player3']) label;
insert into public.role_assignments (person_id, role_id, scope_type, scope_id, organization_id, starts_at, created_at)
select pg_temp.id('admin'), id, 'organization', pg_temp.id('org'), pg_temp.id('org'),
  now() - interval '2 days', now() - interval '2 days'
from public.roles where key = 'organization_administrator';
insert into public.organization_modules (organization_id, module_id, status, configuration, starts_at)
select pg_temp.id('org'), id, 'active', case when key = 'messaging' then '{"participant_messaging":true}'::jsonb else '{}'::jsonb end,
  now() - interval '2 days' from public.modules where key in ('calendar','messaging');

set local role authenticated;
select pg_temp.actor('admin');
insert into engage_fixture values ('event',
  (public.boss_calendar_mutate(pg_temp.event_command('event.create', 0, 'scheduled'), pg_temp.id('create'))->>'resource_id')::uuid);
select pg_temp.proof('canonical event created in correct team room',
  jsonb_array_length(public.boss_engage_team_read(pg_temp.id('team'))->'events') = 1);
select public.boss_attendance_mutate(jsonb_build_object('operation','attendance.configure','input',jsonb_build_object(
  'organization_id', pg_temp.id('org'),'configuration','{"attendance":true,"rsvp":true,"participant_self_response":true,"checkin":true,"minimum_self_response_age":18}'::jsonb)), pg_temp.id('enable'));
select public.boss_engage_team_mutate(pg_temp.id('team'), jsonb_build_object('operation','rsvp.capacity',
  'event_id',(select event_id from engage_fixture where name = 'event'),
  'occurrence_key',to_char(pg_temp.start_at() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS'),'capacity',1));
select public.boss_engage_team_mutate(pg_temp.id('team'), jsonb_build_object('operation','event.weather',
  'event_id',(select event_id from engage_fixture where name = 'event'), 'latitude',35.4844,'longitude',-97.5038));
select pg_temp.proof('outdoor coordinates appear only on the configured event',
  (public.boss_engage_team_read(pg_temp.id('team')) #>> '{events,0,latitude}')::numeric = 35.4844 and
  (public.boss_engage_team_read(pg_temp.id('team')) #>> '{events,0,longitude}')::numeric = -97.5038);
select public.boss_engage_team_mutate(pg_temp.id('team'), jsonb_build_object('operation','poll.create',
  'poll_id',pg_temp.id('poll'),'question','When should we practice?','options',jsonb_build_array('Tuesday','Thursday')));
insert into storage.objects (bucket_id, name, metadata) values
  ('boss-engage-team-files', pg_temp.id('team') || '/' || pg_temp.id('photo') || '_practice.png', '{"mimetype":"image/png"}'),
  ('boss-engage-team-files', pg_temp.id('team') || '/' || pg_temp.id('file') || '_practice.txt', '{"mimetype":"text/plain"}');
select pg_temp.proof('team attachments have no authenticated replacement or erasure policy',
  not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
    and cmd in ('UPDATE','DELETE','ALL') and coalesce(qual, '') like '%boss-engage-team-files%'));
select pg_temp.actor('player1');
select public.boss_attendance_mutate(pg_temp.rsvp('player1','attending',0), pg_temp.id('rsvp1'));
select public.boss_engage_team_mutate(pg_temp.id('team'), jsonb_build_object('operation','push.subscribe',
  'endpoint','https://fcm.googleapis.com/fcm/send/fixture', 'public_key',repeat('a',87),'auth_secret',repeat('a',22)));
select public.boss_engage_team_mutate(pg_temp.id('team'), jsonb_build_object('operation','calendar.subscribe','token',repeat('a',64)));
select public.boss_engage_team_mutate(pg_temp.id('team'), jsonb_build_object('operation','poll.vote',
  'poll_id',pg_temp.id('poll'),'option_number',1));
select public.boss_engage_team_mutate(pg_temp.id('team'), jsonb_build_object('operation','poll.vote',
  'poll_id',pg_temp.id('poll'),'option_number',2));
select pg_temp.proof('vote replacement leaves one vote and live team tally',
  (public.boss_engage_team_read(pg_temp.id('team')) #>> '{polls,0,options,0,votes}')::integer = 0 and
  (public.boss_engage_team_read(pg_temp.id('team')) #>> '{polls,0,options,1,votes}')::integer = 1);
select pg_temp.proof('authorized team member can list photo and file',
  (select count(*) = 2 from storage.objects where bucket_id = 'boss-engage-team-files'));
select pg_temp.denied('ordinary member cannot post team files without a publishing role', format(
  'insert into storage.objects (bucket_id,name) values (''boss-engage-team-files'', %L)',
  pg_temp.id('team') || '/' || pg_temp.id('bad-photo') || '_bad.png'), '42501');
select pg_temp.actor('player2');
select public.boss_attendance_mutate(pg_temp.rsvp('player2','attending',0), pg_temp.id('rsvp2'));
select pg_temp.actor('player3');
select public.boss_attendance_mutate(pg_temp.rsvp('player3','attending',0), pg_temp.id('rsvp3'));
reset role;
select pg_temp.proof('capacity 1 confirms one attendee and queues two', (
  select count(*) filter (where status = 'attending') = 1 and count(*) filter (where status = 'waitlisted') = 2
  from public.attendance_responses where event_id = (select event_id from engage_fixture where name = 'event')));
set local role authenticated;
select pg_temp.actor('player1');
select public.boss_attendance_mutate(pg_temp.rsvp('player1','not_attending',1), pg_temp.id('withdraw'));
reset role;
select pg_temp.proof('decline frees one seat and oldest active waiter becomes attending', (
  select count(*) filter (where status = 'attending' and person_id = pg_temp.id('player2')) = 1
    and count(*) filter (where status = 'waitlisted' and person_id = pg_temp.id('player3')) = 1
  from public.attendance_responses where event_id = (select event_id from engage_fixture where name = 'event')));
select pg_temp.proof('promotion retained in attendance history', exists (
  select 1 from public.attendance_response_history where person_id = pg_temp.id('player2')
    and snapshot->>'reason_code' = 'automatic_waitlist_promotion'));
set local role authenticated;
select pg_temp.actor('admin');
select public.boss_attendance_mutate(jsonb_build_object('operation', 'checkin.set',
  'input', ((pg_temp.rsvp('player2','attending',0)->'input') - 'status') || '{"state":"checked_in"}'::jsonb),
  pg_temp.id('checkin'));
select public.boss_engage_team_mutate(pg_temp.id('team'), jsonb_build_object('operation','poll.close','poll_id',pg_temp.id('poll')));
select public.boss_calendar_mutate(pg_temp.event_command('event.update', 0, 'scheduled', true) ||
  jsonb_build_object('input', (pg_temp.event_command('event.update', 1, 'scheduled', true)->'input') ||
      '{"expected_version":1}'::jsonb), pg_temp.id('reschedule'));
select public.boss_calendar_mutate(pg_temp.event_command('event.update', 1, 'canceled', true), pg_temp.id('cancel'));
select pg_temp.actor('player1');
select pg_temp.proof('both schedule edits enqueue a recipient push record',
  jsonb_array_length(public.boss_engage_team_read(pg_temp.id('team'))->'push_records') = 2);
select pg_temp.denied('participant cannot use push worker RPC','select public.boss_engage_push_claim(1)','42501');
select pg_temp.actor('visitor');
select pg_temp.denied('non-member cannot read other team room',
  format('select public.boss_engage_team_read(%L)', pg_temp.id('team')), 'PT403');
select pg_temp.proof('non-member cannot list private team photos or files',
  (select count(*) = 0 from storage.objects where bucket_id = 'boss-engage-team-files'));
reset role;
set local role service_role;
with work as (select public.boss_engage_push_claim(10) as deliveries)
select pg_temp.proof('worker claims both changes and persists provider acceptance',
  jsonb_array_length(deliveries) = 2 and (
    select bool_and(public.boss_engage_push_finish((d->>'id')::uuid, (d->>'lease_id')::uuid, 'sent'))
    from jsonb_array_elements(deliveries) d
  )) from work;
reset role;
select pg_temp.proof('attendance check-in remains separate', exists (
  select 1 from public.attendance_checkins where person_id = pg_temp.id('player2') and state = 'checked_in'));
set local role anon;
select pg_temp.proof('calendar feed keeps reschedule time and cancellation with one event',
  jsonb_array_length(public.boss_engage_team_calendar(repeat('a',64))->'events') = 1 and
  public.boss_engage_team_calendar(repeat('a',64)) #>> '{events,0,status}' = 'canceled' and
  (public.boss_engage_team_calendar(repeat('a',64)) #>> '{events,0,start_at}')::timestamptz = pg_temp.start_at(1));
select pg_temp.proof('invalid subscription token discloses no schedule', public.boss_engage_team_calendar(repeat('b',64)) is null);
reset role;
set local role authenticated;
select pg_temp.actor('player1');
select public.boss_engage_team_mutate(pg_temp.id('team'),'{"operation":"calendar.unsubscribe"}');
reset role;
set local role anon;
select pg_temp.proof('revoked subscription no longer resolves', public.boss_engage_team_calendar(repeat('a',64)) is null);
reset role;
select count(*) as passed_assertions from engage_assertions;
rollback;
