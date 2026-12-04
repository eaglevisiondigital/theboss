-- Local signed team, Calendar, and Communications coverage for operational sports.
begin;

create temp table sport_assertions (label text primary key) on commit drop;
create temp table sport_teams (sport text primary key, team_id uuid, thread_id uuid) on commit drop;
grant select, insert on sport_assertions to authenticated;
grant select, insert, update on sport_teams to authenticated;

create function pg_temp.sport_id(label text) returns uuid language sql immutable as $$
  select md5('wave3-operational-sports:' || label)::uuid
$$;
create function pg_temp.sport_actor(label text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('sub', pg_temp.sport_id('auth-' || label),
    'role', 'authenticated', 'is_anonymous', false, 'session_id', pg_temp.sport_id('session-' || label))::text, true)
$$;
create function pg_temp.sport_proof(label text, ok boolean) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'FAIL %', label; end if;
  insert into pg_temp.sport_assertions values (label);
end $$;
create function pg_temp.sport_denied(label text, statement text, expected_state text) returns void language plpgsql as $$
begin
  begin execute statement;
  exception when others then
    if sqlstate <> expected_state then raise; end if;
    perform pg_temp.sport_proof(label, true);
    return;
  end;
  raise exception 'FAIL % unexpectedly permitted', label;
end $$;
create function pg_temp.sport_command(operation text, input jsonb) returns jsonb language sql immutable as $$
  select jsonb_build_object('operation', operation, 'input', input)
$$;
grant execute on function pg_temp.sport_id(text), pg_temp.sport_actor(text), pg_temp.sport_proof(text,boolean),
  pg_temp.sport_denied(text,text,text), pg_temp.sport_command(text,jsonb) to authenticated;

insert into public.people (id, display_name, date_of_birth)
select pg_temp.sport_id(label), 'Synthetic ' || label, '1995-01-01'
from unnest(array['admin','platform','merchant','player']) label;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.sport_id('auth-' || label), label || '@sport-coverage.example.invalid', now() - interval '1 day'
from unnest(array['admin','platform','merchant','player']) label;
insert into auth.sessions (id, user_id)
select pg_temp.sport_id('session-' || label), pg_temp.sport_id('auth-' || label)
from unnest(array['admin','platform','merchant','player']) label;
insert into public.user_accounts (person_id, auth_user_id, account_status)
select pg_temp.sport_id(label), pg_temp.sport_id('auth-' || label), 'active'
from unnest(array['admin','platform','merchant','player']) label;
insert into public.organizations (id, name, slug)
values (pg_temp.sport_id('org'), 'Synthetic club', 'synthetic-wave3-sports');
insert into public.organization_memberships (organization_id, person_id, starts_at)
select pg_temp.sport_id('org'), pg_temp.sport_id(label), now() - interval '1 day'
from unnest(array['admin','player']) label;
insert into public.organization_modules (organization_id, module_id, status, configuration, starts_at)
select pg_temp.sport_id('org'), id, 'active', case when key = 'messaging'
  then '{"communications":true,"team_chat":true,"participant_messaging":true}'::jsonb else '{}'::jsonb end,
  now() - interval '1 day' from public.modules where key in ('calendar','messaging','sports');
insert into public.role_assignments (person_id, role_id, scope_type, scope_id, organization_id, starts_at)
select pg_temp.sport_id('admin'), id, 'organization', pg_temp.sport_id('org'), pg_temp.sport_id('org'), now() - interval '1 day'
from public.roles where key = 'organization_administrator';
insert into public.role_assignments (person_id, role_id, scope_type, starts_at)
select pg_temp.sport_id('platform'), id, 'platform', now() - interval '1 day'
from public.roles where key = 'platform_administrator';
insert into public.merchant_markets (id, country, region, market)
values (pg_temp.sport_id('market'), 'US', 'Synthetic region', 'Synthetic wave 3 market');
insert into public.merchants (id, name, category, primary_market_id, created_by)
values (pg_temp.sport_id('merchant-record'), 'Synthetic merchant', 'retail', pg_temp.sport_id('market'), pg_temp.sport_id('merchant'));
insert into public.merchant_access_assignments (merchant_id, person_id, role_id, starts_at, granted_by)
select pg_temp.sport_id('merchant-record'), pg_temp.sport_id('merchant'), id, now() - interval '1 day', pg_temp.sport_id('platform')
from public.roles where key = 'merchant_owner';
insert into public.teams (id, organization_id, name, slug, status)
values (pg_temp.sport_id('legacy'), pg_temp.sport_id('org'), 'Swimming Alumni', 'legacy-wave3-team', 'active');

select pg_temp.sport_proof('operational sports do not enter the stat-engine catalog', not exists (
  select from public.game_sports where key in ('track_and_field','swimming','cheerleading')));

set local role authenticated;
select pg_temp.sport_actor('admin');

do $$
declare
  sport text;
  team_id uuid;
  thread_id uuid;
  event_start timestamptz := date_trunc('day', now()) + interval '2 days';
begin
  foreach sport in array array['track_and_field','swimming','cheerleading'] loop
    team_id := (public.boss_admin_mutate(jsonb_build_array(pg_temp.sport_command('team.create', jsonb_build_object(
      'organization_id', pg_temp.sport_id('org'), 'name', 'Synthetic ' || sport, 'slug', replace(sport,'_','-'),
      'status', 'active', 'operational_sport', sport))), pg_temp.sport_id('create-' || sport)) #>> '{results,0,resource_id}')::uuid;
    perform pg_temp.sport_proof(sport || ' projects in the scoped team records', exists (
      select from jsonb_array_elements(public.boss_admin_read('teams', pg_temp.sport_id('org')) #> '{records,teams}') team
      where team->>'id' = team_id::text and team #>> '{fields,operational_sport}' = sport));
    perform pg_temp.sport_proof(sport || ' projects in the authorized Engage team chooser', exists (
      select from jsonb_array_elements(public.boss_engage_team_read()->'teams') team
      where team->>'id' = team_id::text and team->>'operational_sport' = sport));

    event_start := event_start + interval '2 hours';
    perform public.boss_calendar_mutate(pg_temp.sport_command('event.create', jsonb_build_object(
      'organization_id', pg_temp.sport_id('org'), 'title', 'Synthetic practice ' || sport, 'event_type_key', 'practice',
      'start_at', to_char(event_start at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'end_at', to_char((event_start + interval '1 hour') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'timezone', 'UTC', 'all_day', false, 'status', 'scheduled', 'visibility', 'member', 'publication_state', 'unpublished',
      'rsvp_mode', 'not_required', 'audience', jsonb_build_array('participants'),
      'targets', jsonb_build_array(jsonb_build_object('target_type','team','target_id',team_id)), 'reminders', '[]'::jsonb)),
      pg_temp.sport_id('schedule-' || sport));
    perform pg_temp.sport_proof(sport || ' uses the existing scoped Calendar schedule',
      public.boss_engage_team_read(team_id) #>> '{events,0,title}' = 'Synthetic practice ' || sport
      and public.boss_engage_team_read(team_id) #>> '{team,operational_sport}' = sport);

    thread_id := (public.boss_communications_mutate(pg_temp.sport_id('thread-' || sport),
      pg_temp.sport_command('thread.create', jsonb_build_object('organization_id', pg_temp.sport_id('org'),
        'kind','team_chat','title','Synthetic team chat','scope_type','team','scope_id',team_id)))->>'resource_id')::uuid;
    perform public.boss_communications_mutate(pg_temp.sport_id('send-' || sport),
      pg_temp.sport_command('message.send', jsonb_build_object('thread_id',thread_id,'body','Synthetic message ' || sport)));
    perform pg_temp.sport_proof(sport || ' uses the existing scoped team messages',
      public.boss_communications_read(jsonb_build_object('organization_id',pg_temp.sport_id('org'),
        'team_id',team_id,'thread_id',thread_id)) #>> '{detail,messages,0,body}' = 'Synthetic message ' || sport);
    insert into pg_temp.sport_teams values (sport, team_id, thread_id);
  end loop;
end $$;

select pg_temp.sport_proof('legacy team stays unclassified despite its name',
  public.boss_engage_team_read(pg_temp.sport_id('legacy')) #> '{team,operational_sport}' = 'null'::jsonb);
select public.boss_admin_mutate(jsonb_build_array(pg_temp.sport_command('team.update',
  jsonb_build_object('id', team_id, 'name', 'Synthetic updated name'))), pg_temp.sport_id('rename'))
from pg_temp.sport_teams where sport = 'swimming';
select pg_temp.sport_proof('a name-only edit preserves classification',
  public.boss_engage_team_read(team_id) #>> '{team,name}' = 'Synthetic updated name'
  and public.boss_engage_team_read(team_id) #>> '{team,operational_sport}' = 'swimming')
from pg_temp.sport_teams where sport = 'swimming';
select pg_temp.sport_denied('an unapproved sport cannot be assigned through the signed RPC', format(
  'select public.boss_admin_mutate(%L,%L)', jsonb_build_array(pg_temp.sport_command('team.update',
    jsonb_build_object('id', pg_temp.sport_id('legacy'), 'operational_sport', 'basketball'))), pg_temp.sport_id('invalid')), 'PT422');
select public.boss_admin_mutate(jsonb_build_array(pg_temp.sport_command('team.update',
  jsonb_build_object('id', team_id, 'operational_sport', null))), pg_temp.sport_id('clear'))
from pg_temp.sport_teams where sport = 'cheerleading';
select pg_temp.sport_proof('an explicit clear removes classification without changing the name',
  public.boss_engage_team_read(team_id) #> '{team,operational_sport}' = 'null'::jsonb
  and public.boss_engage_team_read(team_id) #>> '{team,name}' = 'Synthetic cheerleading')
from pg_temp.sport_teams where sport = 'cheerleading';

select pg_temp.sport_actor('platform');
select pg_temp.sport_proof('platform team records project the same classification', exists (
  select from jsonb_array_elements(public.boss_admin_read('teams', pg_temp.sport_id('org')) #> '{records,teams}') team
  where team #>> '{fields,operational_sport}' = 'track_and_field'));

reset role;
insert into public.participants (id, person_id) values (pg_temp.sport_id('participant'), pg_temp.sport_id('player'));
insert into public.team_memberships (organization_id, team_id, person_id, participant_id, membership_type, starts_at)
select pg_temp.sport_id('org'), team_id, pg_temp.sport_id('player'), pg_temp.sport_id('participant'), 'athlete', now() - interval '1 day'
from pg_temp.sport_teams where sport = 'track_and_field';

set local role authenticated;
select pg_temp.sport_actor('player');
select pg_temp.sport_proof('a member sees the classified team schedule and can read its chat',
  public.boss_engage_team_read(team_id) #>> '{events,0,title}' = 'Synthetic practice track_and_field'
  and public.boss_communications_read(jsonb_build_object('thread_id',thread_id)) #>> '{detail,messages,0,body}' = 'Synthetic message track_and_field')
from pg_temp.sport_teams where sport = 'track_and_field';
select pg_temp.sport_denied('a member cannot change the team classification', format(
  'select public.boss_admin_mutate(%L,%L)', jsonb_build_array(pg_temp.sport_command('team.update',
    jsonb_build_object('id', team_id, 'operational_sport', 'swimming'))), pg_temp.sport_id('player-update')), 'PT403')
from pg_temp.sport_teams where sport = 'track_and_field';
select pg_temp.sport_denied('a sibling team does not expose its room or schedule',
  format('select public.boss_engage_team_read(%L)', team_id), 'PT403') from pg_temp.sport_teams where sport = 'swimming';
select pg_temp.sport_denied('a sibling team does not expose its chat', format('select public.boss_communications_read(%L)',
  jsonb_build_object('thread_id',thread_id)), 'PT403') from pg_temp.sport_teams where sport = 'swimming';

select pg_temp.sport_actor('merchant');
select pg_temp.sport_proof('a merchant-only actor lists no Engage teams', public.boss_engage_team_read()->'teams' = '[]'::jsonb);
select pg_temp.sport_denied('merchant access grants no operational team or schedule read',
  format('select public.boss_engage_team_read(%L)', team_id), 'PT403') from pg_temp.sport_teams where sport = 'track_and_field';
select pg_temp.sport_denied('merchant access grants no team communications read', format('select public.boss_communications_read(%L)',
  jsonb_build_object('thread_id',thread_id)), 'PT403') from pg_temp.sport_teams where sport = 'track_and_field';

reset role;
select count(*) as passed_assertions from pg_temp.sport_assertions;
rollback;
