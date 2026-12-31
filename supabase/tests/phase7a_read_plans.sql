\set ON_ERROR_STOP on
begin;
set local statement_timeout='8s';
\ir phase7a/fixture.sql

-- Exercise repeated calls on one connection. Only the query plan can
-- survive between calls. Role, module and participant checks stay current.
select pg_temp.check('role checks remain scoped after repeated evaluation', 'PLAN',
  bool_and(boss_private.fundraising_role(pg_temp.f('admin'),'fundraising.view',pg_temp.f('org'))
    and not boss_private.fundraising_role(pg_temp.f('other-admin'),'fundraising.view',pg_temp.f('org'))))
  from generate_series(1,12);
select pg_temp.check('module initially active','PLAN',
  boss_private.fundraising_module(pg_temp.f('org'),'fundraising'));
select pg_temp.check('enrolled participant initially eligible','PLAN',
  boss_private.fundraising_eligible(f)) from public.fundraising_fundraisers f where f.id=pg_temp.fid('fundraiser');

update public.role_assignments set ends_at=now()-interval '1 minute' where id=pg_temp.f('role-admin');
update public.organization_modules set ends_at=now()-interval '1 minute'
 where organization_id=pg_temp.f('org') and module_id=(select id from public.modules where key='fundraising');
update public.organization_memberships set ends_at=now()-interval '1 minute'
 where organization_id=pg_temp.f('org') and person_id=(select person_id from public.fundraising_fundraisers where id=pg_temp.fid('fundraiser'));
select pg_temp.check('role expiry observed','PLAN',
  not boss_private.fundraising_role(pg_temp.f('admin'),'fundraising.view',pg_temp.f('org')));
select pg_temp.check('module expiry observed','PLAN',
  not boss_private.fundraising_module(pg_temp.f('org'),'fundraising'));
select pg_temp.check('participant membership expiry observed','PLAN',
  not boss_private.fundraising_eligible(f)) from public.fundraising_fundraisers f where f.id=pg_temp.fid('fundraiser');
select count(*) as passed_assertions from phase5a_assertions where category='PLAN';
rollback;
