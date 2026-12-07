create function boss_private.fundraising_report(query jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  actor uuid;
  org uuid;
  campaign_id uuid;
  team uuid;
  unit uuid;
  cursor_id uuid;
  campaign public.fundraising_campaigns;
  scope_name text;
  summary jsonb;
  rows jsonb;
  next_cursor uuid;
  page_size constant integer := 50;
begin
  perform boss_private.games_require_live_auth();
  actor := boss_private.current_person_id();
  perform boss_private.athlete_input(query,
    array['organization_id', 'campaign_id', 'team_id', 'unit_id', 'after'],
    array['organization_id', 'campaign_id']);
  org := boss_private.athlete_uuid(query, 'organization_id');
  campaign_id := boss_private.athlete_uuid(query, 'campaign_id');
  team := boss_private.athlete_uuid(query, 'team_id');
  unit := boss_private.athlete_uuid(query, 'unit_id');
  cursor_id := boss_private.athlete_uuid(query, 'after');

  if team is not null then
    select t.name, t.parent_unit_id into scope_name, unit
      from public.teams t
      where t.id = team and t.organization_id = org and t.status = 'active'
        and (unit is null or t.parent_unit_id = unit);
    if not found then
      raise exception 'Access denied' using errcode = 'PT403';
    end if;
  elsif unit is not null then
    select u.name into scope_name
      from public.organization_units u
      where u.id = unit and u.organization_id = org and u.status = 'active';
    if not found then
      raise exception 'Access denied' using errcode = 'PT403';
    end if;
  else
    select o.name into scope_name from public.organizations o where o.id = org;
  end if;

  perform boss_private.fundraising_fence(org, actor);
  if actor is null or not boss_private.fundraising_module(org, 'fundraising')
      or not boss_private.fundraising_role(actor, 'fundraising.view', org, unit, team) then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;

  select c.* into campaign from public.fundraising_campaigns c
    where c.id = campaign_id and c.organization_id = org
      and (c.scope = 'organization' or (team is null and unit is null)
        or exists (select 1 from public.fundraising_targets t where t.campaign_id = c.id
          and (t.team_id = team or (team is null and t.unit_id = unit))));
  if not found then
    raise exception 'Campaign unavailable' using errcode = 'PT404';
  end if;

  select jsonb_build_object(
    'scope', scope_name,
    'confirmed_gross_minor', coalesce(sum(e.amount_minor), 0)::text,
    'contribution_count', count(e.id)::text,
    'average_minor', coalesce(round(avg(e.amount_minor)), 0)::text,
    'board_state', (
      select string_agg(distinct b.status, ', ' order by b.status)
      from public.money_boards b
      left join public.teams bt on bt.id = b.team_id and bt.organization_id = org
      where b.campaign_id = campaign.id and b.fundraiser_id is null
        and (team is null or b.team_id = team)
        and (unit is null or coalesce(b.unit_id, bt.parent_unit_id) = unit)
        and boss_private.fundraising_module(org, 'money_board')
        and boss_private.fundraising_role(actor, 'money_board.view', org,
          coalesce(b.unit_id, bt.parent_unit_id), b.team_id)
    )
  ) into summary
  from public.fundraising_success_evidence e
  join public.fundraising_intents i on i.id = e.intent_id
  where i.campaign_id = campaign.id
    and (team is null or i.provenance->>'team_id' = team::text)
    and (unit is null or i.provenance->>'unit_id' = unit::text);

  with page as (
    select f.*, row_number() over (order by f.id) as ordinal
    from public.fundraising_fundraisers f
    where f.campaign_id = campaign.id and (cursor_id is null or f.id > cursor_id)
      and (team is null or f.team_id = team) and (unit is null or f.unit_id = unit)
      and boss_private.fundraising_role(actor, 'fundraising.view', org, f.unit_id, f.team_id)
    order by f.id
    limit page_size + 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'scope', coalesce(t.name, u.name, scope_name),
    'participant_display', case when boss_private.fundraising_member(f)
      and exists (select 1 from public.fundraising_shares s
        where s.fundraiser_id = f.id and s.status = 'active'
          and (boss_private.fundraising_guardian(s.authorized_by, f.person_id)
            or boss_private.fundraising_self(s.authorized_by, f.person_id, campaign)))
      then f.public_display_name end,
    'confirmed_gross_minor', totals.gross,
    'contribution_count', totals.quantity,
    'average_minor', totals.average,
    'board_state', b.status
  ) order by p.id) filter (where p.ordinal <= page_size), '[]'::jsonb),
    case when count(*) > page_size
      then (array_agg(p.id order by p.ordinal) filter (where p.ordinal = page_size))[1]
      else null end
  into rows, next_cursor
  from page p
  join public.fundraising_fundraisers f on f.id = p.id
  left join public.teams t on t.id = f.team_id
  left join public.organization_units u on u.id = f.unit_id
  left join public.money_boards b on b.campaign_id = campaign.id and b.fundraiser_id = f.id
    and boss_private.fundraising_module(org, 'money_board')
    and boss_private.fundraising_role(actor, 'money_board.view', org, f.unit_id, f.team_id)
  cross join lateral (
    select coalesce(sum(e.amount_minor), 0)::text as gross, count(e.id)::text as quantity,
      coalesce(round(avg(e.amount_minor)), 0)::text as average
    from public.fundraising_intents i
    join public.fundraising_success_evidence e on e.intent_id = i.id
    where i.campaign_id = campaign.id and i.fundraiser_id = f.id
  ) totals;

  insert into public.audit_events (organization_id, actor_person_id, actor_auth_user_id,
    action, resource_type, resource_id, scope_type, scope_id, after_data)
  values (org, actor, auth.uid(), 'fundraising.report.export', 'fundraising_campaign', campaign.id,
    case when team is not null then 'team' when unit is not null then 'organization_unit' else 'organization' end,
    coalesce(team, unit, org), jsonb_build_object('continuation', cursor_id is not null,
      'participant_rows', jsonb_array_length(rows)));

  return jsonb_build_object('campaign', campaign.name, 'currency', campaign.currency,
    'summary', summary, 'participants', rows, 'next_cursor', next_cursor);
end
$$;

create function public.boss_fundraising_report(query jsonb)
returns jsonb language sql volatile security invoker set search_path = ''
as $$ select boss_private.fundraising_report(query) $$;

revoke all on function boss_private.fundraising_report(jsonb), public.boss_fundraising_report(jsonb)
  from public, anon, authenticated, service_role, boss_payment_worker;
grant execute on function boss_private.fundraising_report(jsonb), public.boss_fundraising_report(jsonb)
  to authenticated;
