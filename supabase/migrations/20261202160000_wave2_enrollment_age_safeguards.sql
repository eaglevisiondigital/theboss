-- Decision #70. Missing or invalid age never supplies eligibility evidence.
-- Age state is evidence only. Existing feature and relationship checks still
-- decide access, and this migration does not enable any age-based feature.
create function boss_private.enrollment_age_years(p_birth_date date)
returns integer language sql stable security invoker set search_path = '' as $$
  select case when p_birth_date is not null and pg_catalog.isfinite(p_birth_date)
    and p_birth_date <= current_date
    then extract(year from pg_catalog.age(current_date, p_birth_date))::integer end
$$;

create function boss_private.enrollment_age_state(p_birth_date date)
returns text language sql stable security invoker set search_path = '' as $$
  select case
    when age_years is null then 'unknown'
    when age_years < 18 then 'minor'
    else 'adult'
  end
  from boss_private.enrollment_age_years(p_birth_date) as age_years
$$;

revoke all on function boss_private.enrollment_age_years(date),
  boss_private.enrollment_age_state(date) from public, anon, authenticated, service_role;

-- Keep established registration and form mechanics. The exact replacements
-- ensure that changes to the pinned definitions cannot silently skip a guard.
do $migration$
declare
  target record;
  definition text;
begin
  for target in select * from (values
    ('boss_private.registration_command(jsonb,uuid,uuid,boolean,uuid)',
     'extract(year from age(current_date,person.date_of_birth))::integer',
     'boss_private.enrollment_age_years(person.date_of_birth)'),
    ('boss_private.registration_command(jsonb,uuid,uuid,boolean,uuid)',
     'extract(year from age(current_date,(r.participant_snapshot->>''date_of_birth'')::date))::integer',
     'boss_private.enrollment_age_years((r.participant_snapshot->>''date_of_birth'')::date)'),
    ('boss_private.registration_form_condition(jsonb,jsonb,uuid,jsonb)',
     'if dob is null then',
     'if boss_private.enrollment_age_state(dob) = ''unknown'' then'),
    ('boss_private.registration_form_condition(jsonb,jsonb,uuid,jsonb)',
     'extract(year from age(current_date,dob))::integer',
     'boss_private.enrollment_age_years(dob)'),
    ('boss_private.registration_guardian(uuid,text)',
     'p.id=boss_private.current_person_id() or exists(',
     '(p.id=boss_private.current_person_id() and (p_flag not in (''can_register'',''can_sign_waivers'') or boss_private.enrollment_age_state(p.date_of_birth) = ''adult'')) or exists('),
    ('boss_private.comm_participant_allowed(uuid,uuid)',
     'date_of_birth is not null and date_of_birth<=current_date-interval ''18 years''',
     'boss_private.enrollment_age_state(date_of_birth) = ''adult'''),
    ('boss_private.comm_participant_allowed(uuid,uuid)',
     'p.date_of_birth is not null
 and p.date_of_birth<=current_date-make_interval(years=>boss_private.comm_policy_number(p_org,''minimum_participant_age''))',
     'boss_private.enrollment_age_years(p.date_of_birth) >= boss_private.comm_policy_number(p_org,''minimum_participant_age'')')
  ) as changes(signature, source, replacement) loop
    definition := pg_get_functiondef(target.signature::regprocedure);
    if strpos(definition, target.source) = 0 then
      raise exception 'Enrollment safeguard checkpoint mismatch for %', target.signature;
    end if;
    execute replace(definition, target.source, target.replacement);
  end loop;
end;
$migration$;

-- The existing communications minor boundary already protects unknown age.
-- Use the same evidence test, including invalid dates, across these modules.
create or replace function boss_private.comm_is_minor(p_person uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select boss_private.enrollment_age_state(date_of_birth) <> 'adult'
    from public.people where id = p_person
  ), true)
$$;
