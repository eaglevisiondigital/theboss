\set ON_ERROR_STOP on
begin;
set local statement_timeout='10s';
create temp table wave_calendar_assertions(label text primary key);
create temp table wave_calendar_state(key text primary key, value jsonb not null);
grant select,insert on wave_calendar_assertions,wave_calendar_state to authenticated;

create function pg_temp.id(label text) returns uuid language sql immutable set search_path='' as $$
  select md5('wave-two-calendar:'||label)::uuid
$$;
create function pg_temp.check(label text, passed boolean) returns void language plpgsql set search_path='' as $$
begin
  if passed is distinct from true then raise exception 'FAIL %',label; end if;
  insert into pg_temp.wave_calendar_assertions values (label);
end;
$$;
create function pg_temp.actor(label text) returns void language plpgsql set search_path='' as $$
begin
  perform set_config('request.jwt.claims',jsonb_build_object('sub',pg_temp.id('auth-'||label),
    'role','authenticated','is_anonymous',false,'session_id',pg_temp.id('session-'||label))::text,true);
end;
$$;
create function pg_temp.event_id(label text) returns uuid language sql stable set search_path='' as $$
  select (value->>'resource_id')::uuid from pg_temp.wave_calendar_state where key=label
$$;
create function pg_temp.mutate(request text, op text, input jsonb) returns jsonb language sql set search_path='' as $$
  select public.boss_calendar_mutate(jsonb_build_object('operation',op,'input',input),pg_temp.id(request))
$$;
create function pg_temp.denied(label text, op text, input jsonb, expected text) returns void
language plpgsql set search_path='' as $$
declare rejected boolean := false;
begin
  begin perform pg_temp.mutate(label,op,input);
  exception when others then
    if SQLSTATE<>expected then raise exception 'FAIL % expected %, got % %',label,expected,SQLSTATE,SQLERRM; end if;
    rejected := true;
  end;
  perform pg_temp.check(label,rejected);
end;
$$;
create function pg_temp.read_calendar() returns jsonb language sql stable set search_path='' as $$
  select public.boss_calendar_read(jsonb_build_object('from','2027-03-01T00:00:00Z',
    'to','2027-04-01T00:00:00Z','view','organization','organization_id',pg_temp.id('org')))
$$;

grant execute on function pg_temp.id(text),pg_temp.check(text,boolean),pg_temp.actor(text),
  pg_temp.event_id(text),pg_temp.mutate(text,text,jsonb),pg_temp.denied(text,text,jsonb,text),
  pg_temp.read_calendar() to authenticated;

insert into auth.users(id,email,email_confirmed_at,is_anonymous)
select pg_temp.id('auth-'||label),label||'@wave-calendar.example.invalid',now()-interval '1 day',false
from unnest(array['admin','member','merchant']) label;
insert into auth.sessions(id,user_id)
select pg_temp.id('session-'||label),pg_temp.id('auth-'||label)
from unnest(array['admin','member','merchant']) label;
insert into public.people(id,display_name)
select pg_temp.id(label),'Synthetic Calendar '||label from unnest(array['admin','member','merchant']) label;
insert into public.user_accounts(auth_user_id,person_id,account_status)
select pg_temp.id('auth-'||label),pg_temp.id(label),'active' from unnest(array['admin','member','merchant']) label;
insert into public.organizations(id,name,slug) values (pg_temp.id('org'),'Synthetic Calendar','synthetic-wave-calendar');
insert into public.organization_modules(organization_id,module_id,status,starts_at,configuration)
select pg_temp.id('org'),id,'active',now()-interval '1 day',
  '{"organization_calendar":true,"team_calendar":true,"recurrence":true,"conflicts":true}'
from public.modules where key='calendar';
insert into public.role_assignments(person_id,role_id,scope_type,scope_id,organization_id,starts_at)
select pg_temp.id('admin'),id,'organization',pg_temp.id('org'),pg_temp.id('org'),now()-interval '1 day'
from public.roles where key='organization_administrator';
insert into public.organization_memberships(organization_id,person_id,membership_type,starts_at)
values (pg_temp.id('org'),pg_temp.id('member'),'member',now()-interval '1 day');
insert into public.merchant_markets(id,country,region,market)
values (pg_temp.id('market'),'US','Synthetic region','Synthetic calendar market');
insert into public.merchants(id,name,category,primary_market_id,created_by)
select pg_temp.id('merchant-company'),'Synthetic Calendar merchant',key,pg_temp.id('market'),pg_temp.id('merchant')
from public.merchant_categories order by key limit 1;
insert into public.merchant_access_assignments(merchant_id,person_id,role_id,granted_by)
select pg_temp.id('merchant-company'),pg_temp.id('merchant'),id,pg_temp.id('admin')
from public.roles where key='merchant_admin';

select pg_temp.check('anonymous Calendar API denied',not has_function_privilege('anon','public.boss_calendar_mutate(jsonb,uuid)','execute'));
select pg_temp.check('follow table denies all direct signed access',
  not has_table_privilege('authenticated','boss_private.calendar_event_follows','SELECT,INSERT,UPDATE,DELETE'));
select pg_temp.check('split relation denies all direct signed access',
  not has_table_privilege('authenticated','boss_private.calendar_series_splits','SELECT,INSERT,UPDATE,DELETE'));

set local role authenticated;
select pg_temp.actor('admin');
insert into pg_temp.wave_calendar_state values ('original',pg_temp.mutate('create','event.create',
  jsonb_build_object('organization_id',pg_temp.id('org'),'title','Synthetic Original Series',
    'event_type_key','practice','start_at','2027-03-13T16:00:00Z','end_at','2027-03-13T17:00:00Z',
    'timezone','America/Chicago','recurrence','{"frequency":"daily","interval":1,"count":5}'::jsonb,
    'targets',jsonb_build_array(jsonb_build_object('target_type','organization','target_id',pg_temp.id('org'))))));
select pg_temp.check('original daily series has five slots',jsonb_array_length(pg_temp.read_calendar()->'occurrences')=5);
select pg_temp.denied('first occurrence remains an edit','event.split_following',
  jsonb_build_object('event_id',pg_temp.event_id('original'),'expected_version',1,
    'occurrence_key','2027-03-13T10:00:00','title','Should stay unsplit'),'PT409');
select pg_temp.denied('forged occurrence rejected','event.split_following',
  jsonb_build_object('event_id',pg_temp.event_id('original'),'expected_version',1,
    'occurrence_key','2027-03-14T12:00:00','title','Should stay unsplit'),'PT422');
select pg_temp.mutate('exception','event.exception',
  jsonb_build_object('event_id',pg_temp.event_id('original'),'expected_version',1,
    'occurrence_key','2027-03-16T10:00:00','title','Synthetic exception preserved'));

select pg_temp.actor('member');
select pg_temp.check('signed member can follow existing visible event',
  pg_temp.mutate('member-follow','event.follow',jsonb_build_object('event_id',pg_temp.event_id('original'),'following',true))
  ->>'resource_type'='calendar_follow');
select pg_temp.check('following visible only for caller',
  pg_temp.read_calendar()->'followed_event_ids' @> jsonb_build_array(pg_temp.event_id('original')));
select pg_temp.denied('follow does not grant edit rights','event.split_following',
  jsonb_build_object('event_id',pg_temp.event_id('original'),'expected_version',2,
    'occurrence_key','2027-03-14T10:00:00','title','Forbidden member split'),'PT403');
select pg_temp.actor('merchant');
select pg_temp.denied('merchant context cannot follow private tenant event','event.follow',
  jsonb_build_object('event_id',pg_temp.event_id('original'),'following',true),'PT403');
select pg_temp.actor('admin');
select pg_temp.check('another user does not inherit follow',
  pg_temp.read_calendar()->'followed_event_ids'='[]'::jsonb);
select pg_temp.denied('stale version rejected','event.split_following',
  jsonb_build_object('event_id',pg_temp.event_id('original'),'expected_version',1,
    'occurrence_key','2027-03-14T10:00:00','title','Forbidden stale split'),'PT409');
insert into pg_temp.wave_calendar_state values ('split_command',
  jsonb_build_object('event_id',pg_temp.event_id('original'),'expected_version',2,
    'occurrence_key','2027-03-14T10:00:00','title','Synthetic Following Series'));
insert into pg_temp.wave_calendar_state values ('split',
  pg_temp.mutate('split','event.split_following',(select value from pg_temp.wave_calendar_state where key='split_command')));
select pg_temp.check('split returns a different canonical Event',
  pg_temp.event_id('split') is distinct from pg_temp.event_id('original'));
select pg_temp.check('retry retains the same exact receipt',
  pg_temp.mutate('split','event.split_following',(select value from pg_temp.wave_calendar_state where key='split_command'))
    =(select value from pg_temp.wave_calendar_state where key='split'));
select pg_temp.check('past schedule and local DST slots stay intact',
  (select array_agg(o->>'occurrence_key' order by o->>'occurrence_key') from jsonb_array_elements(pg_temp.read_calendar()->'occurrences') o)
    =array['2027-03-13T10:00:00','2027-03-14T10:00:00','2027-03-15T10:00:00','2027-03-16T10:00:00','2027-03-17T10:00:00']);
select pg_temp.check('past occurrence keeps original event and title',
  pg_temp.read_calendar()->'occurrences' @> jsonb_build_array(jsonb_build_object('event_id',pg_temp.event_id('original'),
    'occurrence_key','2027-03-13T10:00:00','title','Synthetic Original Series')));
select pg_temp.check('new title applies from selected occurrence',
  pg_temp.read_calendar()->'occurrences' @> jsonb_build_array(jsonb_build_object('event_id',pg_temp.event_id('split'),
    'occurrence_key','2027-03-14T10:00:00','title','Synthetic Following Series')));
select pg_temp.check('future exception follows its original slot',
  pg_temp.read_calendar()->'occurrences' @> jsonb_build_array(jsonb_build_object('event_id',pg_temp.event_id('split'),
    'occurrence_key','2027-03-16T10:00:00','title','Synthetic exception preserved','is_exception',true)));
select pg_temp.actor('member');
select pg_temp.check('member follows both authorized parts after split',
  pg_temp.read_calendar()->'followed_event_ids' @> jsonb_build_array(pg_temp.event_id('original'),pg_temp.event_id('split')));
select pg_temp.mutate('member-unfollow','event.follow',jsonb_build_object('event_id',pg_temp.event_id('split'),'following',false));
select pg_temp.check('unfollow removes exactly one preference',
  pg_temp.read_calendar()->'followed_event_ids'=jsonb_build_array(pg_temp.event_id('original')));
reset role;

update public.organization_memberships set status='inactive',ends_at=now()
where person_id=pg_temp.id('member') and organization_id=pg_temp.id('org');
set local role authenticated;
select pg_temp.actor('member');
select pg_temp.check('revoked tenant relationship also closes followed projection',
  pg_temp.read_calendar()->'followed_event_ids'='[]'::jsonb and pg_temp.read_calendar()->'occurrences'='[]'::jsonb);
reset role;
select count(*) as passed_assertions from wave_calendar_assertions;
rollback;
