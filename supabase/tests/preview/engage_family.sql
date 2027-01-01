select pg_temp.as_actor('guardian');
set local role authenticated;
do $$
declare
  household uuid := pg_temp.pilot_id('household');
  org uuid := pg_temp.pilot_id('org');
  practice uuid := current_setting('boss.pilot_practice')::uuid;
  selected jsonb := public.boss_family_schedule_read(now(), now() + interval '7 days', household);
  game jsonb := public.boss_games_read(jsonb_build_object('view','family',
    'child_person_id',pg_temp.pilot_id('athlete'), 'game_id',pg_temp.game_id())) #> '{games,0}';
  inbox jsonb := public.boss_communications_read(jsonb_build_object('view','messages','organization_id',org));
begin
  perform pg_temp.prove(selected->>'household_id' = household::text and selected->'wallet_ids' = '[]'
    and selected->'occurrences' @> jsonb_build_array(jsonb_build_object('event_id',practice,
      'title','Calvary open practice'),jsonb_build_object('event_id',game->'event_id')),
    'Household calendar includes the team practice and game without a wallet');
  perform pg_temp.prove(game->>'id' = pg_temp.game_id()::text
    and game @> '{"primary":{"score":6},"opponent":{"score":4},"capabilities":{"operate":false}}'
    and jsonb_array_length(game->'roster') = 1 and game #>> '{roster,0,person_id}' = pg_temp.pilot_id('athlete')::text,
    'Parent sees the shared score and own athlete with no scorekeeper controls');
  perform pg_temp.prove(inbox->'threads' @> jsonb_build_array(
    jsonb_build_object('id',current_setting('boss.pilot_team_chat')),
    jsonb_build_object('id',current_setting('boss.pilot_group_chat'))),
    'Parent inbox includes the same team and group threads');
end $$;
reset role;
select pg_temp.as_actor('outsider');
set local role authenticated;
do $$
begin
  perform public.boss_family_schedule_read(now(),now()+interval '7 days',pg_temp.pilot_id('household'));
  raise exception 'An unrelated viewer saw the family schedule';
exception when sqlstate 'PT403' then
  perform pg_temp.prove(true, 'Household membership is required even with a known household ID');
end $$;
reset role;
select pg_temp.prove(not exists (select from public.boss_bucks_wallets where household_id = pg_temp.pilot_id('household')),
  'No Engage flow opened a Boss Bucks account');
