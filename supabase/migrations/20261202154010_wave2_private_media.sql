-- Decision #71 private media. An unscanned upload cannot be retrieved or displayed.
create table boss_private.wave2_media_consents (
  person_id uuid not null references public.people(id),
  purpose text not null check (purpose in ('photos_videos','public_profile','promotional_media')),
  authorized boolean not null,
  changed_by uuid not null references public.people(id),
  changed_at timestamptz not null default clock_timestamp(),
  primary key (person_id, purpose)
);

create index wave2_media_consents_changed_by_idx on boss_private.wave2_media_consents (changed_by);

create table boss_private.wave2_media (
  id uuid primary key,
  person_id uuid not null references public.people(id),
  uploaded_by uuid not null references public.people(id),
  upload_session uuid not null,
  mime text not null check (mime in ('image/jpeg','image/png','video/mp4')),
  size_bytes bigint not null check (size_bytes between 1 and 5242880),
  content_sha256 text not null check (content_sha256 ~ '^[a-f0-9]{64}$'),
  object_name text not null unique,
  status text not null default 'upload_pending'
    check (status in ('upload_pending','awaiting_scan','available','blocked','removed','withdrawn')),
  created_at timestamptz not null default clock_timestamp(),
  upload_expires_at timestamptz not null default (clock_timestamp() + interval '15 minutes')
);
create index wave2_media_subject_idx on boss_private.wave2_media (person_id, created_at desc, id);
create index wave2_media_uploaded_by_idx on boss_private.wave2_media (uploaded_by);
create index wave2_media_scan_idx on boss_private.wave2_media (created_at, id) where status = 'awaiting_scan';

create table boss_private.wave2_media_leases (
  media_id uuid not null references boss_private.wave2_media(id),
  actor_id uuid not null references public.people(id),
  session_id uuid not null,
  expires_at timestamptz not null,
  primary key (media_id, actor_id, session_id)
);

create index wave2_media_leases_actor_idx on boss_private.wave2_media_leases (actor_id);

alter table boss_private.wave2_media_consents enable row level security;
alter table boss_private.wave2_media enable row level security;
alter table boss_private.wave2_media_leases enable row level security;
revoke all on boss_private.wave2_media_consents, boss_private.wave2_media,
  boss_private.wave2_media_leases from public, anon, authenticated, service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('boss-private-media', 'boss-private-media', false, 5242880, array['image/jpeg','image/png','video/mp4']);

create function boss_private.wave2_media_authority(p_person uuid) returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (
    select 1 from public.people p where p.id = p_person and p.status = 'active'
      and (
        (p.id = boss_private.current_person_id() and isfinite(p.date_of_birth)
          and p.date_of_birth <= (current_date - interval '18 years')::date)
        or (
          exists (select 1 from public.participants a where a.person_id = p_person and a.status = 'active')
          and boss_private.can_manage_dependent_profile(p_person)
          and not boss_private.guardianship_restricted(boss_private.current_person_id(), p_person)
        )
      )
  )
$$;

create function boss_private.wave2_media_audit(
  p_resource uuid, p_subject uuid, p_action text, p_purpose text
) returns void language sql volatile security invoker set search_path = '' as $$
  insert into public.audit_events (
    actor_person_id, actor_auth_user_id, action, resource_type, resource_id, scope_type, scope_id, after_data
  ) values (
    boss_private.current_person_id(), auth.uid(), p_action, 'private_media', p_resource,
    'person', p_subject, jsonb_build_object('purpose', p_purpose)
  )
$$;

create function boss_private.wave2_photos_authorized(p_person uuid) returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from boss_private.wave2_media_consents c
    where c.person_id = p_person and c.purpose = 'photos_videos' and c.authorized)
$$;

create function boss_private.wave2_media_read() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := boss_private.require_admin_actor();
begin
  return jsonb_build_object(
    'subjects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name,
        'consents', coalesce((
          select jsonb_agg(c.purpose order by c.purpose)
          from boss_private.wave2_media_consents c where c.person_id = p.id and c.authorized
        ), '[]'::jsonb),
        'items', coalesce((
          select jsonb_agg(jsonb_build_object('id', m.id, 'status', m.status, 'mime', m.mime, 'created_at', m.created_at)
            order by m.created_at desc, m.id)
          from (
            select i.id, i.status, i.mime, i.created_at from boss_private.wave2_media i
            where i.person_id = p.id and i.status in ('awaiting_scan','available','blocked')
            order by i.created_at desc, i.id limit 30
          ) m
        ), '[]'::jsonb)
      ) order by p.name, p.id)
      from (
        select people.id, coalesce(people.display_name, nullif(concat_ws(' ', people.first_name, people.last_name), ''),
          case when people.id = actor then 'My account' else 'Participant' end) as name
        from public.people people
        where (people.id = actor or people.id in (
          select relationship.dependent_person_id from public.guardian_relationships relationship
          where relationship.guardian_person_id = actor and relationship.authority_status = 'active'
        )) and boss_private.wave2_media_authority(people.id)
        order by name, people.id limit 50
      ) p
    ), '[]'::jsonb)
  );
end
$$;

create function boss_private.wave2_media_control(
  p_action text, p_person uuid, p_media uuid, p_purpose text, p_mime text, p_size bigint, p_sha256 text
) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  actor_session uuid := (auth.jwt()->>'session_id')::uuid;
  item boss_private.wave2_media;
  path text;
  affected uuid;
begin
  if p_person is null or not boss_private.wave2_media_authority(p_person) then
    raise exception 'Media unavailable' using errcode = 'PT403';
  end if;
  -- Serialize writes and receipt checks against subject-level consent withdrawal.
  perform pg_advisory_xact_lock(hashtextextended('wave2_media:' || p_person, 0));

  if p_action in ('opt_in','withdraw') then
    if p_purpose is null or p_purpose not in ('photos_videos','public_profile','promotional_media') then
      raise exception 'Invalid media purpose' using errcode = 'PT422';
    end if;
    insert into boss_private.wave2_media_consents (person_id, purpose, authorized, changed_by)
    values (p_person, p_purpose, p_action = 'opt_in', actor)
    on conflict (person_id, purpose) do update set
      authorized = excluded.authorized, changed_by = excluded.changed_by, changed_at = clock_timestamp()
    where wave2_media_consents.authorized is distinct from excluded.authorized;
    if found then
      perform boss_private.wave2_media_audit(p_person, p_person, 'media.' || p_action, p_purpose);
    end if;
    if p_action = 'withdraw' and p_purpose = 'photos_videos' then
      for affected in
        update boss_private.wave2_media set status = 'withdrawn'
          where person_id = p_person and status not in ('withdrawn','removed') returning id
      loop
        perform boss_private.wave2_media_audit(affected, p_person, 'media.withdraw_item', p_purpose);
      end loop;
    end if;
    return jsonb_build_object('authorized', p_action = 'opt_in');
  end if;

  if p_media is null then raise exception 'Invalid media item' using errcode = 'PT422'; end if;
  select * into item from boss_private.wave2_media m where m.id = p_media and m.person_id = p_person for update;

  if p_action = 'upload_intent' then
    if not boss_private.wave2_photos_authorized(p_person) then
      raise exception 'Media purpose consent required' using errcode = 'PT403';
    end if;
    if p_mime is null or p_mime not in ('image/jpeg','image/png','video/mp4')
      or p_size is null or p_size not between 1 and 5242880
      or p_sha256 is null or p_sha256 !~ '^[a-f0-9]{64}$' then
      raise exception 'Invalid upload' using errcode = 'PT422';
    end if;
    if item.id is null then
      path := p_person || '/' || p_media || case p_mime
        when 'image/jpeg' then '.jpg' when 'image/png' then '.png' else '.mp4' end;
      insert into boss_private.wave2_media
        (id, person_id, uploaded_by, upload_session, mime, size_bytes, content_sha256, object_name)
      values (p_media, p_person, actor, actor_session, p_mime, p_size, p_sha256, path)
      on conflict (id) do nothing returning * into item;
      if not found then raise exception 'Media upload unavailable' using errcode = 'PT409'; end if;
      perform boss_private.wave2_media_audit(p_media, p_person, 'media.upload_intent', 'photos_videos');
    end if;
    if item.uploaded_by <> actor or item.upload_session <> actor_session or item.mime <> p_mime
      or item.size_bytes <> p_size or item.content_sha256 <> p_sha256
      or item.status not in ('upload_pending','awaiting_scan','available')
      or (item.status = 'upload_pending' and item.upload_expires_at <= now()) then
      raise exception 'Media upload unavailable' using errcode = 'PT409';
    end if;
    return jsonb_build_object('media_id', item.id, 'status', item.status, 'object_name', item.object_name);
  end if;

  if item.id is null then raise exception 'Media unavailable' using errcode = 'PT403'; end if;
  if p_action = 'remove' then
    if item.status <> 'removed' then
      update boss_private.wave2_media set status = 'removed' where id = p_media;
      perform boss_private.wave2_media_audit(p_media, p_person, 'media.remove', 'photos_videos');
    end if;
    return jsonb_build_object('media_id', item.id, 'status', 'removed');
  end if;

  if not boss_private.wave2_photos_authorized(p_person) then
    raise exception 'Media unavailable' using errcode = 'PT403';
  end if;
  if p_action = 'upload_complete' then
    if item.uploaded_by <> actor or item.upload_session <> actor_session
      or item.status not in ('upload_pending','awaiting_scan','available') then
      raise exception 'Media upload unavailable' using errcode = 'PT403';
    end if;
    if item.status = 'upload_pending' then
      if item.upload_expires_at <= now() or not exists (
        select 1 from storage.objects o where o.bucket_id = 'boss-private-media'
          and o.name = item.object_name and o.metadata->>'mimetype' = item.mime
          and o.metadata->>'size' = item.size_bytes::text
      ) then raise exception 'Media object could not be verified' using errcode = 'PT422'; end if;
      update boss_private.wave2_media set status = 'awaiting_scan' where id = p_media returning * into item;
      perform boss_private.wave2_media_audit(p_media, p_person, 'media.upload_complete', 'photos_videos');
    end if;
    return jsonb_build_object('media_id', item.id, 'status', item.status);
  end if;

  if p_action = 'access' and item.status = 'available' then
    insert into boss_private.wave2_media_leases (media_id, actor_id, session_id, expires_at)
    values (p_media, actor, actor_session, now() + interval '2 minutes')
    on conflict (media_id, actor_id, session_id) do update set expires_at = excluded.expires_at;
    perform boss_private.wave2_media_audit(p_media, p_person, 'media.access', 'photos_videos');
    return jsonb_build_object('media_id', item.id, 'mime', item.mime, 'object_name', item.object_name);
  end if;
  raise exception 'Media unavailable' using errcode = 'PT403';
end
$$;

-- Interface for a future separately authorized scanner. The caller must
-- independently hash the exact immutable Storage object after processing it.
-- No PostgREST route, worker grant, or scan bypass is installed.
create function boss_private.wave2_media_scan_result(p_media uuid, p_sha256 text, p_result text)
returns boolean language plpgsql volatile security invoker set search_path = '' as $$
begin
  if p_result is null or p_result not in ('clean','blocked') then return false; end if;
  update boss_private.wave2_media set status = case p_result when 'clean' then 'available' else 'blocked' end
    where id = p_media and status = 'awaiting_scan' and content_sha256 = p_sha256;
  if found then
    insert into public.audit_events (action, resource_type, resource_id, after_data)
      values ('media.scan_result', 'private_media', p_media, jsonb_build_object('result', p_result));
    return true;
  end if;
  return false;
end
$$;

create function boss_private.wave2_media_storage(
  p_bucket text, p_name text, p_metadata jsonb, p_write boolean
) returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  actor uuid;
  item boss_private.wave2_media;
  actor_session uuid;
begin
  if p_bucket is distinct from 'boss-private-media' then return false; end if;
  actor := boss_private.require_admin_actor();
  actor_session := (auth.jwt()->>'session_id')::uuid;
  select * into item from boss_private.wave2_media where object_name = p_name;
  if item.id is null or not boss_private.wave2_media_authority(item.person_id)
     or not boss_private.wave2_photos_authorized(item.person_id) then return false; end if;

  if storage.allow_only_operation('object.upload') then
    return item.status = 'upload_pending' and item.upload_expires_at > now()
      and item.uploaded_by = actor and item.upload_session = actor_session
      and (not p_write or (
        p_metadata->>'mimetype' = item.mime
        and (p_metadata->>'size' is not null or p_metadata->>'contentLength' is not null)
        and coalesce(p_metadata->>'size', item.size_bytes::text) = item.size_bytes::text
        and coalesce(p_metadata->>'contentLength', item.size_bytes::text) = item.size_bytes::text
      ));
  end if;

  return not p_write and item.status = 'available'
    and (storage.allow_only_operation('object.get_authenticated') or storage.allow_only_operation('object.get_authenticated_info'))
    and exists (select 1 from boss_private.wave2_media_leases l where l.media_id = item.id
      and l.actor_id = actor and l.session_id = actor_session and l.expires_at > now());
exception when sqlstate 'PT401' or sqlstate 'PT403' then return false;
end
$$;

create policy wave2_private_media_upload on storage.objects for insert to authenticated
  with check (boss_private.wave2_media_storage(bucket_id, name, metadata, true));
create policy wave2_private_media_access on storage.objects for select to authenticated
  using (boss_private.wave2_media_storage(bucket_id, name, metadata, false));

create function public.boss_wave2_media_read() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select boss_private.wave2_media_read()
$$;
create function public.boss_wave2_media(
  p_action text, p_person uuid, p_media uuid default null, p_purpose text default null,
  p_mime text default null, p_size bigint default null, p_sha256 text default null
) returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.wave2_media_control(p_action, p_person, p_media, p_purpose, p_mime, p_size, p_sha256)
$$;

revoke all on function boss_private.wave2_media_authority(uuid),
  boss_private.wave2_media_audit(uuid,uuid,text,text), boss_private.wave2_photos_authorized(uuid),
  boss_private.wave2_media_scan_result(uuid,text,text), boss_private.wave2_media_read(),
  boss_private.wave2_media_storage(text,text,jsonb,boolean),
  boss_private.wave2_media_control(text,uuid,uuid,text,text,bigint,text),
  public.boss_wave2_media_read(), public.boss_wave2_media(text,uuid,uuid,text,text,bigint,text)
from public, anon, authenticated, service_role;
grant execute on function boss_private.wave2_media_read(), boss_private.wave2_media_storage(text,text,jsonb,boolean),
  boss_private.wave2_media_control(text,uuid,uuid,text,text,bigint,text),
  public.boss_wave2_media_read(), public.boss_wave2_media(text,uuid,uuid,text,text,bigint,text)
to authenticated;
