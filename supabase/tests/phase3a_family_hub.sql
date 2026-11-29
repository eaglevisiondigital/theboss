-- Synthetic authenticated actors and family data. Everything rolls back.
begin;
create temp table hub_checks (label text primary key) on commit drop;
grant insert, select on pg_temp.hub_checks to authenticated;

create function pg_temp.f(label text) returns uuid
language sql immutable as $$ select md5('family-hub:' || label)::uuid $$;

create function pg_temp.check(label text, passed boolean) returns void
language plpgsql as $$
begin
  if passed is distinct from true then
    raise exception 'FAIL: %', label;
  end if;
  insert into pg_temp.hub_checks values (label);
end
$$;

create function pg_temp.actor(label text) returns void
language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object(
    'sub', pg_temp.f('auth-' || label), 'role', 'authenticated',
    'is_anonymous', false, 'session_id', pg_temp.f('session-' || label)
  )::text, true)::text;
$$;

create function pg_temp.schedule(label text default null) returns jsonb
language sql as $$
  select public.boss_family_hub_read('2026-11-23 00:00Z', '2026-11-30 00:00Z', pg_temp.f(label));
$$;

grant execute on function pg_temp.f(text), pg_temp.check(text, boolean), pg_temp.actor(text), pg_temp.schedule(text)
  to authenticated;

insert into public.people(id, display_name, last_name)
select pg_temp.f(label), given_name || ' ' || surname, surname
from (values
  ('dual', 'Alex', 'River'), ('guardian3', 'Taylor', 'Cedar'), ('guardian4', 'Casey', 'Maple'),
  ('member-only', 'Quinn', 'Harbor'), ('outsider', 'Drew', 'Forest'),
  ('child1', 'Lee', 'River'), ('child2', 'Charlie', 'River'),
  ('child3', 'Robin', 'Cedar'), ('child4', 'Rory', 'Maple')
) as people(label, given_name, surname);

create temp table hub_actors(label text) on commit drop;
insert into hub_actors values ('dual'), ('guardian3'), ('guardian4'), ('member-only'), ('outsider');
insert into auth.users(id, email, email_confirmed_at, is_anonymous)
select pg_temp.f('auth-' || label), label || '@family-hub.example.invalid', now(), false from hub_actors;
insert into auth.sessions(id, user_id)
select pg_temp.f('session-' || label), pg_temp.f('auth-' || label) from hub_actors;
insert into public.user_accounts(auth_user_id, person_id, account_status)
select pg_temp.f('auth-' || label), pg_temp.f(label), 'active' from hub_actors;

insert into public.households(id, name)
values (pg_temp.f('home1'), 'River'), (pg_temp.f('home2'), 'River'),
       (pg_temp.f('home3'), 'Cedar'), (pg_temp.f('home4'), 'Maple');
insert into public.household_memberships(household_id, person_id, relationship_type, starts_at)
select pg_temp.f(home), pg_temp.f(person), 'member', now() - interval '1 day'
from (values
  ('home1', 'dual'), ('home1', 'child1'), ('home1', 'member-only'),
  ('home2', 'dual'), ('home2', 'child2'),
  ('home3', 'guardian3'), ('home3', 'child3'),
  ('home4', 'guardian4'), ('home4', 'child4')
) as memberships(home, person);
insert into public.guardian_relationships(
  id, guardian_person_id, dependent_person_id, authority_status, starts_at, verified_at, can_manage_boss_bucks
)
select pg_temp.f('authority' || n), pg_temp.f(case when n <= 2 then 'dual' else 'guardian' || n end),
  pg_temp.f('child' || n), 'active', now() - interval '1 day', now(), true
from generate_series(1, 4) n;

insert into public.organizations(id, name, slug)
values (pg_temp.f('org1'), 'Synthetic North League', 'family-hub-north'),
       (pg_temp.f('org2'), 'Synthetic South League', 'family-hub-south');
insert into public.organization_units(id, organization_id, unit_type, name, slug)
select pg_temp.f('unit' || n), pg_temp.f('org' || n), 'sport', 'Synthetic Sport', 'family-hub-sport'
from generate_series(1, 2) n;
insert into public.organization_modules(organization_id, module_id, status, starts_at, configuration)
select pg_temp.f('org' || n), m.id, 'active', now() - interval '1 day',
  case m.key when 'calendar' then '{"organization_calendar":true,"team_calendar":true}'::jsonb
    else '{"wallet":true,"family_wallet":true}'::jsonb end
from public.modules m cross join generate_series(1, 2) n
where m.key in ('calendar', 'boss_bucks');

insert into public.participants(id, person_id, participant_type)
select pg_temp.f('participant' || n), pg_temp.f('child' || n), 'athlete' from generate_series(1, 4) n;
insert into public.teams(id, organization_id, parent_unit_id, name, slug, status)
select pg_temp.f('team' || n), pg_temp.f('org' || org), pg_temp.f('unit' || org), 'Synthetic Team ' || n, 'family-hub-team-' || n, 'active'
from (values (1, 1), (2, 1), (3, 1), (4, 1), (5, 2)) as teams(n, org);
insert into public.team_memberships(organization_id, team_id, person_id, participant_id, membership_type, starts_at)
select pg_temp.f('org' || org), pg_temp.f('team' || team), pg_temp.f('child' || child),
  pg_temp.f('participant' || child), 'athlete', now() - interval '1 day'
from (values (1, 1, 1), (1, 2, 2), (1, 3, 3), (1, 4, 4), (2, 5, 1)) as roster(org, team, child);
insert into public.events(
  id, organization_id, title, event_type_key, start_at, end_at, status, visibility,
  created_by_person_id, updated_by_person_id
)
select pg_temp.f('event' || n), pg_temp.f('org' || org), 'Synthetic Event ' || n, 'practice',
  starts::timestamptz, starts::timestamptz + interval '1 hour', 'scheduled', visibility,
  pg_temp.f('outsider'), pg_temp.f('outsider')
from (values
  (1, 1, '2026-11-24 17:00Z', 'member'), (2, 1, '2026-11-24 19:00Z', 'member'),
  (3, 1, '2026-11-25 17:00Z', 'member'), (4, 1, '2026-11-25 19:00Z', 'member'),
  (5, 2, '2026-11-27 17:00Z', 'member'), (6, 1, '2026-11-27 19:00Z', 'private')
) as events(n, org, starts, visibility);
insert into public.event_targets(organization_id, event_id, target_type, target_id)
select pg_temp.f('org' || org), pg_temp.f('event' || event), 'team', pg_temp.f('team' || team)
from (values (1, 1, 1), (1, 2, 2), (1, 3, 3), (1, 4, 4), (2, 5, 5), (1, 6, 1)) as targets(org, event, team);

insert into public.boss_bucks_wallets(id, household_id, currency)
select pg_temp.f('wallet' || n), pg_temp.f('home' || n), 'USD' from generate_series(1, 4) n;
insert into public.boss_bucks_access(
  wallet_id, person_id, guardian_relationship_id, organization_id, access_kind
)
select pg_temp.f('wallet' || n), pg_temp.f(case when n <= 2 then 'dual' else 'guardian' || n end),
  pg_temp.f('authority' || n), pg_temp.f('org1'), 'manager'
from generate_series(1, 4) n;

-- Addresses are registration answers in the platform schema. They are outside
-- the Household identity model and out of the Family Hub response.
insert into public.registration_offerings(
  id, organization_id, title, scope_type, scope_id, created_by_person_id, updated_by_person_id
)
values (pg_temp.f('offering'), pg_temp.f('org1'), 'Synthetic registration', 'organization',
  pg_temp.f('org1'), pg_temp.f('outsider'), pg_temp.f('outsider'));
insert into public.registration_form_versions(
  id, organization_id, form_key, title, version_number, definition, published_by_person_id
)
values (pg_temp.f('form'), pg_temp.f('org1'), 'family_address', 'Synthetic mailing address', 1,
  '{"fields":[{"key":"mailing_address","type":"address","label":"Mailing address"}]}', pg_temp.f('outsider'));
insert into public.registrations(
  id, organization_id, offering_id, participant_id, household_id, submitted_by_person_id, offering_snapshot, participant_snapshot
)
select pg_temp.f('registration' || n), pg_temp.f('org1'), pg_temp.f('offering'),
  pg_temp.f('participant' || n), pg_temp.f('home' || n), pg_temp.f('guardian' || n), '{}', '{}'
from generate_series(3, 4) n;
insert into public.registration_form_answers(organization_id, registration_id, form_version_id, answers, respondent_person_id)
select pg_temp.f('org1'), pg_temp.f('registration' || n), pg_temp.f('form'),
  '{"mailing_address":{"line1":"100 Synthetic Way","city":"Fiction","region":"ZZ"}}', pg_temp.f('guardian' || n)
from generate_series(3, 4) n;

select pg_temp.check('same surname fixture has two household IDs', (
  select count(*) = 2 and count(distinct id) = 2
  from public.households where name = 'River'
));
select pg_temp.check('same address fixture stores one address against two household IDs', (
  select count(distinct a.answers->'mailing_address') = 1 and count(distinct r.household_id) = 2
  from public.registrations r join public.registration_form_answers a on a.registration_id = r.id
  where r.id in (pg_temp.f('registration3'), pg_temp.f('registration4'))
));
select pg_temp.check('anonymous RPC execution denied', not has_function_privilege(
  'anon', 'public.boss_family_hub_read(timestamptz,timestamptz,uuid)', 'EXECUTE'
));

set local role authenticated;
select pg_temp.actor('dual');
select pg_temp.check('same surname households stay separately selectable', (
  select jsonb_array_length(projection->'households') = 2
    and projection->>'household_id' = pg_temp.f('home1')::text
  from pg_temp.schedule('home1') projection
));
select pg_temp.check('household calendar unifies events across two organizations', (
  select jsonb_path_query_array(projection, '$.occurrences[*].event_id')
    = jsonb_build_array(pg_temp.f('event1'), pg_temp.f('event5'))
  from pg_temp.schedule('home1') projection
));
select pg_temp.check('same surname household selection isolates calendar entries', (
  select jsonb_path_query_array(projection, '$.occurrences[*].event_id') = jsonb_build_array(pg_temp.f('event2'))
  from pg_temp.schedule('home2') projection
));
select pg_temp.check('same surname household selection isolates noncash wallets', (
  pg_temp.schedule('home1')->'wallet_ids' = jsonb_build_array(pg_temp.f('wallet1'))
  and pg_temp.schedule('home2')->'wallet_ids' = jsonb_build_array(pg_temp.f('wallet2'))
));

select pg_temp.actor('guardian3');
select pg_temp.check('shared address first household sees only its event and wallet', (
  select jsonb_array_length(projection->'households') = 1
    and projection->>'household_id' = pg_temp.f('home3')::text
    and jsonb_path_query_array(projection, '$.occurrences[*].event_id') = jsonb_build_array(pg_temp.f('event3'))
    and projection->'wallet_ids' = jsonb_build_array(pg_temp.f('wallet3'))
    and projection::text not like '%Synthetic Way%'
  from pg_temp.schedule() projection
));
do $$
begin
  perform pg_temp.schedule('home4');
  raise exception 'Other household with shared address was accessible';
exception when sqlstate 'PT403' then
  perform pg_temp.check('shared address gives no access to another household UUID', true);
end
$$;

select pg_temp.actor('guardian4');
select pg_temp.check('shared address second household sees only its event and wallet', (
  select jsonb_array_length(projection->'households') = 1
    and projection->>'household_id' = pg_temp.f('home4')::text
    and jsonb_path_query_array(projection, '$.occurrences[*].event_id') = jsonb_build_array(pg_temp.f('event4'))
    and projection->'wallet_ids' = jsonb_build_array(pg_temp.f('wallet4'))
  from pg_temp.schedule() projection
));
select pg_temp.actor('member-only');
select pg_temp.check('household membership alone reveals no dependent schedule or wallet', (
  select projection->>'household_id' = pg_temp.f('home1')::text
    and projection->'occurrences' = '[]'::jsonb and projection->'wallet_ids' = '[]'::jsonb
  from pg_temp.schedule() projection
));
select pg_temp.actor('outsider');
select pg_temp.check('unrelated signed-in user has no households', (
  select projection->'households' = '[]'::jsonb and projection->'occurrences' = '[]'::jsonb
    and projection->'wallet_ids' = '[]'::jsonb
  from pg_temp.schedule() projection
));

reset role;
set constraints all immediate;
select count(*) as passed_assertions, 'Family Hub placement and isolation' as suite from pg_temp.hub_checks;
rollback;
