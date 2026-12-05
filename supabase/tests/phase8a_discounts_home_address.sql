\set ON_ERROR_STOP on
begin;
set local statement_timeout = '8s';
\ir phase8a/fixture.sql

select pg_temp.check('home profile table access stays closed', 'ACL',
  not has_table_privilege('authenticated', 'boss_private.discounts_home_addresses', 'SELECT')
  and not has_table_privilege('service_role', 'boss_private.discounts_home_addresses', 'SELECT')
  and not has_function_privilege('anon', 'public.boss_discounts_home_address(text,jsonb)', 'EXECUTE'));

select pg_temp.check('Emerald Coast anchor exists without published catalog entries', 'CATALOG',
  (select count(*) = 1 and bool_and(m.status = 'inactive')
   from public.merchant_markets m where (m.country, m.region, m.market) = ('US', 'FL', 'Emerald Coast'))
  and not exists (select 1 from public.merchant_markets m
    join public.merchant_locations l on l.market_id = m.id
    where (m.country, m.region, m.market) = ('US', 'FL', 'Emerald Coast')));

set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('eligible holder has an empty profile by default', 'ADDRESS',
  public.boss_discounts_home_address('read') = '{"can_save":true,"address":null}'::jsonb);
select pg_temp.check('holder can save own address fields', 'ADDRESS',
  (public.boss_discounts_home_address('save',
    '{"street":"4 Example Lane","city":"Synthetic City","state":"FL","zip":"00000"}')
    -> 'address' ->> 'street') = '4 Example Lane');
select pg_temp.denied('saving cannot target another person or include coordinates',
  $$select public.boss_discounts_home_address('save',
    '{"street":"4 Example Lane","city":"Synthetic City","state":"FL","zip":"00000","person_id":"20000000-0000-4000-8000-000000000001"}')$$,
  'PT422');
select pg_temp.denied('malformed ZIP cannot be stored directly',
  $$select public.boss_discounts_home_address('save',
    '{"street":"4 Example Lane","city":"Synthetic City","state":"FL","zip":"no"}')$$,
  '23514');

select pg_temp.actor('household-only');
select pg_temp.check('household relationship cannot read the holder address', 'PRIVACY',
  public.boss_discounts_home_address('read') = '{"can_save":false,"address":null}'::jsonb);
select pg_temp.denied('nonholder cannot save a Discounts home address',
  $$select public.boss_discounts_home_address('save',
    '{"street":"5 Example Lane","city":"Synthetic City","state":"FL","zip":"00000"}')$$,
  'PT403');
select public.boss_discounts_home_address('remove');

select pg_temp.actor('parent');
select pg_temp.check('different signed user cannot remove holder address', 'PRIVACY',
  public.boss_discounts_home_address('read')->'address'->>'street' = '4 Example Lane');
select pg_temp.check('holder can remove their address', 'ADDRESS',
  public.boss_discounts_home_address('remove') = '{"can_save":true,"address":null}'::jsonb);
select pg_temp.check('address removal persists', 'ADDRESS',
  public.boss_discounts_home_address('read') = '{"can_save":true,"address":null}'::jsonb);

reset role;
set constraints all immediate;
select count(*) as passed_assertions from pg_temp.phase5a_assertions;
rollback;
