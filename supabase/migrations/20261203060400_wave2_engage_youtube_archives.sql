create table boss_private.engage_youtube_channels (
  organization_id uuid primary key references public.organizations(id),
  channel_id text check (channel_id ~ '^UC[A-Za-z0-9_-]{22}$'),
  rights_status text not null default 'pending' check (rights_status in ('pending', 'confirmed', 'withdrawn')),
  revision integer not null check (revision > 0),
  check (channel_id is not null or rights_status = 'pending')
);
create table boss_private.engage_youtube_game_archives (
  organization_id uuid not null references boss_private.engage_youtube_channels(organization_id),
  game_id uuid not null,
  channel_id text not null check (channel_id ~ '^UC[A-Za-z0-9_-]{22}$'),
  video_id text not null check (video_id ~ '^[A-Za-z0-9_-]{11}$'),
  primary key (organization_id, game_id),
  unique (organization_id, channel_id, video_id),
  foreign key (organization_id, game_id) references public.games(organization_id, id)
);
alter table boss_private.engage_youtube_channels enable row level security;
alter table boss_private.engage_youtube_game_archives enable row level security;
revoke all on boss_private.engage_youtube_channels, boss_private.engage_youtube_game_archives
  from public, anon, authenticated, service_role;

create function boss_private.engage_youtube_manage_allowed(p_organization_id uuid)
returns boolean language sql volatile security definer set search_path = '' as $$
  select boss_private.games_role_permission((select boss_private.current_person_id()), 'organization.manage', p_organization_id)
    and boss_private.organization_module_active(p_organization_id, 'engage')
    and exists (select 1 from public.organizations where id = p_organization_id and status = 'active')
$$;

create function boss_private.engage_youtube_settings(p_organization_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  settings boss_private.engage_youtube_channels%rowtype;
begin
  if not boss_private.engage_youtube_manage_allowed(p_organization_id) then return null; end if;
  select * into settings from boss_private.engage_youtube_channels where organization_id = p_organization_id;
  return jsonb_build_object(
    'organization_id', p_organization_id,
    'channel_id', settings.channel_id,
    'rights_status', coalesce(settings.rights_status, 'pending'),
    'revision', coalesce(settings.revision, 0),
    'games', coalesce((
      select jsonb_agg(to_jsonb(recent)) from (
        select game.id, event.title, archive.video_id
        from public.games game
        join public.events event on event.id = game.event_id and event.organization_id = game.organization_id
        left join boss_private.engage_youtube_game_archives archive
          on archive.organization_id = game.organization_id and archive.game_id = game.id
          and archive.channel_id = settings.channel_id
        where game.organization_id = p_organization_id and game.status = 'final'
          and boss_private.games_can_view(actor, game)
        order by game.scheduled_start_at desc, game.id
        limit 40
      ) recent
    ), '[]'::jsonb)
  );
end;
$$;

create function boss_private.engage_youtube_change(
  p_organization_id uuid, p_revision integer, p_action text, p_value text, p_game_id uuid
) returns integer language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  settings boss_private.engage_youtube_channels%rowtype;
  game public.games%rowtype;
begin
  if not boss_private.engage_youtube_manage_allowed(p_organization_id) then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  perform 1 from public.organizations where id = p_organization_id for update;
  if not boss_private.engage_youtube_manage_allowed(p_organization_id) then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  select * into settings from boss_private.engage_youtube_channels where organization_id = p_organization_id;
  settings.revision := coalesce(settings.revision, 0);
  if p_revision is distinct from settings.revision then
    raise exception 'Video settings changed' using errcode = 'PT409';
  end if;

  case p_action
  when 'channel' then
    if p_game_id is not null or (p_value is not null and p_value !~ '^UC[A-Za-z0-9_-]{22}$') then
      raise exception 'Invalid YouTube channel' using errcode = 'PT422';
    end if;
    if p_value is not distinct from settings.channel_id then return settings.revision; end if;
    settings.channel_id := p_value;
    settings.rights_status := 'pending';
  when 'confirm', 'withdraw' then
    if settings.channel_id is null or p_game_id is not null or p_value is not null then
      raise exception 'Select an organization channel first' using errcode = 'PT422';
    end if;
    settings.rights_status := case p_action when 'confirm' then 'confirmed' else 'withdrawn' end;
  when 'archive', 'remove' then
    select * into game from public.games where id = p_game_id and organization_id = p_organization_id for share;
    if game.id is null or settings.channel_id is null or not boss_private.games_can_view(actor, game) then
      raise exception 'Access denied' using errcode = 'PT403';
    end if;
    if p_action = 'archive' then
      if settings.rights_status <> 'confirmed' or game.status <> 'final' or p_value is null
        or p_value !~ '^[A-Za-z0-9_-]{11}$' then
        raise exception 'A final game and confirmed channel rights are required' using errcode = 'PT422';
      end if;
      insert into boss_private.engage_youtube_game_archives (organization_id, game_id, channel_id, video_id)
        values (p_organization_id, game.id, settings.channel_id, p_value)
        on conflict (organization_id, game_id) do update
          set channel_id = excluded.channel_id, video_id = excluded.video_id;
    elsif p_value is null then
      delete from boss_private.engage_youtube_game_archives where organization_id = p_organization_id and game_id = game.id;
    else
      raise exception 'Invalid archive change' using errcode = 'PT422';
    end if;
  else
    raise exception 'Invalid video operation' using errcode = 'PT422';
  end case;

  update boss_private.engage_youtube_channels
  set channel_id = settings.channel_id, rights_status = settings.rights_status, revision = settings.revision + 1
  where organization_id = p_organization_id;
  if not found then
    insert into boss_private.engage_youtube_channels (organization_id, channel_id, rights_status, revision)
      values (p_organization_id, settings.channel_id, settings.rights_status, 1);
  end if;
  insert into public.audit_events (
    actor_person_id, actor_auth_user_id, organization_id, scope_type, scope_id, action, resource_type, resource_id, after_data
  ) values (
    actor, auth.uid(), p_organization_id, 'organization', p_organization_id,
    'engage.youtube.' || p_action, 'engage_youtube', coalesce(game.id, p_organization_id),
    jsonb_build_object('rights_status', settings.rights_status, 'revision', settings.revision + 1)
  );
  return settings.revision + 1;
exception when unique_violation then
  raise exception 'This video is already linked to a game' using errcode = 'PT409';
end;
$$;

create function boss_private.engage_youtube_team_archives(p_team_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare actor uuid := boss_private.require_admin_actor();
begin
  if not boss_private.engage_team_video_viewer(p_team_id) then return null; end if;
  return (
    select jsonb_build_object('channel_id', channel.channel_id, 'games', coalesce((
      select jsonb_agg(to_jsonb(recent)) from (
        select event.title, archive.video_id
        from boss_private.engage_youtube_game_archives archive
        join public.games game on game.id = archive.game_id and game.organization_id = archive.organization_id
        join public.events event on event.id = game.event_id and event.organization_id = game.organization_id
        where archive.organization_id = team.organization_id and archive.channel_id = channel.channel_id
          and game.status = 'final' and (game.primary_team_id = p_team_id or game.opponent_team_id = p_team_id)
          and event.status <> 'draft' and event.visibility <> 'private'
          and boss_private.games_can_view(actor, game)
        order by game.scheduled_start_at desc, game.id
        limit 40
      ) recent
    ), '[]'::jsonb))
    from public.teams team join boss_private.engage_youtube_channels channel on channel.organization_id = team.organization_id
    where team.id = p_team_id and channel.rights_status = 'confirmed'
  );
end;
$$;

create function public.boss_engage_youtube_settings(p_organization_id uuid)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.engage_youtube_settings(p_organization_id)
$$;
create function public.boss_engage_youtube_change(
  p_organization_id uuid, p_revision integer, p_action text, p_value text default null, p_game_id uuid default null
) returns integer language sql security invoker set search_path = '' as $$
  select boss_private.engage_youtube_change(p_organization_id, p_revision, p_action, p_value, p_game_id)
$$;
create function public.boss_engage_youtube_team_archives(p_team_id uuid)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.engage_youtube_team_archives(p_team_id)
$$;

revoke all on function boss_private.engage_youtube_manage_allowed(uuid), boss_private.engage_youtube_settings(uuid),
  boss_private.engage_youtube_change(uuid, integer, text, text, uuid), boss_private.engage_youtube_team_archives(uuid),
  public.boss_engage_youtube_settings(uuid), public.boss_engage_youtube_change(uuid, integer, text, text, uuid),
  public.boss_engage_youtube_team_archives(uuid) from public, anon, authenticated, service_role;
grant execute on function boss_private.engage_youtube_settings(uuid),
  boss_private.engage_youtube_change(uuid, integer, text, text, uuid), boss_private.engage_youtube_team_archives(uuid),
  public.boss_engage_youtube_settings(uuid), public.boss_engage_youtube_change(uuid, integer, text, text, uuid),
  public.boss_engage_youtube_team_archives(uuid) to authenticated;
