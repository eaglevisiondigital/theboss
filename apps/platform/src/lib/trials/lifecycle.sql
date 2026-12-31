-- Draft TEST only. Run against the existing BOSS identity schema in an
-- isolated preview or a rollback-only TEST transaction. No account creation.
create table boss_private.trial_cities (
  city text primary key check (length(btrim(city)) between 1 and 100)
);
create table boss_private.trial_campaigns (
  id text primary key check (id ~ '^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$'),
  city text not null references boss_private.trial_cities(city),
  days integer not null check (days in (30, 60, 90))
);

-- people_read permits some readers to see a related person's profile. Preserve
-- that policy and the original column permissions without also granting new
-- home, consent or membership fields to those readers or to API writers.
do $$
declare
  original_columns text;
  entry record;
begin
  select string_agg(quote_ident(attname), ', ' order by attnum) into original_columns
  from pg_catalog.pg_attribute
  where attrelid = 'public.people'::regclass and attnum > 0 and not attisdropped;

  for entry in
    select grantee, privilege_type from information_schema.table_privileges
    where table_schema = 'public' and table_name = 'people'
      and grantee in ('anon', 'authenticated', 'service_role')
      and privilege_type in ('SELECT', 'INSERT', 'UPDATE', 'REFERENCES')
  loop
    execute format('revoke %s on table public.people from %I', entry.privilege_type, entry.grantee);
    execute format('grant %s (%s) on table public.people to %I',
      entry.privilege_type, original_columns, entry.grantee);
  end loop;
end;
$$;

alter table public.people
  add column trial_status text not null default 'none'
    check (trial_status in ('none', 'trial', 'premium', 'cancelled', 'expired')),
  add column trial_campaign_id text references boss_private.trial_campaigns(id),
  add column trial_city text references boss_private.trial_cities(city),
  add column trial_days integer check (trial_days in (30, 60, 90)),
  add column trial_start timestamptz,
  add column trial_end timestamptz generated always as
    (((trial_start at time zone 'UTC') + trial_days * interval '1 day') at time zone 'UTC') stored,
  add column trial_benefit_end timestamptz generated always as
    (((trial_start at time zone 'UTC') + interval '1 year') at time zone 'UTC') stored,
  add column trial_zip text check (trial_zip ~ '^[0-9]{5}$'),
  add column trial_address text check (length(btrim(trial_address)) between 1 and 240),
  add column trial_email_alerts boolean not null default false,
  add column trial_text_alerts boolean not null default false,
  add column trial_choice_id text,
  add column trial_choice_name text,
  add column trial_cancelled_at timestamptz,
  add column trial_premium_at timestamptz,
  add column trial_premium_reference text,
  add constraint trial_person_choice unique (id, trial_choice_id),
  add constraint trial_account_snapshot check (
    case when trial_status = 'none' then
      num_nonnulls(trial_campaign_id, trial_city, trial_days, trial_start, trial_zip,
        trial_address, trial_choice_id, trial_choice_name, trial_cancelled_at, trial_premium_at) = 0
      and not trial_email_alerts and not trial_text_alerts
    else
      trial_campaign_id is not null and trial_city is not null and trial_days is not null
      and trial_start is not null and trial_zip is not null
      and trial_choice_id is not null and trial_choice_name is not null
    end
  ),
  add constraint trial_cancellation check (
    (trial_status <> 'cancelled' or
      (trial_cancelled_at is not null and not trial_email_alerts and not trial_text_alerts))
    and (trial_cancelled_at is null or
      (trial_status <> 'trial' and trial_cancelled_at >= trial_start and trial_cancelled_at < trial_end))
  ),
  add constraint trial_activation check (
    (trial_premium_at is null) = (trial_premium_reference is null)
    and (trial_status <> 'premium' or trial_premium_at is not null)
    and (trial_premium_at is null or (trial_status in ('premium', 'expired')
      and trial_premium_at >= trial_start and trial_premium_at < trial_benefit_end))
  );

-- Apply trial uniqueness only to enrolled accounts. Do not change contact
-- sharing rules for pre-existing families outside this program.
create unique index trial_email_once on public.people (lower(btrim(primary_email)))
  where trial_status <> 'none';
create unique index trial_mobile_once on public.people (right(regexp_replace(primary_phone, '[^0-9]', '', 'g'), 10))
  where trial_status <> 'none';

create table boss_private.trial_consent (
  id bigint generated always as identity primary key,
  person uuid not null references public.people(id),
  recorded_at timestamptz not null,
  reason text not null check (reason in ('signup','preferences','cancel')),
  email_alerts boolean not null,
  text_alerts boolean not null
);

create table boss_private.trial_donations (
  reference text primary key check (length(btrim(reference)) between 1 and 100),
  person uuid not null,
  choice_id text not null,
  cents bigint not null check (cents > 0),
  recorded_at timestamptz not null,
  mode text not null default 'TEST' check (mode = 'TEST'),
  qualifying_at timestamptz generated always as (case when cents >= 2500 then recorded_at end) stored,
  foreign key (person, choice_id) references public.people(id, trial_choice_id),
  unique (person, reference, qualifying_at)
);
-- An activation must reference a single qualifying gift to this person's choice.
alter table public.people add constraint trial_premium_evidence
  foreign key (id, trial_premium_reference, trial_premium_at)
  references boss_private.trial_donations(person, reference, qualifying_at);

create function boss_private.apply_trial_donation() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.people p
    where p.id = new.person and status = 'active' and trial_choice_id = new.choice_id
      and exists (select 1 from public.user_accounts a where a.person_id = p.id and a.account_status = 'active' and a.auth_user_id is not null)
      and trial_start <= new.recorded_at and trial_benefit_end > new.recorded_at
    for no key update;
  if not found then
    raise exception 'TEST donation outside account scope or benefit year' using errcode = '23514';
  end if;
  if new.qualifying_at is not null then
    update public.people set trial_status = 'premium', trial_premium_at = new.qualifying_at,
      trial_premium_reference = new.reference
    where id = new.person and trial_premium_at is null;
  end if;
  return new;
end;
$$;
create trigger trial_donation_activation after insert on boss_private.trial_donations
  for each row execute function boss_private.apply_trial_donation();

alter table boss_private.trial_cities enable row level security;
alter table boss_private.trial_campaigns enable row level security;
alter table boss_private.trial_consent enable row level security;
alter table boss_private.trial_donations enable row level security;
revoke all on boss_private.trial_cities, boss_private.trial_campaigns,
  boss_private.trial_consent, boss_private.trial_donations from public, anon, authenticated, service_role;
revoke all on function boss_private.apply_trial_donation() from public, anon, authenticated, service_role;
