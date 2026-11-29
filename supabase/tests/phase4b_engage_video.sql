-- Synthetic signed-session and role fixtures run only in disposable PostgreSQL.
begin;
\ir phase5a/fixture.sql

insert into public.organization_modules(organization_id,module_id,status,starts_at)
select pg_temp.f('org'),id,'active',now()-interval '1 day' from public.modules where key='engage';

insert into public.team_memberships(organization_id,team_id,person_id,membership_type,starts_at)
values
 (pg_temp.f('org'),pg_temp.f('falcons'),pg_temp.f('admin'),'staff',now()-interval '1 day'),
 (pg_temp.f('org'),pg_temp.f('wildcats'),pg_temp.f('admin'),'staff',now()-interval '1 day'),
 (pg_temp.f('org'),pg_temp.f('falcons'),pg_temp.f('parent'),'guardian',now()-interval '1 day'),
 (pg_temp.f('org'),pg_temp.f('wildcats'),pg_temp.f('parent'),'guardian',now()-interval '1 day'),
 (pg_temp.f('org'),pg_temp.f('falcons'),pg_temp.f('program'),'unapproved',now()-interval '1 day'),
 (pg_temp.f('org'),pg_temp.f('wildcats'),pg_temp.f('household-only'),'viewer',now()-interval '1 day');

-- Program administrator already has scoped team.view. Remove it to model an
-- otherwise valid organization and team tag carrying no viewing role.
update public.role_assignments set status='inactive' where id=pg_temp.f('role-program');

select pg_temp.check('source table is private and has RLS','acl',
 to_regclass('public.engage_team_video_sources') is null
 and (select relrowsecurity from pg_class where oid='boss_private.engage_team_video_sources'::regclass));
select pg_temp.check('authenticated cannot read or write raw sources','acl',
  not has_table_privilege('authenticated','boss_private.engage_team_video_sources','select,insert,update,delete'));
select pg_temp.check('anonymous cannot execute either RPC','acl',
 not has_function_privilege('anon','public.boss_engage_team_video_read(uuid)','execute')
 and not has_function_privilege('anon','public.boss_engage_team_video_set(uuid,integer,text)','execute'));

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.check('admin configures Falcons','admin',
 public.boss_engage_team_video_set(pg_temp.f('falcons'),0,'https://www.youtube.com/watch?v=Falcons0001')=1);
select pg_temp.check('admin configures Wildcats','admin',
 public.boss_engage_team_video_set(pg_temp.f('wildcats'),0,'https://vimeo.com/event/222')=1);
select pg_temp.denied('stale configuration epoch is rejected',
 $$select public.boss_engage_team_video_set(pg_temp.f('wildcats'),0,null)$$,'PT409');
select pg_temp.denied('unapproved provider host is rejected',
 $$select public.boss_engage_team_video_set(pg_temp.f('wildcats'),1,'https://vimeo.com.invalid/event/222')$$,'PT422');

select pg_temp.actor('parent');
select pg_temp.check('dual-tag viewer sees only Falcons source in Falcons','scope',
 public.boss_engage_team_video_read(pg_temp.f('falcons'))->>'source_url'='https://www.youtube.com/watch?v=Falcons0001');
select pg_temp.check('dual-tag viewer sees only Wildcats source in Wildcats','scope',
 public.boss_engage_team_video_read(pg_temp.f('wildcats'))->>'source_url'='https://vimeo.com/event/222');
select pg_temp.check('dual-tag viewer cannot resolve other tenant','scope',
 public.boss_engage_team_video_read(pg_temp.f('other-team')) is null);
select pg_temp.check('viewer has no configuration authority','scope',
 public.boss_engage_team_video_read(pg_temp.f('falcons'))->>'can_manage'='false');
select pg_temp.denied('viewer cannot replace Falcons source',
 $$select public.boss_engage_team_video_set(pg_temp.f('falcons'),1,null)$$);

select pg_temp.actor('child1');
select pg_temp.check('athlete sees own team only','scope',
 public.boss_engage_team_video_read(pg_temp.f('falcons'))->>'team_id'=pg_temp.f('falcons')::text
 and public.boss_engage_team_video_read(pg_temp.f('wildcats')) is null);

select pg_temp.actor('director');
select pg_temp.check('organization role alone does not open either team source','scope',
 public.boss_engage_team_video_read(pg_temp.f('falcons')) is null
 and public.boss_engage_team_video_read(pg_temp.f('wildcats')) is null);

select pg_temp.actor('program');
select pg_temp.check('a team tag without a viewing role does not open the feed','scope',
 public.boss_engage_team_video_read(pg_temp.f('falcons')) is null);
select pg_temp.actor('household-only');
select pg_temp.check('team viewer without matching organization tag cannot read','scope',
 public.boss_engage_team_video_read(pg_temp.f('wildcats')) is null);

reset role;
update public.team_memberships set status='inactive'
where person_id=pg_temp.f('parent') and team_id=pg_temp.f('falcons');
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('revocation removes only the revoked team feed','scope',
 public.boss_engage_team_video_read(pg_temp.f('falcons')) is null
 and public.boss_engage_team_video_read(pg_temp.f('wildcats'))->>'source_url'='https://vimeo.com/event/222');

select pg_temp.actor('admin');
select pg_temp.check('clearing a configuration advances its revision','admin',
 public.boss_engage_team_video_set(pg_temp.f('wildcats'),1,null)=2);
select pg_temp.check('cleared configuration exposes no source','admin',
 public.boss_engage_team_video_read(pg_temp.f('wildcats'))->>'source_url' is null);
reset role;
select pg_temp.check('configuration audit excludes provider URLs','audit',
 not exists (select 1 from public.audit_events where action='engage.team_video.set' and after_data::text like '%https%'));

select count(*) as passed_assertions from pg_temp.phase5a_assertions;
rollback;
