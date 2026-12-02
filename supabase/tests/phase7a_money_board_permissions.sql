\set ON_ERROR_STOP on
begin;
set local statement_timeout = '8s';
\ir phase7a/fixture.sql

-- The finance and merchant personas have current organization relationships,
-- but those relationships do not confer a Money Board view permission.
insert into public.people(id, display_name)
select pg_temp.f(persona), 'Synthetic ' || persona
from unnest(array['finance', 'merchant']) persona;
insert into auth.users(id, email, email_confirmed_at)
select pg_temp.f('auth-' || persona), persona || '@phase7a.example.invalid', now()
from unnest(array['finance', 'merchant']) persona;
insert into auth.sessions(id, user_id)
select pg_temp.f('session-' || persona), pg_temp.f('auth-' || persona)
from unnest(array['finance', 'merchant']) persona;
insert into public.user_accounts(person_id, auth_user_id, account_status)
select pg_temp.f(persona), pg_temp.f('auth-' || persona), 'active'
from unnest(array['finance', 'merchant']) persona;
insert into public.organization_memberships(organization_id, person_id, starts_at)
select pg_temp.f('org'), pg_temp.f(persona), now() - interval '1 day'
from unnest(array['finance', 'merchant']) persona;
insert into public.role_assignments(person_id, role_id, scope_type, scope_id, organization_id, starts_at)
select pg_temp.f('finance'), id, 'organization', pg_temp.f('org'), pg_temp.f('org'), now() - interval '1 day'
from public.roles where key = 'organization_finance';
insert into public.role_assignments(person_id, role_id, scope_type, starts_at)
select pg_temp.f('merchant'), id, 'platform', now() - interval '1 day'
from public.roles where key = 'merchant_network_staff';

create function pg_temp.board_read(filters jsonb default '{}'::jsonb) returns jsonb
language sql as $$
  select public.boss_fundraising_read(jsonb_build_object(
    'organization_id', pg_temp.f('org'), 'campaign_id', pg_temp.fid('campaign')
  ) || filters)
$$;
grant execute on function pg_temp.board_read(jsonb) to authenticated;

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.fm('board.create', jsonb_build_object(
  'campaign_id', pg_temp.fid('campaign'), 'title', 'Synthetic private organization board',
  'goal_minor', 5000, 'start_minor', 100, 'increment_minor', 100, 'tile_count', 50
), 'organization-board');
select pg_temp.fm('board.create', jsonb_build_object(
  'campaign_id', pg_temp.fid('campaign'), 'team_id', pg_temp.f('falcons'),
  'title', 'Synthetic private team board', 'goal_minor', 5000,
  'start_minor', 100, 'increment_minor', 100, 'tile_count', 50
), 'team-board');
select pg_temp.fm('campaign.create', jsonb_build_object(
  'organization_id', pg_temp.f('org'), 'name', 'Synthetic program campaign',
  'currency', 'USD', 'goal_minor', 5000, 'starts_at', now() - interval '1 day',
  'ends_at', now() + interval '10 days', 'scope', 'selected',
  'targets', jsonb_build_array(jsonb_build_object('unit_id', pg_temp.f('unit'))),
  'channels', jsonb_build_array('money_board')
), 'program-campaign');
select public.boss_fundraising_allocation_mutate(jsonb_build_object(
  'action', 'unit_board.create', 'request_id', gen_random_uuid(),
  'input', jsonb_build_object('campaign_id', pg_temp.fid('program-campaign'),
    'unit_id', pg_temp.f('unit'), 'title', 'Synthetic program board',
    'goal_minor', 5000, 'start_minor', 100, 'increment_minor', 100, 'tile_count', 50)
));

with payload as (select pg_temp.board_read() result)
select pg_temp.check('organization board viewers receive exact authorized projections', 'BOARD AUTHORITY',
  result->'can_view_money_boards' = 'true'::jsonb
  and jsonb_array_length(result->'campaigns'->0->'boards') = 2
  and result->'campaigns'->0->'fundraisers'->0->'board'->>'id' = pg_temp.fid('board')::text
) from payload;

select pg_temp.actor('coach');
with payload as (select pg_temp.board_read('{"scopes_only":true}') result)
select pg_temp.check('team viewer can choose a team but gains no organization scope', 'BOARD AUTHORITY',
  result->'can_view_money_boards' = 'false'::jsonb
  and result->'campaigns' = '[]'::jsonb
  and result->'catalog'->'teams' = jsonb_build_array(jsonb_build_object('id', pg_temp.f('falcons'), 'name', 'Synthetic Falcons'))
) from payload;
with payload as (select pg_temp.board_read(jsonb_build_object('team_id', pg_temp.f('falcons'))) result)
select pg_temp.check('team viewer receives team and participant boards without organization board', 'BOARD AUTHORITY',
  result->'can_view_money_boards' = 'true'::jsonb
  and jsonb_array_length(result->'campaigns'->0->'boards') = 1
  and result->'campaigns'->0->'boards'->0->>'id' = pg_temp.fid('team-board')::text
  and result->'campaigns'->0->'fundraisers'->0->'board'->>'id' = pg_temp.fid('board')::text
) from payload;
select pg_temp.denied('team viewer cannot select a sibling team',
  format('select pg_temp.board_read(%L::jsonb)', jsonb_build_object('team_id', pg_temp.f('wildcats'))));

select pg_temp.actor('program');
with payload as (select pg_temp.board_read(jsonb_build_object(
  'campaign_id', pg_temp.fid('program-campaign'), 'unit_id', pg_temp.f('unit')
)) result)
select pg_temp.check('program viewer receives the exact program board', 'BOARD AUTHORITY',
  result->'can_view_money_boards' = 'true'::jsonb
  and result->'campaigns'->0->'boards'->0->>'title' = 'Synthetic program board'
) from payload;

select pg_temp.actor('finance');
with payload as (select pg_temp.board_read('{"financial":true}') result)
select pg_temp.check('finance retains financial campaign reads without the independently gated boards', 'BOARD AUTHORITY',
  result->'money_board_available' = 'true'::jsonb
  and result->'can_view_money_boards' = 'false'::jsonb
  and result->'campaigns'->0->>'id' = pg_temp.fid('campaign')::text
  and result->'campaigns'->0->'boards' = '[]'::jsonb
  and result->'campaigns'->0->'fundraisers'->0->'board' = 'null'::jsonb
  and jsonb_typeof(result->'campaigns'->0->'financial_contributions') = 'array'
) from payload;

select pg_temp.actor('merchant');
select pg_temp.denied('merchant and organization membership do not confer signed fundraising access',
  'select pg_temp.board_read()');
with payload as (select public.boss_fundraising_read('{"mode":"family"}') result)
select pg_temp.check('merchant cannot receive a family projection', 'BOARD AUTHORITY',
  result->'campaigns' = '[]'::jsonb and result->'can_view_money_boards' = 'false'::jsonb
) from payload;

select pg_temp.actor('parent');
with payload as (select public.boss_fundraising_read('{"mode":"family"}') result)
select pg_temp.check('family mode uses its current guardian relationship without staff privileges', 'BOARD AUTHORITY',
  result->'can_view_money_boards' = 'false'::jsonb
  and result->'campaigns'->0->'fundraisers'->0->'board'->>'id' = pg_temp.fid('board')::text
  and result->'campaigns'->0->'boards' = '[]'::jsonb
) from payload;
reset role;

update public.guardian_relationships set can_manage_fundraising = false
where id = pg_temp.f('guardian-child1');
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('revoked guardian cannot read the family board', 'BOARD AUTHORITY',
  public.boss_fundraising_read('{"mode":"family"}')->'campaigns' = '[]'::jsonb);
reset role;
update public.guardian_relationships set can_manage_fundraising = true
where id = pg_temp.f('guardian-child1');

update public.organization_modules set status = 'inactive'
where organization_id = pg_temp.f('org') and module_id = (select id from public.modules where key = 'money_board');

set local role authenticated;
select pg_temp.actor('parent');
with payload as (select public.boss_fundraising_read('{"mode":"family"}') result)
select pg_temp.check('family fundraiser remains visible without a disabled board', 'BOARD AUTHORITY',
  result->'campaigns'->0->>'id' = pg_temp.fid('campaign')::text
  and result->'campaigns'->0->'fundraisers'->0->'board' = 'null'::jsonb
) from payload;
select pg_temp.actor('admin');
with payload as (select pg_temp.board_read() result)
select pg_temp.check('organization campaign remains visible with Money Board disabled', 'BOARD AUTHORITY',
  result->'money_board_available' = 'false'::jsonb
  and result->'can_view_money_boards' = 'false'::jsonb
  and result->'campaigns'->0->>'id' = pg_temp.fid('campaign')::text
  and result->'campaigns'->0->'boards' = '[]'::jsonb
  and result->'campaigns'->0->'fundraisers'->0->'board' = 'null'::jsonb
) from payload;
reset role;

select count(*) passed_assertions from pg_temp.phase5a_assertions;
rollback;
