-- The pilot runner passes observations from a decoded synthetic MP4.
select pg_temp.as_actor('coach');
set local role authenticated;
do $$
begin
  perform public.boss_stats_video(pg_temp.game_id(), '{"action":"read"}');
  raise exception 'Stats unexpectedly available';
exception when sqlstate 'PT403' then
  perform pg_temp.prove(true, 'The team can score before the Stats pilot is enabled');
end $$;
reset role;

insert into boss_private.stats_pilots(organization_id,enabled) values (pg_temp.pilot_id('org'),true);
select pg_temp.prove(not has_table_privilege('authenticated','boss_private.stats_clips','select')
  and not has_table_privilege('authenticated','boss_private.stats_reviews','insert')
  and not has_function_privilege('anon','public.boss_stats_video(uuid,jsonb)','execute'),
  'Private clips and decisions require the signed Stats RPC');

select pg_temp.as_actor('coach');
set local role authenticated;
do $$
declare
  game uuid := pg_temp.game_id();
  film jsonb := current_setting('boss.pilot_stats_command')::jsonb;
  state jsonb := public.boss_stats_video(game,'{"action":"read"}');
  draft jsonb;
  correction jsonb;
  after_review jsonb;
begin
  perform pg_temp.prove(state @> '{"primary_score":6,"opponent_score":4,"clip_id":null}'
    and state #>> '{roster,0,jersey}' = '12', 'Stats sees the same game, score and roster as Engage');
  begin
    perform public.boss_stats_video(game,jsonb_set(film,'{shots,0,jersey}','"88"'));
    raise exception 'Unknown jersey accepted';
  exception when sqlstate 'PT422' then
    perform pg_temp.prove(true, 'Unmatched jerseys cannot create a draft');
  end;
  draft := public.boss_stats_video(game, film);
  perform pg_temp.prove(draft #> '{lines,0}' @> '{"points":6,"field_goals":2,"threes":1,"free_throws":1}'
    and draft #>> '{lines,0,roster_id}' = state #>> '{roster,0,id}'
    and jsonb_array_length(draft->'shots') = 3 and draft #>> '{shots,1,revision}' = '0',
    'Three timestamped observations yield a six point draft for jersey 12');
  perform pg_temp.prove(public.boss_stats_video(game,film) = draft, 'A replay returns the same clip and draft');
  begin
    perform public.boss_stats_video(game,jsonb_set(film,'{shots,0,points}','1'));
    raise exception 'Same digest accepted conflicting shot data';
  exception when sqlstate 'PT409' then
    perform pg_temp.prove(true, 'A conflicting replay cannot replace observed plays');
  end;
  correction := jsonb_build_object('action','review','clip_id',draft->'clip_id','revision',0,
    'at_ms',2000,'roster_id',state #> '{roster,0,id}','points',2);
  begin
    perform public.boss_stats_video(game,correction || jsonb_build_object('roster_id',pg_temp.pilot_id('outsider')));
    raise exception 'Invalid roster change accepted';
  exception when sqlstate 'PT422' then
    perform pg_temp.prove(true, 'A coach can assign shots only to this game roster');
  end;
  after_review := public.boss_stats_video(game,correction);
  perform pg_temp.prove(after_review #> '{lines,0}' @> '{"points":5,"field_goals":2,"threes":0,"free_throws":1}'
    and after_review #> '{shots,1}' @> '{"observed_points":3,"points":2,"revision":1}'
    and public.boss_stats_video(game,'{"action":"read"}') = after_review
    and public.boss_stats_video(game,film) = after_review,
    'Coach review survives reload and upload retry while preserving the original reading');
  begin
    perform public.boss_stats_video(game,correction);
    raise exception 'Stale review accepted';
  exception when sqlstate 'PT409' then
    perform pg_temp.prove(true, 'A stale review cannot overwrite the correction');
  end;
  perform pg_temp.prove(public.boss_games_read(jsonb_build_object('game_id',game)) #> '{games,0}'
    @> jsonb_build_object('version',state->'version','primary',jsonb_build_object('score',6),
      'opponent',jsonb_build_object('score',4)),
    'Correcting a private draft leaves the Engage game and score intact');
end $$;
reset role;

select pg_temp.as_actor('guardian');
set local role authenticated;
do $$
begin
  perform public.boss_stats_video(pg_temp.game_id(),'{"action":"read"}');
  raise exception 'Family member could see a private draft';
exception when sqlstate 'PT403' then
  perform pg_temp.prove(true, 'The family view cannot read private Stats drafts');
end $$;
reset role;
select pg_temp.as_actor('scorer');
set local role authenticated;
do $$
begin
  perform public.boss_stats_video(pg_temp.game_id(),'{"action":"upload"}');
  raise exception 'Scorekeeper gained coach authority';
exception when sqlstate 'PT403' then
  perform pg_temp.prove(true, 'Scorekeeping does not grant coach access');
end $$;
reset role;
