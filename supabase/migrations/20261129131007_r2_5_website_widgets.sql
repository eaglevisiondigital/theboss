-- Explicit, revocable publication of safe organization widget projections.
create table boss_private.engage_widgets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  kind text not null check (kind in ('schedule', 'standings', 'registration')),
  source_id uuid,
  website_origin text not null check (
    length(website_origin) <= 253 and website_origin ~ '^https://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$'
  ),
  published_by uuid not null references public.people(id),
  published_at timestamptz not null default clock_timestamp(),
  revoked_at timestamptz,
  check ((kind = 'schedule') = (source_id is null))
);
create index engage_widgets_org_idx on boss_private.engage_widgets(organization_id, published_at desc);
alter table boss_private.engage_widgets enable row level security;
revoke all on boss_private.engage_widgets from public, anon, authenticated, service_role;

create function boss_private.engage_widget_admin(p_command jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  org uuid := (p_command->>'organization_id')::uuid;
  op text := p_command->>'operation';
  kind_key text := p_command->>'kind';
  source uuid := (p_command->>'source_id')::uuid;
  destination text := p_command->>'origin';
  widget uuid;
begin
  perform boss_private.games_require_live_auth();
  if org is null or not exists (select 1 from public.organizations where id = org and status = 'active') then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  perform boss_private.admin_require_permission('organization.manage', org);

  if op = 'read' then
    return jsonb_build_object(
      'schedule_enabled', boss_private.calendar_feature(org,'public_schedules'),
      'standings', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'label', name) order by name) from
        (select id,name from public.competition_editions where organization_id=org and status='active'
          and not cross_organization order by name,id limit 100) e), '[]'),
      'registrations', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'label', title) order by title) from
        (select id,title from public.registration_offerings where organization_id=org and status='published'
          and scope_type='organization' and visibility='authenticated' order by title,id limit 100) r), '[]'),
      'widgets', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'origin', website_origin)
        order by published_at desc) from (select * from boss_private.engage_widgets
          where organization_id=org and revoked_at is null order by published_at desc limit 100) w), '[]')
    );
  end if;

  if op = 'publish' then
    if kind_key is null or kind_key not in ('schedule','standings','registration') or destination is null
      or length(destination) > 253 or destination !~ '^https://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$'
      or (kind_key='schedule' and (source is not null or not boss_private.calendar_feature(org,'public_schedules')))
      or (kind_key='standings' and not exists (
        select 1 from public.competition_editions where id=source and organization_id=org and status='active' and not cross_organization
      ))
      or (kind_key='registration' and not exists (
        select 1 from public.registration_offerings where id=source and organization_id=org and status='published'
          and scope_type='organization' and visibility='authenticated'
      )) then
      raise exception 'Invalid widget publication' using errcode = 'PT422';
    end if;
    insert into boss_private.engage_widgets(organization_id, kind, source_id, website_origin, published_by)
      values (org, kind_key, source, destination, actor) returning id into widget;
  elsif op = 'revoke' then
    update boss_private.engage_widgets set revoked_at=clock_timestamp()
    where organization_id=org and id=(p_command->>'widget_id')::uuid and revoked_at is null returning id into widget;
    if not found then raise exception 'Access denied' using errcode = 'PT403'; end if;
  else
    raise exception 'Invalid widget operation' using errcode = 'PT422';
  end if;

  insert into public.audit_events (organization_id,actor_person_id,actor_auth_user_id,action,resource_type,resource_id,scope_type,scope_id,request_id)
  values (org,actor,auth.uid(),'engage.widget.' || op,'engage_widget',widget,'organization',org,gen_random_uuid());
  return jsonb_build_object('id',widget);
exception when invalid_text_representation then
  raise exception 'Invalid widget fields' using errcode = 'PT422';
end;
$$;

create function boss_calendar_public.engage_widget_public(p_widget uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  widget boss_private.engage_widgets;
  label text;
  items jsonb;
begin
  select w.* into widget
  from boss_private.engage_widgets w join public.organizations o on o.id=w.organization_id
    and o.status='active'
  where w.id=p_widget and w.revoked_at is null;
  if not found then return null; end if;
  select name into label from public.organizations where id=widget.organization_id;

  if widget.kind='schedule' then
    if not boss_private.calendar_feature(widget.organization_id,'public_schedules') then return null; end if;
    select coalesce(jsonb_agg(jsonb_build_object('label',ev->>'title','start',ev->>'start_at','status',ev->>'status')
      order by ev->>'start_at'), '[]') into items
    from (
      select ev from jsonb_array_elements(boss_calendar_public.read_schedule(jsonb_build_object(
        'organization_id',widget.organization_id,'from',now(),'to',now()+interval '32 days'))->'occurrences') ev
      order by ev->>'start_at' limit 80
    ) r;
  elsif widget.kind='standings' then
    select e.name into label from public.competition_editions e
    where e.id=widget.source_id and e.organization_id=widget.organization_id and e.status='active' and not e.cross_organization;
    if not found or not boss_private.games_module_live(widget.organization_id,'sports') then return null; end if;
    select coalesce(jsonb_agg(jsonb_build_object('label',r.name,'rank',r.rank,'wins',r.wins,'losses',r.losses,'ties',r.ties)
      order by r.rank,r.name), '[]') into items
    from (
      select t.name, sr.rank, sr.wins, sr.losses, sr.ties
      from public.ranking_scopes rs join public.standings_rows sr on sr.scope_id=rs.id
      join public.competition_entries ce on ce.id=sr.entry_id and ce.edition_id=rs.edition_id
      join public.teams t on t.id=ce.team_id and t.organization_id=widget.organization_id and t.status='active' and t.visibility='public'
      where rs.edition_id=widget.source_id and rs.product='standings' and rs.group_id is null and rs.state='current'
        and rs.published_generation=rs.target_generation and (rs.valid_until is null or rs.valid_until>clock_timestamp())
        and ce.status='active' and ce.entered_at<=clock_timestamp() and (ce.ended_at is null or ce.ended_at>clock_timestamp())
        and not exists (select 1 from public.competition_entries entry
          left join public.teams team on team.id=entry.team_id and team.organization_id=widget.organization_id
            and team.status='active' and team.visibility='public'
          where entry.edition_id=rs.edition_id and entry.status='active'
            and (entry.ended_at is null or entry.ended_at>clock_timestamp()) and team.id is null)
      order by sr.rank,t.name limit 100
    ) r;
  else
    select r.title, jsonb_build_array(jsonb_build_object('label',r.title,'start',r.opens_at,'end',r.closes_at,
      'offering_id',r.id)) into label,items
    from public.registration_offerings r
    where r.id=widget.source_id and r.organization_id=widget.organization_id and r.status='published'
      and r.scope_type='organization' and r.visibility='authenticated'
      and (r.opens_at is null or r.opens_at<=now()) and (r.closes_at is null or r.closes_at>now())
      and boss_private.registration_feature(r.organization_id,'registration');
    if not found then return null; end if;
  end if;
  return jsonb_build_object('origin',widget.website_origin,'organization_id',widget.organization_id,
    'kind',widget.kind,'label',label,'items',items);
end;
$$;

create function public.boss_engage_widget_admin(p_command jsonb) returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select boss_private.engage_widget_admin(p_command);
$$;
create function public.boss_engage_widget_public(p_widget uuid) returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select boss_calendar_public.engage_widget_public(p_widget);
$$;
revoke all on function boss_private.engage_widget_admin(jsonb), public.boss_engage_widget_admin(jsonb),
  boss_calendar_public.engage_widget_public(uuid), public.boss_engage_widget_public(uuid) from public,anon,authenticated,service_role;
grant execute on function boss_private.engage_widget_admin(jsonb), public.boss_engage_widget_admin(jsonb) to authenticated;
-- Anonymous API roles may use only this explicit publication projection.
grant execute on function boss_calendar_public.engage_widget_public(uuid), public.boss_engage_widget_public(uuid) to anon,authenticated;
