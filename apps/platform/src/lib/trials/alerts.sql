-- TEST geocodes and offers are reference data. Only a delivery links to a
-- person, using the same platform identity that holds the membership status.
create table if not exists boss_private.trial_locations (
  zip text not null check (zip ~ '^[0-9]{5}$'),
  address_key text not null,
  address text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  primary key (zip, address_key),
  check ((address is null and address_key = '') or
    (address is not null and length(btrim(address)) between 1 and 240 and address_key <> ''))
);

create table if not exists boss_private.trial_deals (
  id text primary key check (length(btrim(id)) between 1 and 100),
  title text not null check (length(btrim(title)) between 1 and 120),
  code text not null check (length(btrim(code)) between 1 and 48),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  created_at timestamptz not null
);

create table if not exists boss_private.trial_test_inbox (
  person uuid not null references public.people(id),
  deal_id text not null references boss_private.trial_deals(id),
  channel text not null check (channel in ('email','text')),
  sent_at timestamptz not null,
  message text not null,
  miles double precision not null check (miles between 0 and 30),
  primary key (person, deal_id, channel)
);
create index if not exists trial_inbox_deal on boss_private.trial_test_inbox (deal_id);

alter table boss_private.trial_locations enable row level security;
alter table boss_private.trial_deals enable row level security;
alter table boss_private.trial_test_inbox enable row level security;
revoke all on boss_private.trial_locations, boss_private.trial_deals, boss_private.trial_test_inbox
  from public, anon, authenticated, service_role;
