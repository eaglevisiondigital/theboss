-- One current upload ticket and one private assistance request per campaign.
-- Only finished, public-safe media references enter campaign branding.
create table boss_private.campaign_media (
  campaign_id uuid primary key references public.fundraising_campaigns(id) on delete cascade,
  ticket text unique,
  uploader uuid,
  expires_at timestamptz,
  handoff text,
  requested_at timestamptz
);
revoke all on boss_private.campaign_media from public,anon,authenticated,service_role;
create index campaign_media_requests on boss_private.campaign_media(requested_at,campaign_id)
  where handoff is not null;
create unique index campaign_media_asset on public.fundraising_campaigns((branding->>'asset'))
  where branding ? 'asset';

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('fundraiser-media','fundraiser-media',false,52428800,array['image/jpeg','image/png','video/mp4']);

create function boss_private.campaign_upload(object_name text) returns boolean
language sql volatile security definer set search_path='' as $$
  select exists(select 1 from boss_private.campaign_media m
    join public.fundraising_campaigns c on c.id=m.campaign_id
    where m.ticket=object_name and m.uploader=auth.uid() and m.expires_at>clock_timestamp()
      and boss_private.fundraising_module(c.organization_id,'fundraising')
      and boss_private.fundraising_role(boss_private.current_person_id(),'fundraising.manage',c.organization_id))
$$;
-- Storage evaluates this bound policy without exposing the helper schema.
-- Anonymous readers never receive execution rights in boss_private.
create schema boss_campaign_storage;
revoke all on schema boss_campaign_storage from public,anon,authenticated,service_role;
create function boss_campaign_storage.campaign_asset(object_name text) returns boolean
language sql volatile security definer set search_path='' as $$
  select exists(select 1 from public.fundraising_campaigns c
    where c.branding ? 'asset' and c.branding->>'asset'=object_name
      and boss_private.fundraising_active(c))
$$;
revoke all on function boss_private.campaign_upload(text),boss_campaign_storage.campaign_asset(text) from public,anon,authenticated,service_role;
grant execute on function boss_private.campaign_upload(text) to authenticated;
grant execute on function boss_campaign_storage.campaign_asset(text) to anon,authenticated;
create policy campaign_media_insert on storage.objects for insert to authenticated
  with check(bucket_id='fundraiser-media' and boss_private.campaign_upload(name));
create policy campaign_media_read on storage.objects for select to anon,authenticated
  using(bucket_id='fundraiser-media' and boss_campaign_storage.campaign_asset(name)
    and coalesce(current_setting('storage.operation',true),'') not like '%list%');

-- Execute inside fundraising_mutate, after module, management, row lock,
-- stale state and replay checks. Never put handoff text into history.
create function boss_private.set_campaign_media(c public.fundraising_campaigns,i jsonb)
returns jsonb language plpgsql volatile set search_path='' as $$
declare
  kind text := i->>'kind';
  value text := i->>'value';
  updated jsonb := c.branding;
  mime text;
begin
  if (i->>'expected_version')::bigint is distinct from c.version then
    raise exception 'Campaign changed' using errcode='PT409';
  end if;
  if value is null or i->'consent' is distinct from 'true'::jsonb then
    raise exception 'Media consent required' using errcode='PT422';
  end if;
  if c.public_visible and kind <> 'assist' and not boss_private.fundraising_role(
      boss_private.current_person_id(),'fundraising.publish',c.organization_id) then
    raise exception 'Publication permission required' using errcode='PT403';
  end if;
  if kind='prepare' and value ~ '^[a-f0-9]{32}[.](jpg|png|mp4)$' then
    if exists(select 1 from storage.objects where bucket_id='fundraiser-media' and name=value) then
      raise exception 'Object already exists' using errcode='PT409';
    end if;
    insert into boss_private.campaign_media(campaign_id,ticket,uploader,expires_at)
    values(c.id,value,auth.uid(),clock_timestamp()+interval '30 minutes')
    on conflict(campaign_id) do update set ticket=value,uploader=excluded.uploader,expires_at=excluded.expires_at;
    return jsonb_build_object('campaign_id',c.id,'version',c.version);
  elsif kind='assist' and length(value)<=1024 and
    (value ~ '^https://(drive[.]google[.]com|www[.]dropbox[.]com)/[^[:space:]<>]+$'
      or value ~ '^[^[:space:]@<>]+@[^[:space:]@<>]+[.][^[:space:]@<>]+$') then
    insert into boss_private.campaign_media(campaign_id,handoff,requested_at)
    values(c.id,value,clock_timestamp())
    on conflict(campaign_id) do update set handoff=value,requested_at=excluded.requested_at,ticket=null;
  else
    updated := updated - 'asset' - 'youtube_id';
    if kind='youtube' and value ~ '^[A-Za-z0-9_-]{11}$' then
      updated := updated || jsonb_build_object('youtube_id',value);
    elsif kind='attach' then
      mime := case split_part(value,'.',2) when 'jpg' then 'image/jpeg' when 'png' then 'image/png' when 'mp4' then 'video/mp4' end;
      if not exists(select 1 from boss_private.campaign_media m join storage.objects o
          on o.name=m.ticket and o.bucket_id='fundraiser-media'
          where m.campaign_id=c.id and m.ticket=value and o.owner_id=auth.uid()::text and m.uploader=auth.uid()
            and m.expires_at>clock_timestamp() and o.metadata->>'mimetype'=mime
            and (o.metadata->>'size')::bigint between 1 and 52428800) then
        raise exception 'Upload unavailable' using errcode='PT422';
      end if;
      updated := updated || jsonb_build_object('asset',value);
    elsif kind is distinct from 'remove' then
      raise exception 'Invalid media' using errcode='PT422';
    end if;
    delete from boss_private.campaign_media where campaign_id=c.id;
  end if;
  update public.fundraising_campaigns set branding=updated,version=version+1,updated_at=clock_timestamp()
    where id=c.id;
  return jsonb_build_object('campaign_id',c.id,'version',c.version+1,'media',kind);
end;
$$;
revoke all on function boss_private.set_campaign_media(public.fundraising_campaigns,jsonb) from public,anon,authenticated,service_role;

do $migration$
declare
  mutation text := pg_get_functiondef('boss_private.fundraising_mutate(jsonb)'::regprocedure);
  projection text := pg_get_functiondef('boss_private.fundraising_read(jsonb)'::regprocedure);
  fields constant text := $old$when 'campaign.publish'then array['campaign_id','expected_version']$old$;
  dispatch constant text := $old$if action in('campaign.status','campaign.publish')then$old$;
  query_keys constant text := $old$'financial','after','fundraiser_after'$old$;
  scope_filter constant text := $old$(org is null or c.organization_id=org)$old$;
  manager constant text := $old$'can_manage',boss_private.fundraising_role(actor,'fundraising.manage',c.organization_id)$old$;
begin
  if strpos(projection,query_keys)=0 or strpos(projection,scope_filter)=0 then
    raise exception 'Campaign queue contract changed';
  end if;
  projection := replace(projection,query_keys,query_keys || $new$,'media_requests'$new$);
  projection := replace(projection,scope_filter,scope_filter || $new$
    and (not coalesce((query->>'media_requests')::boolean,false) or (
      mode='organization' and boss_private.fundraising_role(actor,'fundraising.manage',c.organization_id)
      and c.status in ('draft','scheduled','active','paused')
      and exists(select 1 from boss_private.campaign_media m where m.campaign_id=c.id and m.handoff is not null)))
  $new$);
  if strpos(mutation,fields)=0 or strpos(mutation,dispatch)=0 or strpos(projection,manager)=0 then
    raise exception 'Campaign media contract changed';
  end if;
  mutation := replace(mutation,fields,fields || $new$
    when 'campaign.media' then array['campaign_id','expected_version','kind','value','consent']
  $new$);
  mutation := replace(mutation,dispatch,$new$
    if action='campaign.media' then
      result:=boss_private.set_campaign_media(c,i);
    els$new$ || dispatch);
  execute mutation;
  projection := replace(projection,manager,manager || $new$,
    'media_handoff',case when mode='organization' and boss_private.fundraising_role(actor,'fundraising.manage',c.organization_id)
      then (select handoff from boss_private.campaign_media where campaign_id=c.id) end,
    'has_media',c.branding ?| array['asset','youtube_id']
  $new$);
  execute projection;
end;
$migration$;
