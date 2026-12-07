begin;

create temp table guardian_email_checks (name text primary key) on commit drop;
grant insert on guardian_email_checks to authenticated;

create function pg_temp.fixture(label text) returns uuid
language sql immutable set search_path = pg_catalog as $$
  select md5('wave2-guardian-email:' || label)::uuid
$$;

create function pg_temp.check_result(label text, result boolean) returns void
language plpgsql set search_path = pg_catalog, pg_temp as $$
begin
  if result is distinct from true then raise exception 'Guardian email check failed: %', label; end if;
  insert into guardian_email_checks values (label);
end;
$$;

create function pg_temp.act_as(label text, method text) returns void
language sql set search_path = pg_catalog, pg_temp as $$
  select set_config('request.jwt.claims', jsonb_build_object(
    'sub', pg_temp.fixture(label), 'role', 'authenticated',
    'session_id', pg_temp.fixture(label || '-session'),
    'amr', jsonb_build_array(jsonb_build_object('method', method)),
    'user_metadata', jsonb_build_object('amr', jsonb_build_array(jsonb_build_object('method', 'magiclink')))
  )::text, true)
$$;

create function pg_temp.expect_denied(label text, statement text, expected_state text) returns void
language plpgsql set search_path = pg_catalog, pg_temp as $$
begin
  begin
    execute statement;
    raise exception 'Unexpected success: %', label;
  exception when others then
    if sqlstate <> expected_state then raise; end if;
  end;
  perform pg_temp.check_result(label, true);
end;
$$;

grant execute on function pg_temp.fixture(text), pg_temp.check_result(text,boolean),
  pg_temp.act_as(text,text), pg_temp.expect_denied(text,text,text) to authenticated;

insert into auth.users(id, email, email_confirmed_at)
select pg_temp.fixture(label), label || '@guardian.example.invalid',
  case when label = 'unconfirmed' then null else now() - interval '1 day' end
from unnest(array['guardian','fresh-signup','merchant','unconfirmed']) label;
insert into auth.sessions(id, user_id)
select pg_temp.fixture(label || '-session'), pg_temp.fixture(label)
from unnest(array['guardian','fresh-signup','merchant','unconfirmed']) label;

insert into public.people(id, display_name) values (pg_temp.fixture('merchant-person'), 'Synthetic merchant');
insert into public.user_accounts(auth_user_id, person_id, account_status)
values (pg_temp.fixture('merchant'), pg_temp.fixture('merchant-person'), 'active');
insert into public.role_assignments(person_id, role_id, scope_type, starts_at)
select pg_temp.fixture('merchant-person'), id, 'platform', now() - interval '1 day'
from public.roles where key = 'merchant_network_staff';

select pg_temp.check_result('anonymous RPC execution denied',
  not has_function_privilege('anon', 'public.boss_guardian_email(text,jsonb,uuid)', 'execute'));
select pg_temp.check_result('no raw authenticated access to verification or consent',
  not has_table_privilege('authenticated', 'boss_private.guardian_email_verifications', 'SELECT,INSERT')
  and not has_table_privilege('authenticated', 'boss_private.guardian_consent_events', 'SELECT,INSERT'));
select pg_temp.check_result('both evidence tables enforce row-level security', (
  select count(*) = 2 and bool_and(c.relrowsecurity)
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'boss_private' and c.relname in ('guardian_email_verifications','guardian_consent_events')
));

set local role authenticated;

select pg_temp.act_as('unconfirmed', 'email/signup');
select pg_temp.expect_denied('unconfirmed email cannot enroll',
  $$select public.boss_guardian_email('verify')$$, 'PT401');

select pg_temp.act_as('guardian', 'otp');
select pg_temp.expect_denied('generic OTP is insufficient email provenance',
  $$select public.boss_guardian_email('verify')$$, 'PT403');

select pg_temp.act_as('guardian', 'password');
select pg_temp.expect_denied('password and editable metadata cannot fake email proof',
  $$select public.boss_guardian_email('verify')$$, 'PT403');

select pg_temp.act_as('guardian', 'magiclink');
select pg_temp.expect_denied('consent requires a recorded verification for this session',
  $$select public.boss_guardian_email('save','{"enrollment":true,"fundraising":false,"marketing":false,"sms":false}',pg_temp.fixture('consent'))$$, 'PT403');
select pg_temp.check_result('email-link confirmation starts with opt-ins off',
  public.boss_guardian_email('verify') =
  '{"verified":true,"choices":{"enrollment":false,"fundraising":false,"marketing":false,"sms":false}}');
select pg_temp.check_result('verification can be replayed for the same session',
  (public.boss_guardian_email('verify')->>'verified')::boolean);
select pg_temp.expect_denied('consent categories cannot be omitted',
  $$select public.boss_guardian_email('save','{"enrollment":true}',pg_temp.fixture('consent'))$$, 'PT422');
select pg_temp.expect_denied('consent cannot declare authority or an imported contact',
  $$select public.boss_guardian_email('save','{"enrollment":true,"fundraising":false,"marketing":false,"sms":false,"guardian":true}',pg_temp.fixture('consent'))$$, 'PT422');
select pg_temp.check_result('enrollment and fundraising selections remain independent',
  public.boss_guardian_email('save','{"enrollment":true,"fundraising":true,"marketing":false,"sms":false}',pg_temp.fixture('consent'))->'choices'
    = '{"enrollment":true,"fundraising":true,"marketing":false,"sms":false}');
select pg_temp.check_result('identical consent replay succeeds',
  (public.boss_guardian_email('save','{"enrollment":true,"fundraising":true,"marketing":false,"sms":false}',pg_temp.fixture('consent'))->>'verified')::boolean);
select pg_temp.expect_denied('changed choices cannot reuse a request ID',
  $$select public.boss_guardian_email('save','{"enrollment":true,"fundraising":false,"marketing":false,"sms":false}',pg_temp.fixture('consent'))$$, 'PT409');
select pg_temp.check_result('consent withdrawal preserves separate enrollment choice',
  public.boss_guardian_email('save','{"enrollment":true,"fundraising":false,"marketing":false,"sms":false}',pg_temp.fixture('withdraw'))->'choices'
    = '{"enrollment":true,"fundraising":false,"marketing":false,"sms":false}');

select pg_temp.act_as('merchant', 'password');
select pg_temp.expect_denied('merchant without own verification cannot read the consent projection',
  $$select public.boss_guardian_email('read')$$, 'PT403');
select pg_temp.expect_denied('merchant cannot read the raw guardian evidence',
  $$select * from boss_private.guardian_consent_events$$, '42501');
select pg_temp.act_as('merchant', 'magiclink');
select pg_temp.check_result('other verified account sees only its own default choices',
  public.boss_guardian_email('verify')->'choices' =
  '{"enrollment":false,"fundraising":false,"marketing":false,"sms":false}');

select pg_temp.act_as('fresh-signup', 'email/signup');
select pg_temp.check_result('confirmed Auth signup creates verification evidence',
  (public.boss_guardian_email('verify')->>'verified')::boolean);
reset role;

select pg_temp.check_result('verification audit distinguishes email signup and magic-link recovery',
  exists (select 1 from boss_private.guardian_email_verifications
    where auth_user_id = pg_temp.fixture('guardian') and verification_method = 'email_magic_link')
  and exists (select 1 from boss_private.guardian_email_verifications
    where auth_user_id = pg_temp.fixture('fresh-signup') and verification_method = 'email_signup'));
select pg_temp.check_result('idempotent audit preserves four records per explicit consent event',
  (select count(*) = 8 and bool_and(notice_version = 'guardian-email-v1')
    and count(*) filter (where category = 'fundraising' and consented) = 1
    and count(*) filter (where category = 'fundraising' and not consented) = 1
   from boss_private.guardian_consent_events
   where auth_user_id = pg_temp.fixture('guardian')));
select pg_temp.check_result('verified email does not create a canonical account or family authority',
  not exists (select 1 from public.user_accounts where auth_user_id in
    (pg_temp.fixture('guardian'), pg_temp.fixture('fresh-signup'))));

select count(*) as passed_assertions from guardian_email_checks;
rollback;
