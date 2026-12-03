\set ON_ERROR_STOP on
begin;
set local statement_timeout = '8s';
\ir phase7a/fixture.sql

insert into public.people(id, display_name) values (pg_temp.f('merchant'), 'Synthetic merchant');
insert into auth.users(id, email, email_confirmed_at)
values (pg_temp.f('auth-merchant'), 'merchant@phase7a.example.invalid', now());
insert into auth.sessions(id, user_id)
values (pg_temp.f('session-merchant'), pg_temp.f('auth-merchant'));
insert into public.user_accounts(person_id, auth_user_id, account_status)
values (pg_temp.f('merchant'), pg_temp.f('auth-merchant'), 'active');
insert into public.organization_memberships(organization_id, person_id, starts_at)
values (pg_temp.f('org'), pg_temp.f('merchant'), now() - interval '1 day');
insert into public.role_assignments(person_id, role_id, scope_type, starts_at)
select pg_temp.f('merchant'), id, 'platform', now() - interval '1 day'
from public.roles where key = 'merchant_network_staff';

create function pg_temp.fundraising_report(extra jsonb default '{}'::jsonb) returns jsonb
language sql as $$
  select public.boss_fundraising_report(jsonb_build_object(
    'organization_id', pg_temp.f('org'), 'campaign_id', pg_temp.fid('campaign')
  ) || extra)
$$;
grant execute on function pg_temp.fundraising_report(jsonb) to authenticated;

select pg_temp.check('only signed report RPC role can execute', 'REPORT',
  not has_function_privilege('anon', 'public.boss_fundraising_report(jsonb)', 'EXECUTE')
  and not has_function_privilege('service_role', 'public.boss_fundraising_report(jsonb)', 'EXECUTE'));

set local role authenticated;
select pg_temp.actor('admin');
with report as (select pg_temp.fundraising_report() p)
select pg_temp.check('approved scoped report is bounded and excludes private contact', 'REPORT',
  p->'summary'->>'confirmed_gross_minor' = '0' and p->'summary'->>'contribution_count' = '0'
  and jsonb_array_length(p->'participants') = 1
  and p->'participants'->0->>'participant_display' = 'Synthetic Child1'
  and p->'participants'->0->>'board_state' = 'published'
  and p::text !~ 'donor|email|mobile|household|person_id|participant_id'
) from report;
select pg_temp.check('participant cursor stays within exact report', 'REPORT',
  pg_temp.fundraising_report(jsonb_build_object('after', pg_temp.fid('fundraiser')))->'participants' = '[]'::jsonb);
select pg_temp.denied('invented team cannot degrade to organization report',
  $$select pg_temp.fundraising_report(jsonb_build_object('team_id', gen_random_uuid()))$$, 'PT403');
select pg_temp.denied('raw financial export input is rejected', $$select pg_temp.fundraising_report('{"financial":true}')$$, 'PT422');

select pg_temp.actor('coach');
select pg_temp.check('same team report permitted', 'REPORT',
  jsonb_array_length(pg_temp.fundraising_report(jsonb_build_object('team_id', pg_temp.f('falcons')))->'participants') = 1);
select pg_temp.denied('team can not export whole organization', 'select pg_temp.fundraising_report()', 'PT403');
select pg_temp.denied('team cannot export sibling rows',
  $$select pg_temp.fundraising_report(jsonb_build_object('team_id', pg_temp.f('wildcats')))$$, 'PT403');
select pg_temp.denied('team viewer cannot end fundraiser',
  $$select pg_temp.fm('fundraiser.end', jsonb_build_object('campaign_id', pg_temp.fid('campaign'), 'fundraiser_id', pg_temp.fid('fundraiser')))$$, 'PT403');
select pg_temp.actor('parent');
select pg_temp.denied('guardian cannot access organization report', 'select pg_temp.fundraising_report()', 'PT403');
select pg_temp.denied('guardian cannot end fundraiser from staff operation',
  $$select pg_temp.fm('fundraiser.end', jsonb_build_object('campaign_id', pg_temp.fid('campaign'), 'fundraiser_id', pg_temp.fid('fundraiser')))$$, 'PT403');
select pg_temp.actor('other-admin');
select pg_temp.denied('unrelated organization cannot export report', 'select pg_temp.fundraising_report()', 'PT403');
select pg_temp.actor('merchant');
select pg_temp.denied('merchant cannot export participant or donor data', 'select pg_temp.fundraising_report()', 'PT403');
select pg_temp.actor('admin');
select pg_temp.denied('mismatched campaign and fundraiser do not end participation',
  $$select pg_temp.fm('fundraiser.end', jsonb_build_object('campaign_id', pg_temp.fid('campaign'), 'fundraiser_id', gen_random_uuid()))$$, 'PT404');
select pg_temp.check('authorized termination returns selected exact fundraiser', 'TERMINATION',
  pg_temp.fm('fundraiser.end', jsonb_build_object('campaign_id', pg_temp.fid('campaign'), 'fundraiser_id', pg_temp.fid('fundraiser')))->>'fundraiser_id' = pg_temp.fid('fundraiser')::text);
select pg_temp.check('ended participant display is no longer in the report', 'TERMINATION',
   pg_temp.fundraising_report()->'participants'->0->'participant_display' = 'null'::jsonb);
reset role;

select pg_temp.check('termination ends only exact fundraiser and revokes its share', 'TERMINATION',
  exists(select 1 from public.fundraising_fundraisers where id = pg_temp.fid('fundraiser') and status = 'ended')
  and not exists(select 1 from public.fundraising_shares where fundraiser_id = pg_temp.fid('fundraiser') and status = 'active')
  and exists(select 1 from public.fundraising_campaigns where id = pg_temp.fid('campaign') and status = 'active'));
select pg_temp.check('exports audit only authorized exact scopes', 'REPORT',
  (select count(*) = 4 and count(*) filter (where scope_type = 'team' and scope_id = pg_temp.f('falcons')) = 1
   and bool_and(after_data::text !~ 'donor|email|mobile|household|name')
   from public.audit_events where action = 'fundraising.report.export' and resource_id = pg_temp.fid('campaign')));
select count(*) passed_assertions from pg_temp.phase5a_assertions;
rollback;
