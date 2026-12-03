begin;

create temp table enrollment_age_checks (label text primary key) on commit drop;
grant insert on enrollment_age_checks to authenticated;
create function pg_temp.id(label text) returns uuid
language sql immutable set search_path = pg_catalog as $$
  select md5('wave2-enrollment-age:' || label)::uuid
$$;
create function pg_temp.check_result(label text, result boolean) returns void
language plpgsql set search_path = pg_catalog, pg_temp as $$
begin
  if result is distinct from true then raise exception 'Enrollment age check failed: %', label; end if;
  insert into enrollment_age_checks values (label);
end;
$$;
create function pg_temp.act_as(label text) returns void
language sql set search_path = pg_catalog, pg_temp as $$
  select set_config('request.jwt.claims', jsonb_build_object(
    'sub', pg_temp.id(label || '-auth'), 'role', 'authenticated',
    'session_id', pg_temp.id(label || '-session')
  )::text, true)
$$;
create function pg_temp.start(offering text, person text) returns jsonb
language sql set search_path = pg_catalog, pg_temp as $$
  select public.boss_registration_mutate(
    gen_random_uuid(),
    jsonb_build_object('operation','registration.start','input',jsonb_build_object(
      'offering_id',pg_temp.id(offering),'participant_id',pg_temp.id(person || '-participant')
    ))
  )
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

grant execute on function pg_temp.id(text), pg_temp.check_result(text,boolean), pg_temp.act_as(text),
  pg_temp.start(text,text), pg_temp.expect_denied(text,text,text) to authenticated;

insert into public.people(id, display_name, date_of_birth)
select pg_temp.id(label), 'Synthetic ' || label, dob
from (values
  ('guardian', date '1980-01-01'),
  ('minor', (current_date - interval '12 years')::date),
  ('unknown', null::date),
  ('future', current_date + 1),
  ('adult', (current_date - interval '18 years')::date),
  ('merchant', date '1985-01-01')
) as p(label, dob);
insert into auth.users(id, email, email_confirmed_at)
select pg_temp.id(label || '-auth'), label || '@age.example.invalid', now() - interval '1 day'
from unnest(array['guardian','minor','unknown','adult','merchant']) label;
insert into auth.sessions(id, user_id)
select pg_temp.id(label || '-session'), pg_temp.id(label || '-auth')
from unnest(array['guardian','minor','unknown','adult','merchant']) label;
insert into public.user_accounts(auth_user_id, person_id, account_status)
select pg_temp.id(label || '-auth'), pg_temp.id(label), 'active'
from unnest(array['guardian','minor','unknown','adult','merchant']) label;
insert into public.role_assignments(person_id, role_id, scope_type, starts_at)
select pg_temp.id('merchant'), id, 'platform', now() - interval '1 day'
from public.roles where key = 'merchant_network_staff';
insert into public.participants(id, person_id, participant_type)
select pg_temp.id(label || '-participant'), pg_temp.id(label), 'athlete'
from unnest(array['minor','unknown','future','adult']) label;
insert into public.guardian_relationships
  (guardian_person_id, dependent_person_id, authority_status, verified_at, can_register, starts_at)
select pg_temp.id('guardian'), pg_temp.id(label), 'active', now() - interval '1 day', true, now() - interval '1 day'
from unnest(array['minor','unknown','future']) label;

insert into public.organizations(id, name, slug, status)
values (pg_temp.id('org'), 'Synthetic Enrollment', 'synthetic-wave2-enrollment', 'active');
insert into public.organization_modules(organization_id, module_id, status, configuration, starts_at)
select pg_temp.id('org'), id, 'active', '{"registration":true}', now() - interval '1 day'
from public.modules where key = 'registration';
insert into public.registration_offerings
  (id, organization_id, title, scope_type, scope_id, status, participant_type, age_min, age_max,
   created_by_person_id, updated_by_person_id)
values
  (pg_temp.id('open'), pg_temp.id('org'), 'Open enrollment', 'organization', pg_temp.id('org'), 'published',
   'athlete', null, null, pg_temp.id('guardian'), pg_temp.id('guardian')),
  (pg_temp.id('age-bounded'), pg_temp.id('org'), 'Age-bounded enrollment', 'organization', pg_temp.id('org'), 'published',
   'athlete', 0, 17, pg_temp.id('guardian'), pg_temp.id('guardian'));

select pg_temp.check_result('missing, future and infinite dates remain unknown',
  boss_private.enrollment_age_state(null) = 'unknown'
  and boss_private.enrollment_age_state(current_date + 1) = 'unknown'
  and boss_private.enrollment_age_state('infinity') = 'unknown'
  and boss_private.enrollment_age_state('-infinity') = 'unknown');
select pg_temp.check_result('age boundary uses a calendar year and keeps a pre-birthday minor',
  boss_private.enrollment_age_state((current_date - interval '18 years')::date) = 'adult'
  and boss_private.enrollment_age_state((current_date - interval '18 years')::date + 1) = 'minor');
select pg_temp.check_result('communications also protects missing and future dates',
  boss_private.comm_is_minor(pg_temp.id('unknown')) and boss_private.comm_is_minor(pg_temp.id('future'))
  and boss_private.comm_is_minor(pg_temp.id('minor')) and not boss_private.comm_is_minor(pg_temp.id('adult')));
select pg_temp.expect_denied('application age conditions require valid age evidence',
  $$select boss_private.registration_form_condition('[{"source":"participant_age","op":"lt","value":18}]', '{}', pg_temp.id('future-participant'), '{}')$$,
  'PT422');
select pg_temp.check_result('private age helpers expose no direct authenticated or merchant query',
  not has_function_privilege('authenticated', 'boss_private.enrollment_age_state(date)', 'execute')
  and not has_function_privilege('authenticated', 'boss_private.enrollment_age_years(date)', 'execute'));

set local role authenticated;

select pg_temp.act_as('minor');
select pg_temp.expect_denied('a signed minor cannot self-enroll by knowing a participant ID',
  $$select pg_temp.start('open','minor')$$, 'PT403');

select pg_temp.act_as('unknown');
select pg_temp.expect_denied('a signed participant of unknown age cannot self-enroll',
  $$select pg_temp.start('open','unknown')$$, 'PT403');

select pg_temp.act_as('merchant');
select pg_temp.expect_denied('a merchant cannot enroll a youth participant',
  $$select pg_temp.start('open','minor')$$, 'PT403');

select pg_temp.act_as('guardian');
select pg_temp.expect_denied('a verified guardian cannot satisfy an age-bounded offering with unknown age',
  $$select pg_temp.start('age-bounded','unknown')$$, 'PT422');
select pg_temp.expect_denied('a future date cannot masquerade as valid age zero',
  $$select pg_temp.start('age-bounded','future')$$, 'PT422');
select pg_temp.check_result('verified guardian can enroll an eligible minor',
  pg_temp.start('age-bounded','minor')->>'resource_type' = 'registration');
select pg_temp.check_result('verified guardian can enroll a participant without age in an unbounded offering',
  pg_temp.start('open','unknown')->>'resource_type' = 'registration');

select pg_temp.act_as('adult');
select pg_temp.check_result('verified adult can use the existing self-enrollment path',
  pg_temp.start('open','adult')->>'resource_type' = 'registration');

reset role;
select count(*) as passed_assertions from enrollment_age_checks;
rollback;
