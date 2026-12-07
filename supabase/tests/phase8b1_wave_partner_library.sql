\set ON_ERROR_STOP on
begin;
set local statement_timeout='8s';
\ir phase8b1/fixture.sql
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('library starts empty','LIBRARY',
  public.boss_partners_read('{"mode":"customer_library"}')->'saved_history'='[]'::jsonb);
select pg_temp.check('save category with the caller-bound command','LIBRARY',
  public.boss_partners_mutate('{"action":"customer_library.set","category":"travel","saved":true}')
    ->'saved_history' @> '[{"category":"travel","saved":true}]'::jsonb);
select pg_temp.check('same desired state saves only once','LIBRARY',
  jsonb_array_length(public.boss_partners_mutate('{"action":"customer_library.set","category":"travel","saved":true}')
    ->'saved_history')=1);
select pg_temp.check('new preference is available on a fresh read','LIBRARY',
  public.boss_partners_read('{"mode":"customer_library"}')->'saved_history' @> '[{"category":"travel","saved":true}]'::jsonb);
select pg_temp.denied('arbitrary or catalog categories rejected',
  'select public.boss_partners_mutate(''{"action":"customer_library.set","category":"private_offer","saved":true}'')','PT422');
select pg_temp.denied('identity substitution rejected',
  'select public.boss_partners_read(''{"mode":"customer_library","person_id":"00000000-0000-0000-0000-000000000001"}'')','PT422');
select pg_temp.denied('read path cannot mutate',
  'select public.boss_partners_read(''{"mode":"customer_library","category":"gift_card","saved":true}'')','PT422');
select pg_temp.check('unsave preserves safe saved history','LIBRARY',
  public.boss_partners_mutate('{"action":"customer_library.set","category":"travel","saved":false}')
    ->'saved_history' @> '[{"category":"travel","saved":false}]'::jsonb);
select pg_temp.check('resave restores the favorite','LIBRARY',
  public.boss_partners_mutate('{"action":"customer_library.set","category":"travel","saved":true}')
    ->'saved_history' @> '[{"category":"travel","saved":true}]'::jsonb);
select pg_temp.actor('staff');
select pg_temp.check('other signed actor has separate history','LIBRARY',
  public.boss_partners_read('{"mode":"customer_library"}')->'saved_history'='[]'::jsonb);
select pg_temp.denied('merchant staff cannot read private favorites table',
  'select * from boss_private.partner_customer_favorites','42501');
select pg_temp.check('discovery remains gated and empty','LIBRARY',
  public.boss_partners_read('{"mode":"discovery"}')->'benefits'='[]'::jsonb);
reset role;
set local role anon;
select pg_temp.denied('anon cannot read customer history',
  'select public.boss_partners_read(''{"mode":"customer_library"}'')','42501');
reset role;
select count(*) as passed_assertions from phase5a_assertions;
rollback;
