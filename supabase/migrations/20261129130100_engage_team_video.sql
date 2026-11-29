create table boss_private.engage_team_video_sources (
  team_id uuid primary key,
  organization_id uuid not null,
  source_url text,
  revision integer not null check (revision > 0),
  foreign key (organization_id, team_id)
    references public.teams(organization_id, id) on delete restrict,
  check (source_url is null or (
    length(source_url) <= 2048
    and source_url !~ '[[:space:][:cntrl:]]'
    and source_url ~ '^https://(www\.youtube\.com|www\.facebook\.com|vimeo\.com|fan\.hudl\.com|www\.hudl\.com|team1sports\.com|www\.team1sports\.com|vcloud\.blueframetech\.com|pixellot-web-sdk\.pixellot\.tv|you\.pixellot\.tv|my\.pixellot\.tv|live\.veo\.co|app\.veo\.co)/'
  ))
);
create index engage_team_video_sources_organization_team_idx
  on boss_private.engage_team_video_sources(organization_id, team_id);
alter table boss_private.engage_team_video_sources enable row level security;
revoke all on table boss_private.engage_team_video_sources from public, anon, authenticated, service_role;

create function boss_private.engage_team_video_viewer(p_team_id uuid)
returns boolean language sql volatile security definer set search_path = '' as $$
  select exists (
    select 1 from public.teams t
    join public.team_memberships member
      on member.team_id = t.id and member.organization_id = t.organization_id
    left join public.participants participant on participant.id = member.participant_id
    where t.id = p_team_id and t.status = 'active'
      and member.person_id = (select boss_private.current_person_id())
      and member.status = 'active' and member.starts_at <= clock_timestamp()
      and (member.ends_at is null or member.ends_at > clock_timestamp())
      and (member.participant_id is null or participant.status = 'active')
      and boss_private.has_active_organization_membership(t.organization_id)
      and boss_private.organization_module_active(t.organization_id, 'engage')
      and (
        member.membership_type in ('athlete', 'participant', 'guardian', 'family', 'viewer')
        or boss_private.has_permission('team.view', t.organization_id, t.parent_unit_id, t.id)
      )
  )
$$;

create function boss_private.engage_team_video_read(p_team_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  perform boss_private.require_admin_actor();
  if not boss_private.engage_team_video_viewer(p_team_id) then return null; end if;
  return (
    select jsonb_build_object(
      'team_id', t.id, 'team_name', t.name, 'organization_id', t.organization_id,
      'can_manage', boss_private.has_permission('team.manage', t.organization_id, t.parent_unit_id, t.id),
      'source_url', source.source_url, 'revision', coalesce(source.revision, 0)
    )
    from public.teams t
    left join boss_private.engage_team_video_sources source on source.team_id = t.id
    where t.id = p_team_id
  );
end;
$$;

create function boss_private.engage_team_video_set(p_team_id uuid, p_expected_revision integer, p_source_url text)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  team public.teams%rowtype;
  current_revision integer;
  next_revision integer;
begin
  select * into team from public.teams where id = p_team_id;
  if not found or not boss_private.engage_team_video_viewer(p_team_id)
    or not boss_private.has_permission('team.manage', team.organization_id, team.parent_unit_id, team.id)
  then raise exception 'Access denied' using errcode = 'PT403'; end if;

  -- The canonical team row also serializes the first configuration of a team.
  select * into team from public.teams where id = p_team_id for update;
  perform boss_private.require_admin_actor();
  if team.id is null or not boss_private.engage_team_video_viewer(p_team_id)
    or not boss_private.has_permission('team.manage', team.organization_id, team.parent_unit_id, team.id)
  then raise exception 'Access denied' using errcode = 'PT403'; end if;

  select revision into current_revision from boss_private.engage_team_video_sources where team_id = p_team_id;
  current_revision := coalesce(current_revision, 0);
  if p_expected_revision is distinct from current_revision
  then raise exception 'Configuration changed' using errcode = 'PT409'; end if;

  if p_source_url is null and current_revision = 0 then return 0; end if;
  next_revision := current_revision + 1;
  insert into boss_private.engage_team_video_sources (team_id, organization_id, source_url, revision)
    values (team.id, team.organization_id, p_source_url, next_revision)
    on conflict (team_id) do update set source_url = excluded.source_url, revision = excluded.revision;
  insert into public.audit_events (
    actor_person_id, actor_auth_user_id, organization_id, scope_type, scope_id,
    action, resource_type, resource_id, after_data
  ) values (
    actor, auth.uid(), team.organization_id, 'team', team.id,
    'engage.team_video.set', 'engage_team_video_source', team.id,
    jsonb_build_object('configured', p_source_url is not null, 'revision', next_revision)
  );
  return next_revision;
exception when check_violation then
  raise exception 'Invalid video source' using errcode = 'PT422';
end;
$$;

create function public.boss_engage_team_video_read(p_team_id uuid) returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select boss_private.engage_team_video_read(p_team_id)
$$;
create function public.boss_engage_team_video_set(p_team_id uuid, p_expected_revision integer, p_source_url text)
returns integer language sql security invoker set search_path = '' as $$
  select boss_private.engage_team_video_set(p_team_id, p_expected_revision, p_source_url)
$$;

revoke all on function boss_private.engage_team_video_viewer(uuid),
  boss_private.engage_team_video_read(uuid), boss_private.engage_team_video_set(uuid, integer, text),
  public.boss_engage_team_video_read(uuid), public.boss_engage_team_video_set(uuid, integer, text)
  from public, anon, authenticated, service_role;
grant execute on function boss_private.engage_team_video_read(uuid),
  boss_private.engage_team_video_set(uuid, integer, text),
  public.boss_engage_team_video_read(uuid), public.boss_engage_team_video_set(uuid, integer, text)
  to authenticated;
