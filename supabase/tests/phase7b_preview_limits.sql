\set ON_ERROR_STOP on
-- Synthetic camp fees only. A preview must leave the fee and the ledger intact.
begin;
set local statement_timeout = '8s';
\ir phase7b/fixture.sql

insert into public.organization_modules(organization_id, module_id, status, configuration, starts_at)
select pg_temp.f('org'), id, 'active', '{"fees":true}', now() - interval '1 day'
from public.modules where key = 'registration';
insert into public.registration_offerings(id, organization_id, title, scope_type, scope_id, created_by_person_id, updated_by_person_id)
values (pg_temp.f('offering'), pg_temp.f('org'), 'Synthetic fees', 'organization', pg_temp.f('org'), pg_temp.f('admin'), pg_temp.f('admin'));
insert into public.registrations(id, organization_id, offering_id, participant_id, household_id, submitted_by_person_id, offering_snapshot, participant_snapshot)
values (pg_temp.f('registration'), pg_temp.f('org'), pg_temp.f('offering'), pg_temp.f('participant-child1'), pg_temp.f('household'), pg_temp.f('parent'), '{}', '{}');
insert into public.charges(id, organization_id, registration_id, participant_id, household_id, title, charge_type, original_amount_minor, currency, created_by_person_id)
select pg_temp.f(label), pg_temp.f('org'), pg_temp.f('registration'), pg_temp.f('participant-child1'),
       pg_temp.f('household'), label, 'camp', amount, 'USD', pg_temp.f('admin')
from (values ('Full camp fee', 50000), ('Standard camp fee', 5000), ('Small camp fee', 500), ('Waived camp fee', 0)) as fees(label, amount);

create function pg_temp.fee_preview(label text) returns jsonb language sql as $$
  select public.boss_bucks_read(jsonb_build_object('wallet_id', pg_temp.w(), 'charge_id', pg_temp.f(label)))->'charges'->0
$$;
grant execute on function pg_temp.fee_preview(text) to authenticated;

set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('zero wallet preserves full camp fee', 'PREVIEW',
  pg_temp.fee_preview('Full camp fee') @>
    '{"due_minor":"50000","eligible_minor":"0","available_minor":"0","remaining_minor":"50000","payment_available":false}');
reset role;
select pg_temp.check('zero preview posts nothing', 'PREVIEW',
  not exists (select from public.boss_bucks_postings p join public.boss_bucks_accounts a on a.id = p.account_id where a.wallet_id = pg_temp.w())
  and not exists (select from public.payment_allocations where organization_id = pg_temp.f('org')));

-- A disposable $20 source earns $10 under the fixture policy.
select pg_temp.success('small-credit', 2000);
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('cap eligible credit at five dollar fee with ten available', 'PREVIEW',
  pg_temp.fee_preview('Small camp fee') @>
    '{"due_minor":"500","eligible_minor":"500","available_minor":"1000","remaining_minor":"0","payment_available":false}');
select pg_temp.check('a waived fee preserves all available credit', 'PREVIEW',
  pg_temp.fee_preview('Waived camp fee') @>
    '{"due_minor":"0","eligible_minor":"0","available_minor":"1000","remaining_minor":"0","payment_available":false}');

-- Reproduce both reads made by the Wallet and Family Hub pages. Resolve
-- the Wallet from the selected household before requesting scoped charges.
with selected as materialized (
  select public.boss_family_hub_read(date_trunc('week', now()),
    date_trunc('week', now()) + interval '7 days', pg_temp.f('household')) as hub
), previews as materialized (
  select hub, public.boss_bucks_read('{"mode":"family"}'::jsonb) as direct,
    public.boss_bucks_read(jsonb_build_object('mode', 'family',
      'wallet_id', hub->'wallet_ids'->>0)) as scoped
  from selected
)
select pg_temp.check('Family Hub and Wallet agree on four expenses and allow no payment', 'PREVIEW',
  hub->>'household_id' = pg_temp.f('household')::text
  and hub->'wallet_ids' = jsonb_build_array(pg_temp.w())
  and jsonb_array_length(scoped->'charges') = 4
  and direct->'charges' = scoped->'charges'
  and scoped->'charges' @> '[{"due_minor":"5000","available_minor":"1000","eligible_minor":"1000","remaining_minor":"4000"}]'
  and (select bool_and(c->'payment_available' = 'false'::jsonb and c->>'wallet_id' = pg_temp.w()::text)
       from jsonb_array_elements(scoped->'charges') c)
  and scoped->'payments' = '[]'::jsonb and direct->'payments' = '[]'::jsonb)
from previews;
reset role;
select pg_temp.check('five still due and ten available after preview', 'PREVIEW',
  boss_private.bucks_available(pg_temp.w()) = 1000
  and boss_private.registration_charge_balance(pg_temp.f('Small camp fee'))->>'balance_due_minor' = '500'
  and boss_private.registration_charge_balance(pg_temp.f('Waived camp fee'))->>'payment_status' = 'waived'
  and not exists (select from public.payment_allocations where organization_id = pg_temp.f('org'))
  and not exists (select from public.payments where organization_id = pg_temp.f('org')));

select count(*) as passed_assertions, 'Phase 7B fee preview limits' as suite from pg_temp.phase5a_assertions;
rollback;
