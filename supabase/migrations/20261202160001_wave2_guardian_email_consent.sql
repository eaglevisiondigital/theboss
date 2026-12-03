-- Decision #69. Verified email and consent evidence are private and separate
-- from canonical person, household, guardianship and communication authority.
create table boss_private.guardian_email_verifications (
  session_id uuid primary key,
  auth_user_id uuid not null,
  verification_method text not null check (verification_method in ('email_magic_link', 'email_signup')),
  email_confirmed_at timestamptz not null,
  verified_at timestamptz not null default clock_timestamp(),
  unique (session_id, auth_user_id)
);
alter table boss_private.guardian_email_verifications enable row level security;
revoke all on boss_private.guardian_email_verifications from public, anon, authenticated, service_role;

create table boss_private.guardian_consent_events (
  id bigint generated always as identity primary key,
  auth_user_id uuid not null,
  session_id uuid not null,
  request_id uuid not null,
  category text not null check (category in ('enrollment', 'fundraising', 'marketing', 'sms')),
  consented boolean not null,
  notice_version text not null check (notice_version = 'guardian-email-v1'),
  recorded_at timestamptz not null default clock_timestamp(),
  unique (auth_user_id, request_id, category),
  foreign key (session_id, auth_user_id)
    references boss_private.guardian_email_verifications(session_id, auth_user_id)
);
create index guardian_consent_events_latest_idx
  on boss_private.guardian_consent_events(auth_user_id, category, id desc);
create index guardian_consent_events_verification_idx
  on boss_private.guardian_consent_events(session_id, auth_user_id);
alter table boss_private.guardian_consent_events enable row level security;
revoke all on boss_private.guardian_consent_events from public, anon, authenticated, service_role;

create function boss_private.guardian_email(p_action text, p_choices jsonb, p_request_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_live_auth();
  session_id_value uuid := (auth.jwt()->>'session_id')::uuid;
  email_confirmed_at_value timestamptz;
  verification_method_value text;
  choices jsonb;
  prior_choices jsonb;
  categories constant text[] := array['enrollment', 'fundraising', 'marketing', 'sms'];
begin
  if p_action is null or p_action not in ('verify', 'read', 'save') or
    (p_action <> 'save' and (p_choices is not null or p_request_id is not null)) then
    raise exception 'Invalid guardian email request' using errcode = 'PT422';
  end if;

  select u.email_confirmed_at into email_confirmed_at_value
  from auth.users u where u.id = actor and u.email is not null and btrim(u.email) <> '';
  if email_confirmed_at_value is null or email_confirmed_at_value > now() then
    raise exception 'Verified email required' using errcode = 'PT403';
  end if;

  if p_action = 'verify' then
    -- AMR comes from the verified session JWT, never from user-editable metadata.
    select case factor->>'method' when 'magiclink' then 'email_magic_link'
      when 'email/signup' then 'email_signup' end
    into verification_method_value
    from jsonb_array_elements(case when jsonb_typeof(auth.jwt()->'amr') = 'array'
      then auth.jwt()->'amr' else '[]'::jsonb end) as factor
    where factor->>'method' in ('magiclink', 'email/signup')
    limit 1;
    if verification_method_value is null then
      raise exception 'Verified email session required' using errcode = 'PT403';
    end if;
    insert into boss_private.guardian_email_verifications
      (session_id, auth_user_id, verification_method, email_confirmed_at)
    values (session_id_value, actor, verification_method_value, email_confirmed_at_value)
    on conflict (session_id) do nothing;
  end if;

  if not exists (
    select 1 from boss_private.guardian_email_verifications v
    where v.session_id = session_id_value and v.auth_user_id = actor
      and v.email_confirmed_at = email_confirmed_at_value
  ) then
    raise exception 'Verified email session required' using errcode = 'PT403';
  end if;

  if p_action = 'save' then
    if p_request_id is null or jsonb_typeof(p_choices) is distinct from 'object'
      or not (p_choices ?& categories)
      or exists (select 1 from jsonb_each(p_choices) as choice
        where not (choice.key = any(categories)) or jsonb_typeof(choice.value) <> 'boolean')
    then
      raise exception 'Invalid consent choices' using errcode = 'PT422';
    end if;

    perform pg_advisory_xact_lock(hashtextextended('guardian-consent:' || actor::text, 0));
    select jsonb_object_agg(e.category, e.consented) into prior_choices
    from boss_private.guardian_consent_events e
    where e.auth_user_id = actor and e.request_id = p_request_id;
    if prior_choices is not null and prior_choices is distinct from p_choices then
      raise exception 'Consent request conflicts with recorded choices' using errcode = 'PT409';
    end if;
    if prior_choices is null then
      insert into boss_private.guardian_consent_events
        (auth_user_id, session_id, request_id, category, consented, notice_version)
      select actor, session_id_value, p_request_id, choice.key, choice.value::boolean, 'guardian-email-v1'
      from jsonb_each(p_choices) as choice;
    end if;
  end if;

  choices := jsonb_build_object('enrollment', false, 'fundraising', false, 'marketing', false, 'sms', false);
  select choices || coalesce(jsonb_object_agg(latest.category, latest.consented), '{}'::jsonb)
  into choices
  from (
    select distinct on (e.category) e.category, e.consented
    from boss_private.guardian_consent_events e where e.auth_user_id = actor
    order by e.category, e.id desc
  ) latest;
  return jsonb_build_object('verified', true, 'choices', choices);
end;
$$;

create function public.boss_guardian_email(p_action text, p_choices jsonb default null, p_request_id uuid default null)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.guardian_email(p_action, p_choices, p_request_id)
$$;

revoke all on function boss_private.guardian_email(text,jsonb,uuid),
  public.boss_guardian_email(text,jsonb,uuid) from public, anon, authenticated, service_role;
grant execute on function boss_private.guardian_email(text,jsonb,uuid),
  public.boss_guardian_email(text,jsonb,uuid) to authenticated;
