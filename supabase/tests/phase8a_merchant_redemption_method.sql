\set ON_ERROR_STOP on
begin;
set local statement_timeout = '8s';
\ir phase8a/fixture.sql

create function pg_temp.redemption_input(label text) returns jsonb language sql stable as $$
  select pg_temp.mi(jsonb_build_object('location_id', pg_temp.mid('loc-a'),
    'revision_id', pg_temp.mid('offer'), 'capability', pg_temp.proof(label)))
$$;
create function pg_temp.portal_input() returns jsonb language sql stable as $$
  select pg_temp.mi('{"mode":"portal"}')
$$;
create function pg_temp.redemption_config(method text, code text default null) returns jsonb language sql volatile as $$
  select pg_temp.mi(jsonb_strip_nulls(jsonb_build_object(
    'expected_version', public.boss_merchants_read(pg_temp.portal_input())->'merchant'->'version',
    'redemption_method', method, 'redemption_code', code)))
$$;
grant execute on function pg_temp.redemption_input(text), pg_temp.portal_input(), pg_temp.redemption_config(text,text)
  to authenticated;

select pg_temp.check('configuration is closed to signed, anonymous and worker roles', 'ACL',
  (select relrowsecurity from pg_class where oid = 'boss_private.merchant_redemption_methods'::regclass)
  and not exists (select 1 from unnest(array['anon','authenticated','service_role','boss_payment_worker']) role
    where has_table_privilege(role, 'boss_private.merchant_redemption_methods', 'SELECT, INSERT, UPDATE, DELETE')));
select pg_temp.check('legacy helpers are private', 'ACL',
  not exists (select 1 from pg_proc p cross join unnest(array['anon','authenticated','service_role','boss_payment_worker']) role
    where p.pronamespace = 'boss_private'::regnamespace
      and p.proname in ('merchant_command_keys_phase8a','merchant_operate_phase8a','merchant_read_phase8a','merchant_mutate_phase8a')
      and has_function_privilege(role, p.oid, 'EXECUTE')));

set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('unconfigured merchant keeps the previous one-time proof contract', 'COMPATIBILITY',
  not (pg_temp.mm('legacy-intent','intent.create',pg_temp.redemption_input('legacy')) ? 'redemption_method'));
select pg_temp.check('unconfigured merchant is never presented as honor', 'COMPATIBILITY',
  not (public.boss_merchants_read(pg_temp.portal_input()) ? 'redemption_method'));

-- Search the entire JSON projection, including embedded values. A four-digit
-- substring can occur in generated UUIDs and timestamp fractions. Use a
-- leading-zero numeric marker longer than any uninterrupted UUID segment.
create temp table merchant_redemption_config_inputs as
  select 'numeric'::text as label, pg_temp.redemption_config('numeric','00421758163902574618') as input;
select pg_temp.mm('method-numeric','merchant.edit',input) from merchant_redemption_config_inputs where label = 'numeric';
select pg_temp.check('profile replay does not rewrite configuration', 'REPLAY',
  (pg_temp.mm('method-numeric','merchant.edit',(select input from merchant_redemption_config_inputs where label = 'numeric'))->>'replayed')::boolean);
select pg_temp.denied('same request cannot submit a different merchant code',
  $test$select pg_temp.mm('method-numeric','merchant.edit',
    (select input || '{"redemption_code":"0099"}'::jsonb from merchant_redemption_config_inputs where label = 'numeric'))$test$, 'PT409');
select pg_temp.denied('new request with old expected merchant version cannot overwrite code',
  $test$select pg_temp.mm('method-version-conflict','merchant.edit',
    (select input || '{"redemption_code":"0099"}'::jsonb from merchant_redemption_config_inputs where label = 'numeric'))$test$, 'PT409');
select pg_temp.check('merchant owners can read their exact code preserving leading zeroes', 'CONFIGURATION',
  public.boss_merchants_read(pg_temp.portal_input())->'redemption_method' = '{"kind":"numeric","code":"00421758163902574618"}');
select pg_temp.denied('text, numeric and mixed methods require their declared form',
  $test$select pg_temp.mm('method-invalid','merchant.edit',pg_temp.redemption_config('numeric','Text'))$test$, 'PT422');
select pg_temp.denied('merchant code cannot contain whitespace or newlines',
  $test$select pg_temp.mm('method-invalid-whitespace','merchant.edit',pg_temp.redemption_config('mixed',E'Save42\n'))$test$, 'PT422');
select pg_temp.denied('honor rejects a supplied code',
  $test$select pg_temp.mm('method-invalid-honor','merchant.edit',pg_temp.redemption_config('honor','A1'))$test$, 'PT422');
select pg_temp.denied('numeric codes cannot be JSON numbers',
  $test$select pg_temp.mm('method-invalid-number','merchant.edit',pg_temp.redemption_config('numeric','00421758163902574618') || '{"redemption_code":42}'::jsonb)$test$, 'PT422');
select pg_temp.denied('merchant owner cannot set another merchant method',
  $test$select pg_temp.mm('method-other','merchant.edit',pg_temp.redemption_config('honor') ||
    jsonb_build_object('merchant_id',pg_temp.mid('merchant-other','merchant_id')))$test$, 'PT403');

select pg_temp.check('member browse never includes the merchant code', 'PROJECTION',
  public.boss_merchants_read(jsonb_build_object('mode','consumer','market_id',pg_temp.mid('market','market_id')))::text !~ 'redemption_method|redemption_code|00421758163902574618');
select pg_temp.check('eligible signed intent returns the configured merchant method', 'PROJECTION',
  pg_temp.mm('method-intent','intent.create',pg_temp.redemption_input('current'))->'redemption_method' = '{"kind":"numeric","code":"00421758163902574618"}');
select pg_temp.check('authorized intent replay attaches current method', 'REPLAY',
  pg_temp.mm('method-intent','intent.create',pg_temp.redemption_input('current'))->'redemption_method' = '{"kind":"numeric","code":"00421758163902574618"}');

select pg_temp.actor('household-only');
select pg_temp.denied('household relationship alone cannot get the merchant code',
  $test$select pg_temp.mm('ineligible-method-intent','intent.create',pg_temp.redemption_input('household'))$test$, 'PT403');

select pg_temp.actor('staff');
select pg_temp.check('exact-location clerk cannot read company method settings', 'AUTHORIZATION',
  not (public.boss_merchants_read(pg_temp.portal_input() || jsonb_build_object('location_id',pg_temp.mid('loc-a'))) ? 'redemption_method'));
select pg_temp.denied('redemption clerk cannot configure merchant company method',
  $test$select pg_temp.mm('clerk-method','merchant.edit',pg_temp.mi('{"expected_version":1,"redemption_method":"honor"}'))$test$, 'PT403');
select pg_temp.check('canonical BOSS proof verifies without sharing member data or merchant code', 'SEPARATION',
  (pg_temp.mm('method-verify','token.verify',pg_temp.mi(jsonb_build_object(
    'location_id',pg_temp.mid('loc-a'),'capability',pg_temp.proof('current')))) - 'action' - 'replayed' - 'valid' - 'title' - 'terms' - 'remaining_uses') = '{}');
select pg_temp.denied('configured numeric merchant code cannot replace the BOSS proof',
  $test$select pg_temp.mm('method-config-verify','token.verify',pg_temp.mi(jsonb_build_object(
    'location_id',pg_temp.mid('loc-a'),'capability','00421758163902574618')))$test$, 'PT422');
select pg_temp.denied('short merchant code cannot be submitted as the BOSS proof',
  $test$select pg_temp.mm('method-code-verify','token.verify',pg_temp.mi(jsonb_build_object(
    'location_id',pg_temp.mid('loc-a'),'capability','0042')))$test$, 'PT422');
select pg_temp.mm('method-redeem','token.redeem',pg_temp.mi(jsonb_build_object(
  'location_id',pg_temp.mid('loc-a'),'capability',pg_temp.proof('current'))));
select pg_temp.actor('parent');
select pg_temp.denied('consumed intent cannot replay its merchant code',
  $test$select pg_temp.mm('method-intent','intent.create',pg_temp.redemption_input('current'))$test$, 'PT403');

select pg_temp.mm('method-text','merchant.edit',pg_temp.redemption_config('text','SAVE'));
select pg_temp.check('text mode persists', 'CONFIGURATION',
  public.boss_merchants_read(pg_temp.portal_input())->'redemption_method' = '{"kind":"text","code":"SAVE"}');
select pg_temp.mm('method-mixed','merchant.edit',pg_temp.redemption_config('mixed','Save42'));
select pg_temp.check('mixed mode persists', 'CONFIGURATION',
  public.boss_merchants_read(pg_temp.portal_input())->'redemption_method' = '{"kind":"mixed","code":"Save42"}');
select pg_temp.mm('method-honor','merchant.edit',pg_temp.redemption_config('honor'));
select pg_temp.check('an eligible honor offer has no code and still mints an exact BOSS intent', 'SEPARATION',
  pg_temp.mm('honor-intent','intent.create',pg_temp.redemption_input('honor'))->'redemption_method' = '{"kind":"honor"}');

reset role;
set local role anon;
select pg_temp.check('public directory never includes the merchant method', 'PROJECTION',
  public.boss_merchants_directory(jsonb_build_object('market_id',pg_temp.mid('market','market_id')))::text !~ 'redemption_method|redemption_code|00421758163902574618|Save42');
reset role;

select pg_temp.check('code and method are absent from immutable audit and replay receipts', 'PROJECTION',
  not exists(select 1 from boss_private.merchant_receipts where result::text ~ 'redemption_method|redemption_code|00421758163902574618|Save42')
  and not exists(select 1 from public.merchant_history where details::text ~ 'redemption_method|redemption_code|00421758163902574618|Save42'));
select pg_temp.check('merchant honor policy is scoped to the exact business', 'AUTHORIZATION',
  (select count(*) = 1 and bool_and(merchant_id = pg_temp.mid('merchant','merchant_id') and method = 'honor' and code is null)
   from boss_private.merchant_redemption_methods));

select count(*) passed_assertions, 'Wave 1 per-merchant redemption method' suite from phase5a_assertions;
rollback;
