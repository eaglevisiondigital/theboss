-- Boss Stats is optional. Game Center SQL never calls these functions or
-- waits on video processing. Only explicitly enrolled test tenants can use it.
create table boss_private.stats_pilots (
  organization_id uuid primary key references public.organizations(id),
  enabled boolean not null default false
);

-- The private source file is processed in memory. Persist only its digest,
-- original observations and separate, append-only coach decisions.
create table boss_private.stats_clips (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references boss_private.stats_pilots(organization_id),
  game_id uuid not null,
  roster_revision bigint not null check (roster_revision > 0),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  bytes integer not null check (bytes between 16 and 5242880),
  shots jsonb not null check (jsonb_array_length(shots) between 1 and 120),
  submitted_by uuid not null references public.people(id),
  created_at timestamptz not null default clock_timestamp(),
  unique (game_id, sha256),
  foreign key (organization_id, game_id) references public.games(organization_id, id)
);
create index stats_clip_game on boss_private.stats_clips(organization_id, game_id, created_at desc);
create index stats_clip_submitter on boss_private.stats_clips(submitted_by);

create table boss_private.stats_reviews (
  clip_id uuid not null references boss_private.stats_clips(id),
  at_ms integer not null check (at_ms between 1 and 59999),
  revision integer not null check (revision > 0),
  roster_id uuid not null references public.game_roster_snapshots(id),
  points integer not null check (points between 0 and 3),
  reviewed_by uuid not null references public.people(id),
  created_at timestamptz not null default clock_timestamp(),
  primary key (clip_id, at_ms, revision)
);
create index stats_review_roster on boss_private.stats_reviews(roster_id);
create index stats_reviewer on boss_private.stats_reviews(reviewed_by);

alter table boss_private.stats_pilots enable row level security;
alter table boss_private.stats_clips enable row level security;
alter table boss_private.stats_reviews enable row level security;
revoke all on boss_private.stats_pilots, boss_private.stats_clips, boss_private.stats_reviews
  from public, anon, authenticated, service_role;

create function boss_private.stats_coach(actor uuid, g public.games)
returns boolean language sql volatile security definer set search_path = '' as $$
  select g.id is not null and g.sport_key = 'basketball' and g.started_at is not null
    and g.status in ('live','paused','suspended','final')
    and exists (select 1 from boss_private.stats_pilots where organization_id = g.organization_id and enabled)
    and boss_private.games_can_view(actor, g)
    and exists (
      select 1 from public.role_assignments a join public.roles r on r.id = a.role_id
      where a.person_id = actor and a.organization_id = g.organization_id
        and a.scope_type = 'team' and a.scope_id = g.primary_team_id
        and r.key in ('head_coach','assistant_coach')
        and boss_private.games_role_permission(actor, 'team.roster.view', g.organization_id, g.primary_team_id, a.id)
    )
$$;
revoke all on function boss_private.stats_coach(uuid,public.games) from public, anon, authenticated, service_role;

create function boss_private.stats_video(p_game_id uuid, p_command jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  g public.games;
  clip boss_private.stats_clips;
  action text := p_command->>'action';
  shot jsonb;
  observations jsonb := '[]';
  roster_ids uuid[];
  last_ms integer := 0;
  reviewed_ms integer;
  reviewed_roster uuid;
  current_revision integer;
  timeline jsonb;
  lines jsonb;
begin
  perform boss_private.games_require_live_auth();
  select * into g from public.games where id = p_game_id;
  if boss_private.stats_coach(actor, g) is not true then
    raise exception 'Stats unavailable' using errcode = 'PT403';
  end if;
  -- Only serialize on the add-on's own clip during corrections. Never take
  -- an update lock on the game or make a score write depend on a draft.
  if action = 'review' then
    perform boss_private.games_validate(p_command,
      array['action','clip_id','at_ms','revision','roster_id','points'],
      array['action','clip_id','at_ms','revision','roster_id','points']);
    select * into clip from boss_private.stats_clips c
      where c.game_id = g.id and c.organization_id = g.organization_id
        and c.id = (p_command->>'clip_id')::uuid for update;
  end if;
  if action in ('upload','review') then
    perform 1 from boss_private.stats_pilots where organization_id = g.organization_id and enabled for share;
    perform boss_private.games_lock_authority(actor, g);
    perform boss_private.games_require_live_auth();
    select * into g from public.games where id = p_game_id;
    if actor is distinct from boss_private.require_admin_actor() or boss_private.stats_coach(actor, g) is not true then
      raise exception 'Stats unavailable' using errcode = 'PT403';
    end if;
  end if;

  if action = 'upload' then
    perform boss_private.games_validate(p_command, array['action','sha256','bytes','shots'],
      array['action','sha256','bytes','shots']);
    if jsonb_typeof(p_command->'sha256') <> 'string' or p_command->>'sha256' !~ '^[0-9a-f]{64}$'
        or jsonb_typeof(p_command->'bytes') <> 'number' or p_command->>'bytes' !~ '^[0-9]{1,7}$'
        or (p_command->>'bytes')::integer not between 16 and 5242880
        or jsonb_typeof(p_command->'shots') <> 'array'
        or jsonb_array_length(p_command->'shots') not between 1 and 120 then
      raise exception 'Invalid clip' using errcode = 'PT422';
    end if;
    -- Treat observations as unverified even when supplied by the decoder.
    -- Only an unambiguous jersey in this game's own snapshot may be credited.
    for shot in select value from jsonb_array_elements(p_command->'shots') loop
      perform boss_private.games_validate(shot, array['at_ms','jersey','points'], array['at_ms','jersey','points']);
      if jsonb_typeof(shot->'at_ms') <> 'number' or shot->>'at_ms' !~ '^[1-9][0-9]{0,4}$'
          or (shot->>'at_ms')::integer not between last_ms + 1 and 59999
          or jsonb_typeof(shot->'points') <> 'number' or shot->>'points' !~ '^[1-3]$'
          or jsonb_typeof(shot->'jersey') <> 'string' or shot->>'jersey' !~ '^[0-9]{1,2}$' then
        raise exception 'Invalid shot' using errcode = 'PT422';
      end if;
      last_ms := (shot->>'at_ms')::integer;
      select array_agg(r.id) into roster_ids from public.game_roster_snapshots r
        where r.organization_id = g.organization_id and r.game_id = g.id and r.revision = g.roster_revision
          and r.team_id = g.primary_team_id and r.active and r.jersey_number = shot->>'jersey';
      if cardinality(roster_ids) is distinct from 1 then
        raise exception 'Check the jersey against the game roster' using errcode = 'PT422';
      end if;
      observations := observations || jsonb_build_array(shot || jsonb_build_object('roster_id', roster_ids[1]));
    end loop;
    insert into boss_private.stats_clips(organization_id, game_id, roster_revision, sha256, bytes, shots, submitted_by)
    values (g.organization_id, g.id, g.roster_revision, p_command->>'sha256', (p_command->>'bytes')::integer,
      observations, actor)
    on conflict (game_id, sha256) do nothing returning * into clip;
    if not found then
      select * into clip from boss_private.stats_clips c where c.game_id = g.id and c.sha256 = p_command->>'sha256';
      if clip.id is null or clip.shots <> observations or clip.bytes <> (p_command->>'bytes')::integer then
        raise exception 'Clip already recorded with different observations' using errcode = 'PT409';
      end if;
    end if;
  elsif action = 'review' then
    if jsonb_typeof(p_command->'at_ms') <> 'number' or p_command->>'at_ms' !~ '^[1-9][0-9]{0,4}$'
        or jsonb_typeof(p_command->'revision') <> 'number' or p_command->>'revision' !~ '^[0-9]{1,9}$'
        or jsonb_typeof(p_command->'points') <> 'number' or p_command->>'points' !~ '^[0-3]$' then
      raise exception 'Invalid correction' using errcode = 'PT422';
    end if;
    reviewed_ms := (p_command->>'at_ms')::integer;
    reviewed_roster := (p_command->>'roster_id')::uuid;
    if clip.id is null or clip.roster_revision <> g.roster_revision
        or not (clip.shots @> jsonb_build_array(jsonb_build_object('at_ms', reviewed_ms)))
        or not exists (select 1 from public.game_roster_snapshots r
          where r.id = reviewed_roster and r.game_id = g.id and r.organization_id = g.organization_id
            and r.revision = g.roster_revision and r.team_id = g.primary_team_id and r.active) then
      raise exception 'Check the play and roster' using errcode = 'PT422';
    end if;
    select coalesce(max(r.revision), 0) into current_revision from boss_private.stats_reviews r
      where r.clip_id = clip.id and r.at_ms = reviewed_ms;
    if current_revision <> (p_command->>'revision')::integer then
      raise exception 'Review changed' using errcode = 'PT409';
    end if;
    insert into boss_private.stats_reviews(clip_id, at_ms, revision, roster_id, points, reviewed_by)
      values (clip.id, reviewed_ms, current_revision + 1, reviewed_roster, (p_command->>'points')::integer, actor);
  elsif action = 'read' then
    perform boss_private.games_validate(p_command, array['action','clip_id'], array['action']);
    select * into clip from boss_private.stats_clips c
      where c.organization_id = g.organization_id and c.game_id = g.id and c.roster_revision = g.roster_revision
        and (not (p_command ? 'clip_id') or c.id = (p_command->>'clip_id')::uuid)
      order by c.created_at desc, c.id limit 1;
    if clip.id is null and p_command ? 'clip_id' then
      raise exception 'Clip unavailable' using errcode = 'PT422';
    end if;
  else
    raise exception 'Invalid operation' using errcode = 'PT422';
  end if;

  -- No claim about misses or attempts. Zero means the coach excluded a play.
  with effective as (
    select s.at_ms, s.jersey, s.points as observed_points, coalesce(r.points, s.points) as points,
      coalesce(r.roster_id, s.roster_id) as roster_id, coalesce(r.revision, 0) as revision
    from jsonb_to_recordset(clip.shots) s(at_ms integer, jersey text, points integer, roster_id uuid)
    left join lateral (
      select * from boss_private.stats_reviews h where h.clip_id = clip.id and h.at_ms = s.at_ms
      order by h.revision desc limit 1
    ) r on true
  ), totals as (
    select roster_id, sum(points) as points, count(*) filter (where points = 1) as free_throws,
      count(*) filter (where points >= 2) as field_goals, count(*) filter (where points = 3) as threes
    from effective group by roster_id
  )
  select (select jsonb_agg(to_jsonb(e) order by e.at_ms) from effective e),
    (select jsonb_agg(to_jsonb(t) order by t.roster_id) from totals t) into timeline, lines;

  return jsonb_build_object(
    'game_id', g.id, 'version', g.version, 'primary_score', g.primary_score, 'opponent_score', g.opponent_score,
    'clip_id', clip.id, 'shots', coalesce(timeline, '[]'), 'lines', coalesce(lines, '[]'),
    'clips', coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at desc) from (
      select id, created_at from boss_private.stats_clips where organization_id = g.organization_id and game_id = g.id
        and roster_revision = g.roster_revision order by created_at desc, id limit 20
    ) c), '[]'),
    'roster', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'name', r.display_name,
      'jersey', r.jersey_number) order by r.display_name, r.id) from public.game_roster_snapshots r
      where r.game_id = g.id and r.organization_id = g.organization_id and r.team_id = g.primary_team_id
        and r.revision = g.roster_revision and r.active), '[]')
  );
exception when invalid_text_representation or invalid_parameter_value or numeric_value_out_of_range then
  raise exception 'Invalid video data' using errcode = 'PT422';
end;
$$;

create function public.boss_stats_video(p_game_id uuid, p_command jsonb)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.stats_video(p_game_id, p_command)
$$;
revoke all on function public.boss_stats_video(uuid,jsonb), boss_private.stats_video(uuid,jsonb)
  from public, anon, authenticated, service_role;
grant execute on function public.boss_stats_video(uuid,jsonb), boss_private.stats_video(uuid,jsonb) to authenticated;
