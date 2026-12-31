-- Optional TEST acknowledgement on an existing pending submission. No
-- approved form is bundled. Operators can retire the form with a null body.
create table boss_private.discount_intake_forms (
  revision integer generated always as identity primary key,
  body text check (length(btrim(body)) between 1 and 12000)
);
create table boss_private.discount_intake_events (
  id uuid primary key default gen_random_uuid(),
  position bigint generated always as identity unique,
  intake uuid not null references boss_private.merchant_discount_intake(id),
  actor uuid not null references public.people(id),
  revision integer not null references boss_private.discount_intake_forms(revision),
  wording text not null,
  decision text not null check (decision in ('accept','withdraw')),
  recorded_at timestamptz not null default clock_timestamp()
);
create index discount_intake_latest on boss_private.discount_intake_events(actor,intake,position desc);
create index discount_intake_by_receipt on boss_private.discount_intake_events(intake);
create index discount_intake_by_revision on boss_private.discount_intake_events(revision);
alter table boss_private.discount_intake_forms enable row level security;
alter table boss_private.discount_intake_events enable row level security;
revoke all on boss_private.discount_intake_forms, boss_private.discount_intake_events
  from public, anon, authenticated, service_role, boss_payment_worker, boss_discounts_push_worker;

create function boss_private.boss_discount_consent(command jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  person uuid;
  target_intake uuid;
  current_form boss_private.discount_intake_forms%rowtype;
  previous boss_private.discount_intake_events%rowtype;
  operation text := command->>'action';
  event_id uuid;
begin
  perform boss_private.require_live_auth();
  person := boss_private.current_person_id();
  if person is null or boss_private.rails_actor_current(person) is not true then
    raise exception 'Sign in required' using errcode = 'PT403';
  end if;
  if command = '{"action":"read"}'::jsonb then
    -- Keep withdrawals accessible when an intake leaves the ten newest rows.
    return (with latest as (
      select distinct on (intake) intake, id, revision, decision, recorded_at
      from boss_private.discount_intake_events where actor = person order by intake, position desc
    ), visible as (
      select id from boss_private.merchant_discount_intake where person_id = person
      order by created_at desc,id desc limit 10
    )
    select jsonb_build_object(
      'form', (select jsonb_build_object('revision',revision,'body',body)
               from boss_private.discount_intake_forms order by revision desc limit 1),
      'events', coalesce((select jsonb_agg(to_jsonb(l) order by recorded_at desc, id)
        from latest l where decision = 'accept' or intake in (select id from visible)), '[]'::jsonb)));
  end if;
  if operation is null or operation not in ('accept','withdraw') or
     jsonb_typeof(command->'revision') is distinct from 'number' or
     not (command ?& array['intake','previous']) or
     command - array['action','revision','intake','previous'] <> '{}'::jsonb then
    raise exception 'Invalid decision' using errcode = 'PT422';
  end if;
  target_intake := (command->>'intake')::uuid;
  perform 1 from boss_private.merchant_discount_intake
    where id = target_intake and person_id = person and status = 'pending' for update;
  if not found then raise exception 'Submission unavailable' using errcode = 'PT403'; end if;
  select * into previous from boss_private.discount_intake_events
    where intake = target_intake and actor = person order by position desc limit 1;
  if previous.id is distinct from (command->>'previous')::uuid then
    raise exception 'Reload the submission' using errcode = 'PT409';
  end if;
  if operation = 'accept' then
    lock table boss_private.discount_intake_forms in share mode;
    select * into current_form from boss_private.discount_intake_forms order by revision desc limit 1;
    if current_form.body is null or previous.decision = 'accept' then
      raise exception 'No form available' using errcode = 'PT409';
    end if;
  else
    if previous.decision is distinct from 'accept' then
      raise exception 'No acceptance' using errcode = 'PT409';
    end if;
    current_form.revision := previous.revision;
    current_form.body := previous.wording;
  end if;
  if command->'revision' is distinct from to_jsonb(current_form.revision) then
    raise exception 'Form changed' using errcode = 'PT409';
  end if;
  insert into boss_private.discount_intake_events(intake,actor,revision,wording,decision)
    values (target_intake,person,current_form.revision,current_form.body,operation) returning id into event_id;
  return jsonb_build_object('event',event_id);
exception when data_exception then
  raise exception 'Invalid decision' using errcode = 'PT422';
end
$$;
create function public.boss_discount_consent(command jsonb) returns jsonb
language sql security invoker set search_path = '' as $$
  select boss_private.boss_discount_consent(command)
$$;
revoke all on function public.boss_discount_consent(jsonb), boss_private.boss_discount_consent(jsonb)
  from public, anon, authenticated, service_role, boss_payment_worker, boss_discounts_push_worker;
grant execute on function public.boss_discount_consent(jsonb), boss_private.boss_discount_consent(jsonb) to authenticated;

-- A displayed revision must always identify the same text.
create function boss_private.discount_consent_immutable() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Append a new revision or decision' using errcode = 'PT409';
end
$$;
revoke all on function boss_private.discount_consent_immutable() from public, anon, authenticated, service_role;
create trigger fixed_consent_wording before update or delete on boss_private.discount_intake_forms
  for each row execute function boss_private.discount_consent_immutable();
create trigger fixed_consent_history before update or delete on boss_private.discount_intake_events
  for each row execute function boss_private.discount_consent_immutable();
