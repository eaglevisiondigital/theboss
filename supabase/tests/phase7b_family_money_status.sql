-- Local synthetic family, membership and financial evidence. All rows roll back.
begin;
\ir phase7b/fixture.sql

select pg_temp.success('money-status-confirmed', 2501);
set local role anon;
select public.boss_fundraising_support(jsonb_build_object('action', 'intent',
  'request_id', pg_temp.f('request-money-status-pending'), 'input', jsonb_build_object(
    'path', pg_temp.fpath('share'), 'capability', repeat('ab', 32),
    'display_name', 'Synthetic pending supporter', 'anonymous', true, 'amount_minor', 9000)));
reset role;

insert into public.households(id, name)
values (pg_temp.f('household-two'), 'Synthetic Game Center household');
insert into public.household_memberships(household_id, person_id, starts_at)
select pg_temp.f('household-two'), pg_temp.f(label), now() - interval '1 day'
from unnest(array['parent', 'child1']) label;

insert into public.discount_products(id, code, name, kind, created_by)
select pg_temp.f('membership-product-' || label), 'money_status_' || label, title, 'digital', pg_temp.f('admin')
from (values ('personal', 'Personal membership'), ('primary', 'Household membership'),
  ('secondary', 'Other household membership')) products(label, title);
insert into public.discount_product_revisions(id, product_id, revision, membership_product_id, subject_type,
  claim_policy, currency, price_minor, country, region, market, tier, fulfillment_type, starts_at, created_by)
select pg_temp.f('membership-revision-' || label), pg_temp.f('membership-product-' || label), 1,
  pg_temp.f('membership-product-' || label), subject_type, claim_policy, 'USD', 0, 'US',
  'Synthetic coverage region', 'Synthetic coverage market', 'local', 'digital', now() - interval '1 day', pg_temp.f('admin')
from (values ('personal', 'person', 'authenticated_self'), ('primary', 'household', 'household_primary_contact'),
  ('secondary', 'household', 'household_primary_contact')) revisions(label, subject_type, claim_policy);
insert into public.discount_memberships(id, product_id, subject_type, subject_id, country, region, market)
select pg_temp.f('membership-' || label), pg_temp.f('membership-product-' || label), subject_type, pg_temp.f(subject),
  'US', 'Synthetic coverage region', 'Synthetic coverage market'
from (values ('personal', 'person', 'parent'), ('primary', 'household', 'household'),
  ('secondary', 'household', 'household-two')) memberships(label, subject_type, subject);
insert into public.discount_member_sources(membership_id, revision_id, kind, source_key, tier, starts_at, ends_at)
select pg_temp.f('membership-' || label), pg_temp.f('membership-revision-' || label), 'fundraising_trial',
  'money-status-fixture-' || label, 'local', now() - interval '1 day', now() + interval '10 days'
from unnest(array['personal', 'primary', 'secondary']) label;
set constraints all immediate;

create function pg_temp.money_status(household text default null) returns jsonb language sql as $$
  select public.boss_family_money_status(pg_temp.f(household))
$$;
grant execute on function pg_temp.money_status(text) to authenticated;
select pg_temp.check('family status is authenticated-only', 'ACL',
  not has_function_privilege('anon', 'public.boss_family_money_status(uuid)', 'execute')
  and not has_function_privilege('service_role', 'public.boss_family_money_status(uuid)', 'execute')
  and not has_function_privilege('boss_payment_worker', 'public.boss_family_money_status(uuid)', 'execute')
  and not (select prosecdef from pg_proc where oid = 'public.boss_family_money_status(uuid)'::regprocedure));

set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.bm('wallet.provision', jsonb_build_object('organization_id', pg_temp.f('org'),
  'household_id', pg_temp.f('household'), 'dependent_person_id', pg_temp.f('child1'), 'currency', 'CAD'));
select pg_temp.check('same-name households stay selectable by exact ID', 'SCOPE', (
  select jsonb_array_length(data->'households') = 2 and data->>'household_id' = pg_temp.f('household')::text
  from pg_temp.money_status('household') data));
select pg_temp.check('canonical noncash value retains currencies and originating organization', 'VALUE', (
  select jsonb_array_length(data->'wallets') = 2 and data->'wallets' @> '[{"currency":"USD","available_minor":"1250",
    "organizations":[{"name":"Synthetic Game Center tenant","available_minor":"1250"}]},
    {"currency":"CAD","available_minor":"0"}]'::jsonb
  from pg_temp.money_status('household') data));
select pg_temp.check('only confirmed participant fundraising appears', 'SOURCE', (
  select data->'fundraising' = jsonb_build_array(jsonb_build_object('id', pg_temp.fid('fundraiser'),
    'campaign', 'Synthetic fundraising', 'participant', 'Synthetic Child1', 'currency', 'USD', 'confirmed_minor', '2501'))
  from pg_temp.money_status('household') data));
select pg_temp.check('Discounts separates own personal membership and exact household membership', 'DISCOUNTS', (
  select jsonb_array_length(data->'discounts') = 2 and data->'discounts' @> '[{"name":"Personal membership",
    "subject_type":"person","state":"trial","tier":"local"},{"name":"Household membership",
    "subject_type":"household","state":"trial","tier":"local"}]'::jsonb
  from pg_temp.money_status('household') data));
select pg_temp.check('second household excludes first household Wallet and fundraising for their shared child', 'SCOPE', (
  select data->'wallets' = '[]'::jsonb and data->'fundraising' = '[]'::jsonb
    and jsonb_array_length(data->'discounts') = 2 and data->'discounts' @> '[{"name":"Personal membership"},
    {"name":"Other household membership"}]'::jsonb
  from pg_temp.money_status('household-two') data));
select pg_temp.check('finance payload omits donors, settlement, cards, commerce and contact data', 'PRIVACY', (
  select data::text !~ 'supporter|donor|source|settlement|payment|checkout|board|serial|display_id|market|email|mobile|address|provenance'
  from pg_temp.money_status('household') data));
select pg_temp.actor('coach');
select pg_temp.denied('team staff cannot probe household money or household existence',
  $$select pg_temp.money_status('household')$$);
select pg_temp.check('team staff without household or membership see an empty personal scope', 'SCOPE', (
  select data->'households' = '[]'::jsonb and data->'discounts' = '[]'::jsonb
    and data->'wallets' = '[]'::jsonb and data->'fundraising' = '[]'::jsonb
  from pg_temp.money_status() data));
reset role;

-- Accept an actual Wave 2 schedule viewer invitation for an independently
-- current household member. The membership authorizes Discounts on both reads.
update public.people set date_of_birth = date '1970-01-01' where id = pg_temp.f('household-only');
update public.guardian_relationships set can_manage_profile = true where id = pg_temp.f('guardian-child1');
create temp table money_viewer on commit drop as
select child.id subject_id, recipient.id recipient_id, null::uuid invitation_id
from public.household_memberships child
join public.household_memberships recipient on recipient.household_id = child.household_id
where child.household_id = pg_temp.f('household') and child.person_id = pg_temp.f('child1')
  and recipient.person_id = pg_temp.f('household-only');
grant select, update on money_viewer to authenticated;

set local role authenticated;
select pg_temp.actor('household-only');
select pg_temp.check('household member can independently view Discounts only', 'AUTH', (
  select data->'wallets' = '[]'::jsonb and data->'fundraising' = '[]'::jsonb
    and jsonb_array_length(data->'discounts') = 1 and data->'discounts' @> '[{"name":"Household membership"}]'::jsonb
  from pg_temp.money_status('household') data));
select pg_temp.actor('parent');
update money_viewer set invitation_id = (public.boss_engage_family_viewers('issue', null, subject_id, recipient_id)->>'id')::uuid;
select pg_temp.actor('household-only');
select pg_temp.check('viewer accepts a verified E5 invitation', 'E5', (
  select public.boss_engage_family_viewers('accept', invitation_id)->>'id' = invitation_id::text from money_viewer));
select pg_temp.check('accepted E5 invitation adds no Wallet, fundraising or personal Discounts grant', 'E5', (
  select data->'wallets' = '[]'::jsonb and data->'fundraising' = '[]'::jsonb
    and jsonb_array_length(data->'discounts') = 1 and data->'discounts' @> '[{"name":"Household membership"}]'::jsonb
  from pg_temp.money_status('household') data));
reset role;

insert into boss_private.guardianship_disputes(id, guardian_person_id, household_id, household_dependents)
values (pg_temp.f('other-household-hold'), pg_temp.f('parent'), pg_temp.f('household-two'), array[pg_temp.f('child1')]);
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.denied('a quarantined household is removed from money status selection',
  $$select pg_temp.money_status('household-two')$$);
select pg_temp.check('a shared participant on hold is omitted even when fundraising is bound to another household', 'AUTH',
  pg_temp.money_status('household')->'fundraising' = '[]'::jsonb);
reset role;
update boss_private.guardianship_disputes set released_at = clock_timestamp() where id = pg_temp.f('other-household-hold');
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('effective fundraising status follows the cleared hold', 'AUTH',
  pg_temp.money_status('household')#>>'{fundraising,0,confirmed_minor}' = '2501');
reset role;

update public.fundraising_fundraisers set household_id = null where id = pg_temp.fid('fundraiser');
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('unbound legacy fundraising stays outside the household status', 'SCOPE',
  pg_temp.money_status('household')->'fundraising' = '[]'::jsonb
  and pg_temp.money_status('household-two')->'fundraising' = '[]'::jsonb);
reset role;

insert into public.merchant_markets(id, country, region, market)
values (pg_temp.f('money-market'), 'US', 'Synthetic', 'Money status fixture');
insert into public.merchants(id, name, category, primary_market_id, created_by)
values (pg_temp.f('money-merchant'), 'Synthetic money merchant', 'retail', pg_temp.f('money-market'), pg_temp.f('parent'));
insert into public.merchant_access_assignments(merchant_id, person_id, role_id, starts_at, granted_by)
select pg_temp.f('money-merchant'), pg_temp.f('parent'), id, now() - interval '1 day', pg_temp.f('admin')
from public.roles where key = 'merchant_owner';
insert into public.role_assignments(person_id, role_id, scope_type, starts_at)
select pg_temp.f('household-only'), id, 'platform', now() - interval '1 day'
from public.roles where key = 'merchant_network_staff';

set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.denied('merchant owner is denied even with Wallet and guardian authority',
  $$select pg_temp.money_status('household')$$);
select pg_temp.actor('household-only');
select pg_temp.denied('merchant sales network is denied even with membership and an active viewer grant',
  $$select pg_temp.money_status()$$);
reset role;

update public.role_assignments set status = 'inactive'
where person_id = pg_temp.f('household-only') and role_id = (select id from public.roles where key = 'merchant_network_staff');
insert into public.merchant_sales_assignments(person_id, role_id, market_id, starts_at, granted_by)
select pg_temp.f('household-only'), id, pg_temp.f('money-market'), now() - interval '1 day', pg_temp.f('admin')
from public.roles where key = 'sales_rep';
set local role authenticated;
select pg_temp.actor('household-only');
select pg_temp.denied('an exact-market Sales assignment is denied independently of the platform commercial role',
  $$select pg_temp.money_status('household')$$);
reset role;

select count(*) passed_assertions, 'Wave 3 E11 family money status' suite from phase5a_assertions;
rollback;
