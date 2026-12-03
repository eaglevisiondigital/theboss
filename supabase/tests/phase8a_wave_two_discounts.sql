\set ON_ERROR_STOP on
begin;
set local statement_timeout = '8s';
\ir phase8a/fixture.sql

insert into public.guardian_relationships(id, guardian_person_id, dependent_person_id,
  authority_status, verified_at, starts_at, can_receive_communications)
values (pg_temp.f('guardian-child2'), pg_temp.f('parent'), pg_temp.f('child2'),
  'active', now() - interval '3 days', now() - interval '3 days', true);
insert into boss_private.discounts_location_coordinates(location_id, latitude, longitude)
values (pg_temp.mid('loc-a'),40,-80), (pg_temp.mid('loc-other'),40,-80),
  (pg_temp.mid('loc-ca'),40,-80);

create function pg_temp.member_offers(p_market uuid default null, p_team uuid default null)
returns jsonb language sql as $$
  select public.boss_discounts_member_offers(jsonb_strip_nulls(jsonb_build_object(
    'mode','consumer','market_id',p_market)), p_team)
$$;
grant execute on function pg_temp.member_offers(uuid,uuid) to authenticated;

select pg_temp.check('anonymous role denied signed coverage and reminders', 'ACL',
  not has_function_privilege('anon','public.boss_discounts_member_offers(jsonb,uuid)','EXECUTE')
  and not has_function_privilege('anon','public.boss_discounts_reminder_preference(boolean)','EXECUTE'));
select pg_temp.check('scheduler contract is inaccessible to browsers and payment roles', 'ACL',
  not has_function_privilege('authenticated','boss_private.discounts_expiry_due(timestamptz,integer)','EXECUTE')
  and not has_function_privilege('boss_payment_worker','boss_private.discounts_expiry_due(timestamptz,integer)','EXECUTE'));

set local role authenticated;
select pg_temp.actor('parent');
with data as (select pg_temp.member_offers(pg_temp.mid('market','market_id')) p)
select pg_temp.check('local access shows its market and current eligible offers only', 'COVERAGE',
  jsonb_array_length(p->'offers') = 1 and jsonb_array_length(p->'markets') = 1
  and p->'markets'->0->>'id' = pg_temp.mid('market','market_id')::text
  and p::text !~ 'household_id|guardian|participant_id|email'
) from data;
with data as (select pg_temp.member_offers(pg_temp.mid('market-other','market_id')) p)
select pg_temp.check('typing an out-of-coverage market yields no listings or terms', 'COVERAGE',
  p->'items' = '[]'::jsonb and p->'offers' = '[]'::jsonb
  and p->>'availability' = 'outside_membership_coverage') from data;
with data as (select public.boss_discounts_member_discover('nearby', null, null, 40,-80) p)
select pg_temp.check('nearest brand ranking filters coverage before taking nearest location', 'COVERAGE',
  jsonb_array_length(p) = 1 and p->0->>'location_id' = pg_temp.mid('loc-a')::text
  and p::text !~ 'latitude|longitude|person_id') from data;
with data as (select pg_temp.member_offers(pg_temp.mid('market','market_id'), pg_temp.f('falcons')) p)
select pg_temp.check('selected linked team shows exactly its source-backed offers', 'TEAM',
  jsonb_array_length(p->'offers') = 1 and not p ? 'history') from data;
with data as (select pg_temp.member_offers(pg_temp.mid('market','market_id'), pg_temp.f('wildcats')) p)
select pg_temp.check('authorized sibling team does not borrow coverage from another team', 'TEAM',
  p->'markets' = '[]'::jsonb and p->'offers' = '[]'::jsonb) from data;
select pg_temp.denied('arbitrary team context denied instead of widening',
  $$select pg_temp.member_offers(pg_temp.mid('market','market_id'), pg_temp.f('other-team'))$$, 'PT403');
select pg_temp.check('reminder preference is explicitly off by default','REMINDERS',
  public.boss_discounts_reminder_preference() is false);
select pg_temp.check('owner can opt into the reminder schedule','REMINDERS',
  public.boss_discounts_reminder_preference(true) is true);
select pg_temp.actor('staff');
select pg_temp.check('merchant actor sees no unrelated membership or private contacts', 'PRIVACY',
  pg_temp.member_offers(pg_temp.mid('market','market_id'))->'items' = '[]'::jsonb
  and pg_temp.member_offers(pg_temp.mid('market','market_id'))->'offers' = '[]'::jsonb
  and public.boss_discounts_reminder_preference() is false);
select pg_temp.actor('household-only');
select pg_temp.check('household relation does not share a personal membership or preference', 'PRIVACY',
  pg_temp.member_offers(pg_temp.mid('market','market_id'))->'markets' = '[]'::jsonb
  and public.boss_discounts_reminder_preference() is false);

reset role;
with source as (select ends_at from public.discount_member_sources
  where membership_id = pg_temp.did('member-trial','membership_id')),
  schedule as (
    select n, r.days_before, r.recipient
    from source s cross join generate_series(0,31) n
    left join lateral boss_private.discounts_expiry_due(s.ends_at - make_interval(days => n), 10) r on true
  )
select pg_temp.check('schedule yields a month-prior slot and each day in final week only', 'REMINDERS',
  array_agg(days_before order by n) filter (where recipient = pg_temp.f('parent'))
    = array[1,2,3,4,5,6,7,30]
  and count(*) filter (where recipient is not null) = 8) from schedule;

set local role authenticated;
select pg_temp.actor('parent');
select public.boss_wave2_invitations('opt_out');
reset role;
with source as (select ends_at from public.discount_member_sources
  where membership_id = pg_temp.did('member-trial','membership_id'))
select pg_temp.check('account-wide communication opt-out suppresses expiry push candidates','REMINDERS',
  not exists (select 1 from source s
    cross join lateral boss_private.discounts_expiry_due(s.ends_at - interval '1 day', 10)));
set local role authenticated;
select pg_temp.actor('parent');
select public.boss_wave2_invitations('resume');
select pg_temp.check('owner can disable the reminder preference', 'REMINDERS',
  public.boss_discounts_reminder_preference(false) is false);
reset role;
with source as (select ends_at from public.discount_member_sources
  where membership_id = pg_temp.did('member-trial','membership_id'))
select pg_temp.check('disabled preference leaves no due work','REMINDERS',
  not exists (select 1 from source s
    cross join lateral boss_private.discounts_expiry_due(s.ends_at - interval '1 day', 10)));
set constraints all immediate;
select count(*) as passed_assertions from pg_temp.phase5a_assertions;
rollback;
