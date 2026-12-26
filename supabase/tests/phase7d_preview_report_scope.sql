\set ON_ERROR_STOP on
-- Disposable PostgreSQL only. Read the same report projections as the portal.
begin;
set local statement_timeout = '8s';
\ir phase7b/fixture.sql

insert into public.role_assignments(person_id, role_id, scope_type, starts_at)
select pg_temp.f('household-only'), id, 'platform', now() - interval '1 day'
from public.roles where key = 'super_administrator';
insert into public.role_assignments(person_id, role_id, scope_type, scope_id, organization_id, starts_at)
select pg_temp.f('parent'), id, 'organization', pg_temp.f('org'), pg_temp.f('org'), now() - interval '1 day'
from public.roles where key = 'organization_finance';

set local role authenticated;
do $$
declare
  tenant text;
  request jsonb;
  finance jsonb;
begin
  -- The platform actor has no organization membership. The finance actor
  -- has an assignment and active membership in just the first organization.
  foreach tenant in array array['org', 'other-org'] loop
    request := jsonb_build_object('mode', 'organization', 'organization_id', pg_temp.f(tenant));
    perform pg_temp.actor('household-only');
    finance := public.boss_payments_read(request);
    perform pg_temp.check('platform finance ' || tenant, 'SCOPE',
      finance->>'organization_id' = pg_temp.f(tenant)::text and finance->>'can_configure' = 'true');
    perform pg_temp.check('platform ledger ' || tenant, 'SCOPE',
      jsonb_typeof(public.boss_bucks_read(request)->'reports') = 'array');

    perform pg_temp.actor('parent');
    if tenant = 'org' then
      finance := public.boss_payments_read(request);
      perform pg_temp.check('organization finance own report', 'SCOPE',
        finance->>'organization_id' = pg_temp.f(tenant)::text and finance->>'can_configure' = 'false');
      perform pg_temp.check('organization finance own ledger', 'SCOPE',
        jsonb_typeof(public.boss_bucks_read(request)->'reports') = 'array');
    else
      perform pg_temp.denied('organization finance other report', format('select public.boss_payments_read(%L)', request));
      perform pg_temp.denied('organization finance other ledger', format('select public.boss_bucks_read(%L)', request));
    end if;

    perform pg_temp.actor('coach');
    perform pg_temp.denied('no reporting role finance ' || tenant, format('select public.boss_payments_read(%L)', request));
    perform pg_temp.denied('no reporting role ledger ' || tenant, format('select public.boss_bucks_read(%L)', request));
  end loop;
end $$;
select count(*) passed_assertions, 'Preview platform and organization report scope' suite from phase5a_assertions;
rollback;
