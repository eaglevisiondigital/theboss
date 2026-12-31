-- Private to the synthetic back office. Loaded in its local PostgreSQL engine,
-- never in the deployable migrations or a merchant / wallet schema.
create table boss_private.office_version (
  singleton boolean primary key default true check (singleton),
  revision integer not null check (revision >= 0),
  books jsonb not null
);
create table boss_private.office_teams (
  id text primary key,
  position integer unique not null,
  profile jsonb not null,
  settings jsonb,
  check (id = profile->>'id')
);
create table boss_private.office_campaigns (
  id text primary key,
  position integer unique not null,
  profile jsonb not null,
  check (id = profile->>'id'),
  check (profile->>'status' in ('active','paused','ended')),
  check ((profile->>'start')::date <= (profile->>'end')::date),
  check (profile->>'payout' is null or profile->>'agreement' is not null)
);
create table boss_private.office_campaign_teams (
  campaign text references boss_private.office_campaigns,
  team text references boss_private.office_teams,
  primary key(campaign,team)
);
create table boss_private.office_participants (
  id text primary key, campaign text not null, team text not null,
  position integer not null, profile jsonb not null,
  unique (campaign,position), unique (campaign,team,id),
  foreign key (campaign,team) references boss_private.office_campaign_teams,
  check (id = profile->>'id' and team = profile->>'teamId')
);
create table boss_private.office_receipts (
  id text not null, campaign text not null, team text not null, participant text not null,
  position integer not null, receipt jsonb not null,
  primary key (campaign,id), unique (campaign,position),
  foreign key (campaign,team,participant) references boss_private.office_participants(campaign,team,id),
  check (id = receipt->>'id' and team = receipt->>'teamId' and participant = receipt->>'participantId'),
  check ((receipt->>'refundCents')::bigint between 0 and (receipt->>'grossCents')::bigint)
);
create table boss_private.office_challenges (
  id text primary key, campaign text not null references boss_private.office_campaigns,
  position integer not null, profile jsonb not null, unique (campaign,position),
  check (id = profile->>'id')
);
-- Link identities follow from their source rows. No second URL or totals
-- cache can become stale when a group is copied, paused or edited.
create view boss_private.office_pages with (security_invoker=true) as
  select 'team' as kind, id, '/team/' || id as path from boss_private.office_teams
  union all select 'campaign', id, '/share/' || id from boss_private.office_campaigns
  union all select 'participant', id, '/share/' || campaign || '/' || id from boss_private.office_participants;
alter table boss_private.office_version enable row level security;
alter table boss_private.office_teams enable row level security;
alter table boss_private.office_campaigns enable row level security;
alter table boss_private.office_campaign_teams enable row level security;
alter table boss_private.office_participants enable row level security;
alter table boss_private.office_receipts enable row level security;
alter table boss_private.office_challenges enable row level security;
revoke all on boss_private.office_version, boss_private.office_teams, boss_private.office_campaigns,
  boss_private.office_campaign_teams, boss_private.office_participants, boss_private.office_receipts,
  boss_private.office_challenges, boss_private.office_pages from public, anon, authenticated, service_role;
