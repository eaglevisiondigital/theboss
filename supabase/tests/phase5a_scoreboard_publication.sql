-- Exercise the existing scoreboard command and signed audience on synthetic fixtures.
begin;
\ir phase5a/fixture.sql

insert into public.organization_memberships (organization_id, person_id, starts_at)
values (pg_temp.f('org'), pg_temp.f('household-only'), now() - interval '1 day');

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.create_game('scoreboard', 'external');
select pg_temp.game_op('game.roster.snapshot', 'scoreboard');
select pg_temp.game_op('game.operator.assign', 'scoreboard', jsonb_build_object(
  'person_id', pg_temp.f('admin'), 'role_assignment_id', pg_temp.f('role-admin'),
  'function_key', 'game_administrator', 'team_id', pg_temp.f('falcons'), 'ends_at', now() + interval '1 hour'));
select pg_temp.game_op('game.start', 'scoreboard');
select pg_temp.game_op('game.score.set', 'scoreboard', '{"primary_score":12,"opponent_score":8}');
select pg_temp.denied('the scoreboard flag is required even for a publisher', format(
  'select public.boss_games_mutate(%L,%L)', pg_temp.f('scoreboard-flag-disabled'), pg_temp.game_command('game.publish', 'scoreboard')));

reset role;
update public.organization_modules om set configuration = om.configuration || '{"public_game_center":true}'
from public.modules m where m.id = om.module_id and m.key = 'sports' and om.organization_id = pg_temp.f('org');

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.denied('Calendar publication is independently required', format(
  'select public.boss_games_mutate(%L,%L)', pg_temp.f('scoreboard-calendar-unpublished'), pg_temp.game_command('game.publish', 'scoreboard')));

reset role;
update public.events set visibility = 'authenticated', publication_state = 'published'
where id = pg_temp.f('event-external');
update phase5a_games set version = g.version from public.games g where g.id = phase5a_games.id;

set local role authenticated;
select pg_temp.actor('household-only');
select pg_temp.denied('authorized Calendar audience cannot read the unpublished scoreboard', format(
  'select public.boss_games_read(%L)', pg_temp.query('scoreboard')));
select pg_temp.actor('scorer');
select pg_temp.denied('a scorekeeper cannot publish the scoreboard', format(
  'select public.boss_games_mutate(%L,%L)', pg_temp.f('scoreboard-scorekeeper'), pg_temp.game_command('game.publish', 'scoreboard')));
select pg_temp.actor('admin');
select pg_temp.check('independent publisher sees the publish capability after Calendar approval', 'publication', coalesce((
  select (g->'capabilities'->>'publish')::boolean
  from jsonb_array_elements(public.boss_games_read(pg_temp.query('scoreboard'))->'games') g
), false));
select pg_temp.game_op('game.publish', 'scoreboard', '{}', 'scoreboard-publish');
select pg_temp.check('a retry returns the same publication receipt', 'publication', (public.boss_games_mutate(
  pg_temp.f('scoreboard-publish'), pg_temp.game_command('game.publish', 'scoreboard', '{}',
  (select version-1 from phase5a_games where label = 'scoreboard')))->>'replayed')::boolean);

select pg_temp.actor('household-only');
select pg_temp.check('the signed organization audience sees the score without roster or publish authority', 'audience', coalesce((
  select g->>'publication_state' = 'published' and g->'primary'->>'score' = '12' and g->'opponent'->>'score' = '8'
    and g->'roster' = '[]'::jsonb and g->'operators' = '[]'::jsonb
    and g->'capabilities'->>'publish' = 'false' and g->'capabilities'->>'operate' = 'false'
  from jsonb_array_elements(public.boss_games_read(pg_temp.query('scoreboard'))->'games') g
), false));
select pg_temp.actor('other-admin');
select pg_temp.denied('publication cannot expose a signed scoreboard to another organization', format(
  'select public.boss_games_read(%L)', pg_temp.query('scoreboard')));

reset role;
select pg_temp.check('the successful publication creates one immutable operation', 'publication', (
  select count(*) = 1 from public.game_operations
  where operation = 'game.publish' and game_id = (select id from phase5a_games where label = 'scoreboard')
));
select pg_temp.check('the signed scoreboard read stays closed to anonymous callers', 'audience',
  not has_function_privilege('anon', 'public.boss_games_read(jsonb)', 'execute'));
select count(*) as passed_assertions from phase5a_assertions;
rollback;
