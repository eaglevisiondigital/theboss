\set ON_ERROR_STOP on
begin;
set local statement_timeout='8s';
\ir phase7a/fixture.sql

select pg_temp.check('no direct anonymous policy helper access','MEDIA',
  not has_schema_privilege('anon','boss_campaign_storage','usage')
  and not has_function_privilege('anon','boss_private.campaign_upload(text)','execute'));

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.fm('campaign.create',jsonb_build_object(
  'organization_id',pg_temp.f('org'),'name','Synthetic media','currency','USD',
  'goal_minor',10000,'starts_at',now()-interval '1 day','ends_at',now()+interval '1 day',
  'scope','organization','launch_mode','approval'),'media');
select pg_temp.fm('campaign.media',jsonb_build_object(
  'campaign_id',pg_temp.fid('media'),'expected_version',1,'kind','assist',
  'value','help@example.invalid','consent',true));
select pg_temp.check('only the request is in the help queue','MEDIA',
  (select jsonb_array_length(c)=1 and c->0->>'media_handoff'='help@example.invalid'
   from (select public.boss_fundraising_read(jsonb_build_object('mode','organization',
       'organization_id',pg_temp.f('org'),'media_requests',true))->'campaigns' as c) q));
select replace(gen_random_uuid()::text,'-','')||'.png' as asset \gset
select pg_temp.fm('campaign.media',jsonb_build_object(
  'campaign_id',pg_temp.fid('media'),'expected_version',2,'kind','prepare',
  'value',:'asset','consent',true));
insert into storage.objects(bucket_id,name,owner_id,metadata)
values('fundraiser-media',:'asset',auth.uid()::text,'{"mimetype":"image/png","size":128}');
select pg_temp.fm('campaign.media',jsonb_build_object(
  'campaign_id',pg_temp.fid('media'),'expected_version',2,'kind','attach',
  'value',:'asset','consent',true));
set local role anon;
set local storage.operation='object.download';
select pg_temp.check('draft media stays private','MEDIA',
  not exists(select 1 from storage.objects where name=:'asset'));
set local role authenticated;
select pg_temp.fm('campaign.publish',jsonb_build_object('campaign_id',pg_temp.fid('media'),'expected_version',3));
set local role anon;
select pg_temp.check('public campaign asset is downloadable','MEDIA',
  exists(select 1 from storage.objects where name=:'asset'));
set local storage.operation='object.list';
select pg_temp.check('storage listing omits the asset','MEDIA',
  not exists(select 1 from storage.objects where name=:'asset'));
set local role authenticated;
select pg_temp.fm('campaign.media',jsonb_build_object(
  'campaign_id',pg_temp.fid('media'),'expected_version',4,'kind','remove',
  'value','remove','consent',true));
set local role anon;
set local storage.operation='object.download';
select pg_temp.check('removing branding revokes the download','MEDIA',
  not exists(select 1 from storage.objects where name=:'asset'));
reset role;
select count(*) as passed_assertions from phase5a_assertions where category='MEDIA';
rollback;
