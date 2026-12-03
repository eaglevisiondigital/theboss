begin;

create temp table deletion_checks(label text primary key) on commit drop;
grant select, insert on deletion_checks to authenticated;

create function pg_temp.id(label text) returns uuid language sql immutable as $$
  select md5('wave2-account-deletion:' || label)::uuid
$$;
create function pg_temp.check(label text, passed boolean) returns void language plpgsql as $$
begin
  if passed is distinct from true then raise exception 'FAIL: %', label; end if;
  insert into pg_temp.deletion_checks values (label);
end $$;
create function pg_temp.denied(label text, command text, state text) returns void language plpgsql as $$
begin
  begin
    execute command;
  exception when others then
    if sqlstate <> state then raise; end if;
    perform pg_temp.check(label, true);
    return;
  end;
  raise exception 'FAIL: %', label;
end $$;
create function pg_temp.actor(label text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object(
    'sub', pg_temp.id('auth-' || label), 'role', 'authenticated',
    'is_anonymous', false, 'session_id', pg_temp.id('session-' || label)
  )::text, true)::text
$$;
grant execute on function pg_temp.id(text), pg_temp.check(text,boolean),
  pg_temp.denied(text,text,text), pg_temp.actor(text) to authenticated;

insert into auth.users(id, email, email_confirmed_at, is_anonymous)
select pg_temp.id('auth-' || actor), actor || '@deletion.example.invalid', now(), false
from unnest(array['customer', 'merchant']) actor;
insert into auth.sessions(id, user_id)
select pg_temp.id('session-' || actor), pg_temp.id('auth-' || actor)
from unnest(array['customer', 'merchant']) actor;
insert into public.people(id, display_name) values (pg_temp.id('merchant-person'), 'Synthetic merchant');
insert into public.user_accounts(auth_user_id, person_id, account_status)
values (pg_temp.id('auth-merchant'), pg_temp.id('merchant-person'), 'active');
insert into public.merchant_markets(id, country, region, market)
values (pg_temp.id('merchant-market'), 'US', 'Synthetic', 'Deletion request fixture');
insert into public.merchants(id, name, category, primary_market_id, created_by)
values (pg_temp.id('merchant'), 'Synthetic merchant', 'retail', pg_temp.id('merchant-market'), pg_temp.id('merchant-person'));
insert into public.merchant_access_assignments(merchant_id, person_id, role_id, granted_by, starts_at)
select pg_temp.id('merchant'), pg_temp.id('merchant-person'), id, pg_temp.id('merchant-person'), now()
from public.roles where key = 'merchant_owner';

select pg_temp.check('anonymous and payment roles cannot call intake RPC',
  not has_function_privilege('anon', 'public.boss_account_deletion_request(text,uuid)', 'EXECUTE')
  and not has_function_privilege('boss_payment_worker', 'public.boss_account_deletion_request(text,uuid)', 'EXECUTE'));

set local role authenticated;
select pg_temp.actor('customer');
select pg_temp.check('a verified platform account can access one empty intake before profile provisioning',
  public.boss_account_deletion_request('read')->'request' = 'null'::jsonb);
select pg_temp.check('submitting creates a pending request',
  public.boss_account_deletion_request('request')->'request'->>'status' = 'requested');
select set_config('deletion_test.id', public.boss_account_deletion_request('read')->'request'->>'id', true);
select pg_temp.check('repeat submission returns the same pending request',
  public.boss_account_deletion_request('request')->'request'->>'id' = current_setting('deletion_test.id'));
select pg_temp.check('read returns lifecycle fields only',
  (public.boss_account_deletion_request('read')->'request') - array['id','status','requested_at'] = '{}'::jsonb);
select pg_temp.denied('deletion execution is unavailable', $test$select public.boss_account_deletion_request('execute')$test$, 'PT422');
select pg_temp.denied('requesters cannot read raw storage', $test$select * from boss_private.account_deletion_requests$test$, '42501');

select pg_temp.actor('merchant');
select pg_temp.check('a separate merchant session cannot read the customer request',
  public.boss_account_deletion_request('read')->'request' = 'null'::jsonb);
select pg_temp.denied('a separate merchant session cannot withdraw the customer request',
  $test$select public.boss_account_deletion_request('withdraw', current_setting('deletion_test.id')::uuid)$test$, 'PT403');

select pg_temp.actor('customer');
select pg_temp.check('the owner can withdraw their request',
  public.boss_account_deletion_request('withdraw', current_setting('deletion_test.id')::uuid)->'request'->>'status' = 'withdrawn');
select pg_temp.check('the owner can submit a fresh request after withdrawal',
  public.boss_account_deletion_request('request')->'request'->>'id' <> current_setting('deletion_test.id'));
select pg_temp.check('a stale withdrawal leaves the fresh request pending',
  public.boss_account_deletion_request('withdraw', current_setting('deletion_test.id')::uuid)->'request'->>'status' = 'requested');
select pg_temp.actor('revoked');
select pg_temp.denied('an invalid session cannot submit', $test$select public.boss_account_deletion_request('request')$test$, 'PT401');

reset role;
select pg_temp.check('requests leave the shared Auth account and session available',
  exists (select 1 from auth.users where id = pg_temp.id('auth-customer') and deleted_at is null)
  and exists (select 1 from auth.sessions where id = pg_temp.id('session-customer')));
select count(*) as passed_assertions, 'Wave 2 shared account deletion intake' as suite from pg_temp.deletion_checks;
rollback;
