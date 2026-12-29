-- Local psql only. Capture synthetic RPC results inside the pilot transaction,
-- never session claims. Write the combined document to the runner's temp file.
select pg_temp.as_actor('scorer');
set local role authenticated;
select public.boss_games_read(jsonb_build_object('game_id',pg_temp.game_id())) as scorer_feed
\gset
reset role;

select pg_temp.as_actor('guardian');
set local role authenticated;
with room as materialized (
  select public.boss_engage_team_read(pg_temp.pilot_id('team')) as data
), practice as (
  select data, e->>'occurrence_key' as occurrence, (e->>'start_at')::timestamptz as starts,
    (e->>'end_at')::timestamptz as ends,
    jsonb_build_object('organization_id',pg_temp.pilot_id('org'),'team_id',pg_temp.pilot_id('team')) as scope
  from room cross join lateral jsonb_array_elements(data->'events') e
  where e->>'event_id' = current_setting('boss.pilot_practice')
), queries as (
  select *, date_trunc('week', starts, 'UTC') as week_start,
    scope || jsonb_build_object('from', starts - interval '1 day', 'to', ends + interval '1 day',
      'event_id',current_setting('boss.pilot_practice')) as target
  from practice
)
select jsonb_build_object(
  'scorer', :'scorer_feed'::jsonb,
  'guardian', public.boss_games_read(jsonb_build_object('game_id',pg_temp.game_id(),
    'view','family','child_person_id',pg_temp.pilot_id('athlete'))),
  'room', data,
  'parent_inbox', public.boss_communications_read('{"view":"messages"}'::jsonb),
  'inbox', public.boss_communications_read(scope || jsonb_build_object('view','messages',
    'thread_id',current_setting('boss.pilot_group_chat'))),
  'calendar', public.boss_calendar_read(scope || jsonb_build_object('view','team',
    'from',date_trunc('day', starts, 'UTC'),'to',date_trunc('day', starts, 'UTC') + interval '14 days')),
  'attendance', public.boss_attendance_read(target || jsonb_build_object('view','family','occurrence_key',occurrence)),
  'volunteers', public.boss_volunteers_read(target || '{"view":"family"}'::jsonb),
  'family', public.boss_family_schedule_read(week_start,week_start + interval '7 days',pg_temp.pilot_id('household'))
) from queries
\g (format=unaligned tuples_only=on) :render_path
\unset scorer_feed
reset role;
