-- Run only on cfgezlchrknnmpluipjj. Counts and privileges only.
begin transaction isolation level repeatable read read only;
with current_routes as (
  select r.* from public.payment_routing_revisions r
  where r.starts_at <= now() and (r.ends_at is null or r.ends_at > now())
    and (select state from public.payment_routing_events e where e.routing_id=r.id
         order by created_at desc,id desc limit 1)='active'
), configuration as (
  select
    (select count(*) from public.processing_accounts) as accounts,
    (select count(*) from public.processing_accounts where status='active') as active_accounts,
    (select count(*) from public.processing_accounts where environment='production') as production_accounts,
    (select count(*) from boss_private.processing_bindings where revoked_at is null) as unrevoked_bindings,
    (select count(*) from current_routes) as current_routes,
    (select count(*) from public.settlement_policy_revisions) as policy_revisions,
    (select count(*) from current_routes r join public.processing_accounts a
       on a.id=r.account_id and a.organization_id=r.organization_id
       join boss_private.processing_bindings b on b.account_id=a.id
       where a.status='active' and a.environment='sandbox' and b.verified_environment=a.environment
       and b.revoked_at is null and r.currency=any(a.currencies)
       and exists(select from public.settlement_policy_revisions p where p.organization_id=r.organization_id
         and p.currency=r.currency and p.purpose=r.purpose)) as sandbox_route_candidates
), activity as (
  select
    (select count(*) from public.payment_checkouts where external_minor>0) as external_checkouts,
    (select count(*) from public.provider_operations) as operations,
    (select count(*) from public.provider_event_evidence) as events,
    (select count(*) from public.external_payment_tenders) as tenders,
    (select count(*) from public.payment_recurring_work where state in ('ready','claimed')) as recurring_work,
    (select count(*) from public.payment_dispute_cases) as disputes,
    (select count(*) from public.payment_reconciliation_runs) as reconciliation_runs
), access_checks as (
  select count(*) filter(where has_function_privilege(role_name,signature,'execute')) as unexpected_worker_grants
  from (values ('anon'),('authenticated'),('service_role')) roles(role_name)
  cross join (values ('boss_private.rails_worker_claim(uuid)'),
    ('boss_private.rails_worker_finish(uuid,uuid,timestamptz,jsonb,text,text)')) functions(signature)
)
select 'blocked' as external_processing,
  case when production_accounts+active_accounts+unrevoked_bindings+current_routes+external_checkouts+
    operations+events+tenders+recurring_work+unexpected_worker_grants+disputes+reconciliation_runs>0
    then 'review configuration or activity' else 'no active path observed' end as finding,
  configuration.*, activity.*, access_checks.*
from configuration cross join activity cross join access_checks;
rollback;
