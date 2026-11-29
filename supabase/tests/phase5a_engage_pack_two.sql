-- Rollback-only synthetic verification of Pack 2 role controls and quarter replay.
begin;
\ir phase5b/fixture.sql

insert into public.role_assignments(id,person_id,role_id,scope_type,scope_id,organization_id,starts_at)
select pg_temp.f('role-official'),pg_temp.f('streamer'),r.id,'team',pg_temp.f('falcons'),pg_temp.f('org'),now()-interval '1 day'
from public.roles r where r.key='official';

insert into public.volunteer_role_definitions(id,organization_id,name,created_by_person_id,updated_by_person_id)
values (pg_temp.f('check-volunteer-role'),pg_temp.f('org'),'Synthetic check-required volunteer',pg_temp.f('admin'),pg_temp.f('admin'));
insert into public.volunteer_shifts(id,organization_id,role_id,title,scope_type,scope_id,start_at,end_at,capacity,status,created_by_person_id,updated_by_person_id)
values (pg_temp.f('check-volunteer-shift'),pg_temp.f('org'),pg_temp.f('check-volunteer-role'),'Synthetic check-required shift',
  'organization',pg_temp.f('org'),now()+interval '1 day',now()+interval '1 day 1 hour',3,'open',pg_temp.f('admin'),pg_temp.f('admin'));

create function pg_temp.pack_check(op text, fields jsonb) returns jsonb language sql as $$
 select public.boss_engage_checks(jsonb_build_object('operation',op,'organization_id',pg_temp.f('org'),'provider','Synthetic provider') || fields);
$$;
grant execute on function pg_temp.pack_check(text,jsonb) to authenticated;

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.pack_check('outcome.set',jsonb_build_object('kind','coach','person_id',pg_temp.f('coach'),'status','cleared'));
select pg_temp.pack_check('outcome.set',jsonb_build_object('kind','coach','person_id',pg_temp.f('assistant'),'status','cleared'));
select pg_temp.pack_check('policy.set',jsonb_build_object('kind','coach','scope_id',pg_temp.f('org')));
select pg_temp.pack_check('policy.set',jsonb_build_object('kind','volunteer','scope_id',pg_temp.f('check-volunteer-role')));
select pg_temp.pack_check('outcome.set',jsonb_build_object('kind','coach','person_id',pg_temp.f('staff'),'status','pending'));
select pg_temp.pack_check('outcome.set',jsonb_build_object('kind','volunteer','person_id',pg_temp.f('staff'),'status','cleared','provider','Different provider'));

select pg_temp.actor('other-admin');
select pg_temp.denied('other organization cannot see background check records',format('select pg_temp.pack_check(%L,%L)','read','{}'));
reset role;

do $$
begin
  begin
    insert into public.role_assignments(person_id,role_id,scope_type,scope_id,organization_id)
    select pg_temp.f('staff'),id,'team',pg_temp.f('falcons'),pg_temp.f('org') from public.roles where key='assistant_coach';
    raise exception 'pending coaching check passed unexpectedly';
  exception when sqlstate 'PT403' then
    perform pg_temp.check('pending coach is denied','BACKGROUND CHECK',true);
  end;
  begin
    insert into public.team_memberships(organization_id,team_id,person_id,membership_type)
    values (pg_temp.f('org'),pg_temp.f('falcons'),pg_temp.f('staff'),'assistant_coach');
    raise exception 'pending coaching membership passed unexpectedly';
  exception when sqlstate 'PT403' then
    perform pg_temp.check('pending coach membership is denied','BACKGROUND CHECK',true);
  end;
  begin
    insert into public.volunteer_assignments(organization_id,shift_id,person_id,source,assigned_by_person_id)
    values (pg_temp.f('org'),pg_temp.f('check-volunteer-shift'),pg_temp.f('staff'),'staff',pg_temp.f('admin'));
    raise exception 'clearance from a different provider passed unexpectedly';
  exception when sqlstate 'PT403' then
    perform pg_temp.check('wrong provider clearance leaves volunteer gated','BACKGROUND CHECK',true);
  end;
end;
$$;

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.pack_check('outcome.set',jsonb_build_object('kind','coach','person_id',pg_temp.f('staff'),'status','cleared'));
select pg_temp.pack_check('outcome.set',jsonb_build_object('kind','volunteer','person_id',pg_temp.f('staff'),'status','cleared'));
reset role;
insert into public.role_assignments(person_id,role_id,scope_type,scope_id,organization_id)
select pg_temp.f('staff'),id,'team',pg_temp.f('falcons'),pg_temp.f('org') from public.roles where key='assistant_coach';
insert into public.team_memberships(organization_id,team_id,person_id,membership_type)
values (pg_temp.f('org'),pg_temp.f('falcons'),pg_temp.f('staff'),'assistant_coach');
insert into public.volunteer_assignments(organization_id,shift_id,person_id,source,assigned_by_person_id)
values (pg_temp.f('org'),pg_temp.f('check-volunteer-shift'),pg_temp.f('staff'),'staff',pg_temp.f('admin'));
select pg_temp.check('correct provider clearance opens coach and volunteer roles','BACKGROUND CHECK',
  exists(select 1 from public.team_memberships where person_id=pg_temp.f('staff') and membership_type='assistant_coach') and
  exists(select 1 from public.volunteer_assignments where person_id=pg_temp.f('staff') and shift_id=pg_temp.f('check-volunteer-shift') and status='active'));
set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.conflict('clearance cannot be revoked while required assignment is active',
  format('select pg_temp.pack_check(%L,%L)','outcome.set',jsonb_build_object('kind','volunteer','person_id',pg_temp.f('staff'),'status','revoked')));

select pg_temp.bb_create('pack-quarter','internal',true,4,false);
select pg_temp.check('game management projects an eligible official','OFFICIAL',
  exists(select 1 from jsonb_array_elements(public.boss_games_read(pg_temp.query('pack-quarter'))->'operator_candidates') c
    where c->>'role_assignment_id'=pg_temp.f('role-official')::text and c->'functions'='["official"]'::jsonb));

select pg_temp.game_op('game.operator.assign','pack-quarter',jsonb_build_object('person_id',pg_temp.f('streamer'),
  'role_assignment_id',pg_temp.f('role-official'),'function_key','official','team_id',pg_temp.f('falcons'),'ends_at',now()+interval '1 hour'));
select pg_temp.game_op('game.operator.assign','pack-quarter',jsonb_build_object('person_id',pg_temp.f('scorer'),
  'role_assignment_id',pg_temp.f('role-scorer'),'function_key','scorekeeper','team_id',pg_temp.f('falcons'),'ends_at',now()+interval '1 hour'));
select pg_temp.check('game management reads an active official','OFFICIAL',
  exists(select 1 from jsonb_array_elements(public.boss_games_read(pg_temp.query('pack-quarter'))->'games'->0->'operators') o
    where o->>'function_key'='official' and o->>'status'='active'));
select pg_temp.actor('streamer');
select pg_temp.denied('official cannot score without scorekeeper authority', format('select public.boss_games_mutate(%L,%L)',
  pg_temp.f('official-cannot-score'),pg_temp.game_command('basketball.event.add','pack-quarter','{"event_type":"made_3","side":"primary"}')));
select pg_temp.actor('scorer');
select pg_temp.bb_event('pack-quarter','made_3','primary',0,'quarter-play-1');
select pg_temp.bb_event('pack-quarter','made_2','opponent',0,'quarter-play-2');
select pg_temp.bb_event('pack-quarter','made_ft','primary',0,'quarter-play-3');
select pg_temp.check('scorekeeper entries project a 4 to 2 quarter in Game Center','OFFLINE SCORE',
  exists(select 1 from jsonb_array_elements(public.boss_games_read(pg_temp.query('pack-quarter'))->'games') g
    where g->'primary'->>'score'='4' and g->'opponent'->>'score'='2' and g->'basketball'->>'period_number'='1'));
select pg_temp.conflict('a stale offline version is refused',format('select public.boss_games_mutate(%L,%L)',
  pg_temp.f('stale-quarter'),pg_temp.game_command('basketball.event.add','pack-quarter','{"event_type":"made_3","side":"primary"}',
  (select version-1 from pg_temp.phase5a_games where label='pack-quarter'))));
reset role;
select count(*) as passed_assertions from pg_temp.phase5a_assertions;
rollback;
