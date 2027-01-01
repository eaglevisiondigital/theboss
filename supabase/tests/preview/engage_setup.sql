-- Included only by the pilot runner in one rollback-only transaction.
-- Six synthetic actors, no passwords, refresh tokens or external services.
do $$
begin
  if current_setting('boss.preview_environment', true) is distinct from 'engage-rollback'
    or exists (select from public.organizations where slug = 'engage-calvary-synthetic')
    or exists (select from auth.users where email like '%@engage-pilot.example.invalid') then
    raise exception 'Expected a clean synthetic Engage test scope';
  end if;
end $$;

create function pg_temp.pilot_id(label text) returns uuid language sql stable as $$
  select coalesce((nullif(current_setting('boss.pilot_sports', true), '')::jsonb->>label)::uuid,
    md5('engage-calvary-synthetic:' || label)::uuid)
$$;

create function pg_temp.as_actor(label text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', '', true);
  select set_config('request.jwt.claim', '', true);
  select set_config('request.jwt.claims', jsonb_build_object(
    'sub', pg_temp.pilot_id('auth-' || label), 'role', 'authenticated', 'is_anonymous', false,
    'session_id', pg_temp.pilot_id('session-' || label))::text, true)
$$;

-- nextval stays monotonic when a savepoint is rolled back for a second pass.
grant usage on sequence pg_temp.pilot_checks to authenticated;
create function pg_temp.prove(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'FAIL %', label; end if;
  raise notice 'PASS % %', nextval('pg_temp.pilot_checks'), label;
end $$;
grant execute on function pg_temp.pilot_id(text), pg_temp.prove(boolean,text) to authenticated;

create temp table pilot_actors(actor text primary key);
insert into pilot_actors values ('admin'),('coach'),('scorer'),('guardian'),('athlete'),('outsider');
insert into auth.users(id, email, email_confirmed_at)
select pg_temp.pilot_id('auth-' || actor), actor || '@engage-pilot.example.invalid', now() - interval '1 day'
from pilot_actors;
insert into auth.sessions(id, user_id, not_after)
select pg_temp.pilot_id('session-' || actor), pg_temp.pilot_id('auth-' || actor), now() + interval '10 minutes'
from pilot_actors;
insert into public.people(id, display_name, date_of_birth)
select pg_temp.pilot_id(actor), 'Synthetic ' || actor,
  case when actor = 'athlete' then current_date - interval '14 years' else date '1980-01-01' end
from pilot_actors;
insert into public.user_accounts(person_id, auth_user_id, account_status)
select pg_temp.pilot_id(actor), pg_temp.pilot_id('auth-' || actor), 'active' from pilot_actors;
insert into public.organizations(id, name, slug) values
  (pg_temp.pilot_id('org'), 'Calvary Christian School (synthetic)', 'engage-calvary-synthetic');
insert into public.organization_memberships(organization_id, person_id, starts_at)
select pg_temp.pilot_id('org'), pg_temp.pilot_id(actor), now() - interval '2 days'
from pilot_actors where actor <> 'outsider';
insert into public.participants(id, person_id, participant_type)
values (pg_temp.pilot_id('participant'), pg_temp.pilot_id('athlete'), 'athlete');
insert into public.households(id, name) values (pg_temp.pilot_id('household'), 'Calvary family');
insert into public.household_memberships(household_id, person_id, starts_at, is_primary_contact)
select pg_temp.pilot_id('household'), pg_temp.pilot_id(actor), now() - interval '1 day', actor = 'guardian'
from pilot_actors where actor in ('guardian','athlete');
insert into public.guardian_relationships(guardian_person_id, dependent_person_id,
  authority_status, verified_at, starts_at, can_send_communications, can_receive_communications,
  can_respond_attendance, can_manage_profile)
values (pg_temp.pilot_id('guardian'), pg_temp.pilot_id('athlete'), 'active',
  now() - interval '1 day', now() - interval '1 day', true, true, true, true);
insert into public.role_assignments(person_id, role_id, scope_type, scope_id, organization_id, starts_at)
select pg_temp.pilot_id('admin'), id, 'organization', pg_temp.pilot_id('org'), pg_temp.pilot_id('org'),
  now() - interval '1 day' from public.roles where key = 'organization_administrator';
insert into public.organization_modules(organization_id, module_id, status, configuration, starts_at)
select pg_temp.pilot_id('org'), m.id, 'active', config::jsonb, now() - interval '1 day'
from (values
  ('sports', '{"game_center":true,"game_operations":true,"team_game_management":true,"head_coach_game_management":true}'),
  ('calendar', '{"conflicts":false,"head_coach_management":true}'),
  ('messaging', '{"communications":true,"team_chat":true,"direct_messaging":true}'),
  ('volunteers', '{"volunteers":true,"self_signup":true}')
) features(key, config) join public.modules m using (key);
