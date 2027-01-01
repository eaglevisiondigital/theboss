-- Private fixture records for the disposable PostgreSQL review only.
-- Public campaign, board, cart, reservations, success and claims use platform tables.
create table boss_private.mission_review (
  campaign_id uuid primary key references public.fundraising_campaigns(id),
  board_id uuid unique not null references public.money_boards(id),
  intake jsonb not null check (intake->>'type' = 'missions-trip'),
  agreement text unique not null check (length(btrim(agreement)) between 1 and 80),
  platform_bps integer not null check (platform_bps between 0 and 10000),
  processing_bps integer not null check (processing_bps between 0 and 10000),
  check (platform_bps + processing_bps <= 10000),
  accepted_by uuid references public.people(id),
  accepted_at timestamptz,
  check ((accepted_by is null) = (accepted_at is null))
);

create table boss_private.mission_fixture_events (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references boss_private.mission_review,
  intent_id uuid not null references public.fundraising_intents(id),
  outcome text not null check(outcome in ('authorized','declined','captured')),
  recorded_by uuid not null references public.people(id),
  recorded_at timestamptz not null default clock_timestamp(),
  unique(intent_id, outcome)
);

create table boss_private.mission_runs (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references boss_private.mission_review,
  calculation jsonb not null,
  calculated_by uuid not null references public.people(id),
  calculated_at timestamptz not null default clock_timestamp(),
  approved_by uuid references public.people(id),
  approved_at timestamptz,
  result jsonb,
  ran_at timestamptz,
  check (approved_by is distinct from calculated_by),
  check ((approved_at is null) = (approved_by is null)),
  check ((ran_at is null) = (result is null)),
  check (result is null or (approved_at is not null and result->>'mode' = 'TEST' and result->>'varianceCents' = '0'))
);
create unique index mission_one_open_run on boss_private.mission_runs(campaign_id) where ran_at is null;
create table boss_private.mission_run_sources (
  evidence_id uuid primary key references public.fundraising_success_evidence,
  run_id uuid not null references boss_private.mission_runs
);
alter table boss_private.mission_review enable row level security;
alter table boss_private.mission_fixture_events enable row level security;
alter table boss_private.mission_runs enable row level security;
alter table boss_private.mission_run_sources enable row level security;
revoke all on boss_private.mission_review, boss_private.mission_fixture_events,
  boss_private.mission_runs, boss_private.mission_run_sources from public, anon, authenticated, service_role;
