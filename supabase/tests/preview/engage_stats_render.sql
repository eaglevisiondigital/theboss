-- Local psql only, after engage_sports.sql and before engage_stats.sql.
-- Save only the synthetic coach's RPC requests and responses. Each shot
-- and clip reference is taken from the actual response to the prior call.
savepoint stats_render;
select pg_temp.prove(inet_server_addr() is null, 'Stats render uses the local PostgreSQL socket');
insert into boss_private.stats_pilots(organization_id, enabled) values (pg_temp.pilot_id('org'), true);
select pg_temp.as_actor('coach');
set local role authenticated;

create function pg_temp.stats_step(command jsonb) returns jsonb language sql volatile as $$
  select jsonb_build_object('command',command,'reply',public.boss_stats_video(pg_temp.game_id(),command))
$$;
select pg_temp.stats_step('{"action":"read"}') as preflight
\gset
select pg_temp.stats_step(current_setting('boss.pilot_stats_command')::jsonb) as upload
\gset
select jsonb_build_object('action','read','clip_id',:'upload'::jsonb #> '{reply,clip_id}') as load_clip
\gset
select pg_temp.stats_step(:'load_clip') as draft
\gset
select pg_temp.stats_step(jsonb_build_object(
  'action','review','clip_id',reply->'clip_id','at_ms',shot->'at_ms',
  'roster_id',shot->'roster_id','revision',shot->'revision','points',2
)) as review
from (select :'draft'::jsonb->'reply' as reply, :'draft'::jsonb #> '{reply,shots,1}' as shot) source
\gset
select jsonb_build_array(:'preflight'::jsonb, :'upload'::jsonb, :'draft'::jsonb, :'review'::jsonb,
  pg_temp.stats_step(:'load_clip'))
\g (format=unaligned tuples_only=on) :stats_render_path
reset role;
rollback to savepoint stats_render;
release savepoint stats_render;
