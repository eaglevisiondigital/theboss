-- Included in the guarded, rollback-only Engage fixture transaction.
-- One authorized batch creates the hierarchy, memberships and game roles.
-- Downstream checks use the returned resource IDs, never guessed keys.
select pg_temp.as_actor('admin');
set local role authenticated;
do $$
declare
  org uuid := pg_temp.pilot_id('org');
  tenant jsonb := jsonb_build_object('organization_id',org);
  league jsonb := '{"$ref":"league"}';
  school jsonb := '{"$ref":"school"}';
  team jsonb := '{"$ref":"team"}';
  roles jsonb;
  commands jsonb;
  result jsonb;
  ids jsonb;
begin
  select jsonb_object_agg(r #>> '{fields,key}', r->'id') into roles
  from jsonb_array_elements(public.boss_admin_read('access',org) #> '{records,roles}') r
  where r #>> '{fields,key}' in ('head_coach','scorekeeper');

  commands := jsonb_build_array(
    jsonb_build_object('operation','unit.create','ref','league','input',tenant || jsonb_build_object(
      'unit_type','league', 'name','Synthetic School League', 'slug','synthetic-school-league')),
    jsonb_build_object('operation','unit.create','ref','school','input',tenant || jsonb_build_object(
      'parent_unit_id',league, 'unit_type','school', 'name','Calvary Christian School (synthetic)', 'slug','calvary-pilot')),
    jsonb_build_object('operation','unit.create','ref','other_school','input',tenant || jsonb_build_object(
      'parent_unit_id',league, 'unit_type','school', 'name','Synthetic sibling school', 'slug','sibling-school')),
    jsonb_build_object('operation','season.create','ref','season','input',tenant || jsonb_build_object(
      'parent_unit_id',school, 'name','Synthetic basketball season', 'status','active',
      'starts_on',current_date - 30, 'ends_on',current_date + 60)),
    jsonb_build_object('operation','team.create','ref','team','input',tenant || jsonb_build_object(
      'parent_unit_id',school, 'season_id',jsonb_build_object('$ref','season'),
      'name','Calvary basketball (synthetic)', 'slug','calvary-basketball', 'status','active','visibility','member')),
    jsonb_build_object('operation','team_membership.add','input',jsonb_build_object(
      'team_id',team, 'person_id',pg_temp.pilot_id('athlete'), 'membership_type','athlete',
      'participant_id',pg_temp.pilot_id('participant'), 'jersey_number','12')),
    jsonb_build_object('operation','team_membership.add','input',jsonb_build_object(
      'team_id',team, 'person_id',pg_temp.pilot_id('coach'), 'membership_type','head_coach')),
    jsonb_build_object('operation','team_membership.add','input',jsonb_build_object(
      'team_id',team, 'person_id',pg_temp.pilot_id('scorer'), 'membership_type','staff')),
    jsonb_build_object('operation','role_assignment.add','ref','coach_role','input',tenant || jsonb_build_object(
      'scope_type','team', 'scope_id',team, 'person_id',pg_temp.pilot_id('coach'), 'role_id',roles->'head_coach')),
    jsonb_build_object('operation','role_assignment.add','ref','scorer_role','input',tenant || jsonb_build_object(
      'scope_type','team', 'scope_id',team, 'person_id',pg_temp.pilot_id('scorer'), 'role_id',roles->'scorekeeper'))
  );

  result := public.boss_admin_mutate(commands,pg_temp.pilot_id('build-sports'));
  select jsonb_object_agg(r->>'ref',r->'resource_id') into ids
  from jsonb_array_elements(result->'results') r where r ? 'ref';
  perform set_config('boss.pilot_sports',ids::text,true);
  perform pg_temp.prove(jsonb_array_length(result->'results') = jsonb_array_length(commands)
    and ids ?& array['league','school','other_school','season','team','coach_role','scorer_role'],
    'Admin creates the sports hierarchy, roster and team roles in one signed batch');
  perform pg_temp.prove(public.boss_admin_mutate(commands,pg_temp.pilot_id('build-sports')) = result,
    'Retrying the sports batch returns the same team, season and roster');
end $$;
reset role;

create function pg_temp.game_id() returns uuid language sql stable as $$
  select current_setting('boss.pilot_game_id')::uuid
$$;
grant execute on function pg_temp.game_id() to authenticated;

select pg_temp.as_actor('admin');
set local role authenticated;
do $$
declare
  org uuid := pg_temp.pilot_id('org');
  team uuid := pg_temp.pilot_id('team');
  records jsonb;
  tipoff timestamptz := date_trunc('minute', now()) + interval '10 minutes';
  event jsonb;
  candidate jsonb;
  result jsonb;
begin
  begin
    perform public.boss_admin_mutate(jsonb_build_array(jsonb_build_object(
      'operation','team.create', 'input',jsonb_build_object(
        'organization_id',org, 'parent_unit_id',pg_temp.pilot_id('other_school'),
        'season_id',pg_temp.pilot_id('season'), 'name','Wrong school', 'slug','wrong-school'))),
      pg_temp.pilot_id('mismatched-season'));
    raise exception 'A sibling school used the Calvary season';
  exception when sqlstate 'PT422' then
    perform pg_temp.prove(true, 'A school cannot use a sibling school season');
  end;

  records := public.boss_admin_read('teams', org)->'records';
  perform pg_temp.prove(records->'team_memberships' @> jsonb_build_array(jsonb_build_object(
    'fields',jsonb_build_object('team_id',team, 'membership_type','athlete',
      'participant_id',pg_temp.pilot_id('participant'), 'jersey_number','12'))),
    'Admin adds the athlete to the Calvary roster through the signed API');
  perform pg_temp.prove(
    records->'units' @> jsonb_build_array(
      jsonb_build_object('id', pg_temp.pilot_id('league'), 'fields', jsonb_build_object('unit_type','league')),
      jsonb_build_object('id', pg_temp.pilot_id('school'), 'fields',
        jsonb_build_object('unit_type','school','parent_unit_id',pg_temp.pilot_id('league'))))
    and records->'seasons' @> jsonb_build_array(jsonb_build_object('id', pg_temp.pilot_id('season'),
      'fields', jsonb_build_object('parent_unit_id',pg_temp.pilot_id('school'))))
    and records->'teams' @> jsonb_build_array(jsonb_build_object('id', team, 'fields',
      jsonb_build_object('parent_unit_id',pg_temp.pilot_id('school'),'season_id',pg_temp.pilot_id('season')))),
    'Admin sees the Calvary league, school, season and team together');

  event := public.boss_calendar_mutate(jsonb_build_object('operation','event.create','input', jsonb_build_object(
    'organization_id',org, 'title','Calvary basketball game (synthetic)', 'event_type_key','game',
    'start_at',to_char(tipoff at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'end_at',to_char((tipoff + interval '2 hours') at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'timezone','UTC', 'status','scheduled', 'visibility','member', 'publication_state','unpublished',
    'targets',jsonb_build_array(jsonb_build_object('target_type','team','target_id',team)),
    'game',jsonb_build_object('external_opponent_name','Synthetic visitors','home_away','home','game_status','scheduled')
  )), pg_temp.pilot_id('game-event'));

  select c into strict candidate from jsonb_array_elements(
    public.boss_games_read(jsonb_build_object('organization_id',org))->'create_candidates') c
  where c->>'event_id' = event->>'resource_id';
  perform pg_temp.prove(candidate->'teams' @> jsonb_build_array(jsonb_build_object('id',team)),
    'Game Center offers the scheduled Calvary calendar occurrence');

  result := public.boss_games_mutate(pg_temp.pilot_id('create-game'), jsonb_build_object(
    'operation','game.create','input',jsonb_build_object(
      'event_id',candidate->'event_id', 'expected_event_version',candidate->'event_version',
      'occurrence_key',candidate->'occurrence_key', 'primary_team_id',team,
      'sport_key','basketball', 'competition_type','standard')));
  perform set_config('boss.pilot_game_id', result->>'game_id', true);
  result := public.boss_games_mutate(pg_temp.pilot_id('snapshot'), jsonb_build_object(
    'operation','game.roster.snapshot','input',jsonb_build_object(
      'game_id',pg_temp.game_id(), 'expected_version',result->'version')));
  perform public.boss_games_mutate(pg_temp.pilot_id('assign-scorer'), jsonb_build_object(
    'operation','game.operator.assign','input',jsonb_build_object(
      'game_id',pg_temp.game_id(), 'expected_version',result->'version', 'team_id',team,
      'person_id',pg_temp.pilot_id('scorer'), 'role_assignment_id',pg_temp.pilot_id('scorer_role'),
      'function_key','scorekeeper', 'ends_at',tipoff + interval '3 hours')));
end $$;
reset role;

select pg_temp.as_actor('scorer');
set local role authenticated;
do $$
declare
  game jsonb := public.boss_games_read(jsonb_build_object('game_id',pg_temp.game_id())) #> '{games,0}';
  result jsonb;
  score jsonb;
begin
  perform pg_temp.prove(game #>> '{capabilities,start}' = 'true',
    'Assigned scorekeeper can start the game after the roster snapshot');
  result := public.boss_games_mutate(pg_temp.pilot_id('start-game'), jsonb_build_object(
    'operation','game.start','input',jsonb_build_object('game_id',pg_temp.game_id(),'expected_version',game->'version')));
  score := jsonb_build_object('operation','game.score.set','input',jsonb_build_object(
    'game_id',pg_temp.game_id(), 'expected_version',result->'version', 'primary_score',6, 'opponent_score',4));
  result := public.boss_games_mutate(pg_temp.pilot_id('live-score'),score);
  perform pg_temp.prove(public.boss_games_mutate(pg_temp.pilot_id('live-score'),score)->>'replayed' = 'true',
    'A retried live score is idempotent');
  begin
    perform public.boss_games_mutate(pg_temp.pilot_id('stale-score'),
      jsonb_set(score, '{input,primary_score}', '9'));
    raise exception 'Stale score replaced a newer update';
  exception when sqlstate 'PT409' then
    perform pg_temp.prove(true, 'A stale score update conflicts');
  end;
  game := public.boss_games_read(jsonb_build_object('game_id',pg_temp.game_id())) #> '{games,0}';
  perform pg_temp.prove(game->'version' = result->'version'
    and game @> '{"status":"live","primary":{"score":6},"opponent":{"score":4}}'
    and (select count(*) = 1 from jsonb_array_elements(game->'history') h where h->>'operation'='game.score.set'),
    'Scorekeeper sees one recorded score and the current version');
end $$;
reset role;

select pg_temp.as_actor('coach');
set local role authenticated;
do $$
declare
  feed jsonb := public.boss_games_read(jsonb_build_object(
    'organization_id',pg_temp.pilot_id('org'), 'unit_id',pg_temp.pilot_id('league'),
    'team_id',pg_temp.pilot_id('team'), 'season_id',pg_temp.pilot_id('season'), 'status','live'));
  game jsonb := public.boss_games_read(jsonb_build_object('game_id',pg_temp.game_id())) #> '{games,0}';
begin
  perform pg_temp.prove(feed #>> '{games,0,id}' = pg_temp.game_id()::text
    and feed #> '{games,0,primary,score}' = '6' and feed #> '{games,0,opponent,score}' = '4',
    'Coach sees the same live score through league, team and season filters');
  perform pg_temp.prove(feed->'teams' @> jsonb_build_array(jsonb_build_object(
    'id',pg_temp.pilot_id('team'), 'unit_id',pg_temp.pilot_id('school'), 'season_id',pg_temp.pilot_id('season')))
    and public.boss_games_read(jsonb_build_object('organization_id',pg_temp.pilot_id('org'),
      'unit_id',pg_temp.pilot_id('school'))) #>> '{games,0,id}' = pg_temp.game_id()::text
    and public.boss_games_read(jsonb_build_object('organization_id',pg_temp.pilot_id('org'),
      'unit_id',pg_temp.pilot_id('other_school')))->'games' = '[]'::jsonb,
    'School filter finds the exact team and season and excludes unrelated games');
  perform pg_temp.prove(feed->'units' @> jsonb_build_array(
    jsonb_build_object('id',pg_temp.pilot_id('league'),'unit_type','league'),
    jsonb_build_object('id',pg_temp.pilot_id('school'),'unit_type','school','league_id',pg_temp.pilot_id('league')))
    and not (feed->'units' @> jsonb_build_array(jsonb_build_object('id',pg_temp.pilot_id('other_school')))),
    'Coach sees the parent league and own school without sibling schools');
  perform pg_temp.prove(jsonb_array_length(game->'roster') = 1 and game->'roster' @> jsonb_build_array(
    jsonb_build_object('participant_id',pg_temp.pilot_id('participant'),'team_id',pg_temp.pilot_id('team'),
      'person_id',pg_temp.pilot_id('athlete'),'jersey_number','12','active',true)),
    'Coach sees the exact Calvary athlete on the live game roster');
  begin
    perform public.boss_games_mutate(pg_temp.pilot_id('unassigned-score'),jsonb_build_object(
      'operation','game.score.set','input',jsonb_build_object('game_id',pg_temp.game_id(),
      'expected_version',game->'version','primary_score',8,'opponent_score',4)));
    raise exception 'Unassigned coach changed the score';
  exception when sqlstate 'PT403' then
    perform pg_temp.prove(true, 'Coach without an operator assignment cannot change the score');
  end;
end $$;
reset role;

select pg_temp.as_actor('outsider');
set local role authenticated;
do $$
begin
  perform public.boss_games_read(jsonb_build_object('game_id',pg_temp.game_id()));
  raise exception 'Outsider could see the game';
exception when sqlstate 'PT403' then
  perform pg_temp.prove(true, 'Outsider cannot read the game or roster');
end $$;
reset role;
