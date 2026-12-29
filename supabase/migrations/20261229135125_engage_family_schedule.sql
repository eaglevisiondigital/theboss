-- A guardian can read the week even if Boss Bucks is unavailable.
-- Preserve the original household and per-occurrence permission checks.
-- The schedule always carries an empty wallet list for existing calendar clients.
create function boss_private.family_schedule_read(
  p_from timestamptz,
  p_to timestamptz,
  p_household_id uuid
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  households jsonb;
  selected_household uuid;
  schedule jsonb;
  occurrence_count integer;
begin
  if p_from is null or p_to is null or not isfinite(p_from) or not isfinite(p_to)
     or p_to <= p_from or p_to - p_from > interval '8 days' then
    raise exception 'Choose a valid calendar week' using errcode = 'PT422';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', h.id, 'name', coalesce(h.name, 'Household')
  ) order by h.name, h.id), '[]'::jsonb)
  into households
  from public.households h
  where h.status = 'active'
    and exists (
      select 1 from public.household_memberships m
      where m.person_id = actor and m.household_id = h.id and m.status = 'active'
        and m.starts_at <= now() and (m.ends_at is null or m.ends_at > now())
    );

  if p_household_id is not null
     and not households @> jsonb_build_array(jsonb_build_object('id', p_household_id)) then
    raise exception 'Household unavailable' using errcode = 'PT403';
  end if;
  selected_household := coalesce(p_household_id, (households->0->>'id')::uuid);

  if selected_household is null then
    return jsonb_build_object('households', households, 'household_id', null,
      'wallet_ids', '[]'::jsonb, 'occurrences', '[]'::jsonb, 'limited', false);
  end if;

  with calendar_people as materialized (
    select distinct m.person_id
    from public.household_memberships m
    where m.household_id = selected_household and m.status = 'active'
      and m.starts_at <= now() and (m.ends_at is null or m.ends_at > now())
      and boss_private.calendar_person_related(m.person_id)
  ), calendar_organizations as materialized (
    select m.organization_id
    from public.team_memberships m
    join calendar_people p on p.person_id = m.person_id
    where m.status = 'active'
    union
    select m.organization_id
    from public.organization_memberships m
    where m.person_id = actor and m.status = 'active'
  ), candidates as materialized (
    select e.*
    from calendar_organizations o
    join public.events e on e.organization_id = o.organization_id
    where (
      (e.start_at < p_to and coalesce(e.recurrence_end_at, e.end_at) > p_from)
      or exists (
        select 1 from public.event_occurrence_exceptions ex
        where ex.event_id = e.id and ex.is_active
          and ex.override_start_at < p_to and ex.override_end_at > p_from
      )
    )
    and exists (
      select 1 from public.event_targets t
      where t.event_id = e.id and (
        (t.target_type = 'organization'
           and boss_private.calendar_target_related(e.organization_id, t.target_type, t.target_id)
           and boss_private.has_active_organization_membership(e.organization_id))
        or exists (
          select 1 from calendar_people p
          where boss_private.calendar_target_related(e.organization_id, t.target_type, t.target_id, p.person_id)
        )
      )
    )
    and e.status <> 'draft' and e.visibility <> 'private'
    and boss_private.calendar_can_view_event(e.id)
  ), occurrences as (
    select e.id, x.occurrence_key, x.start_at, x.end_at, x.title, x.status, e.timezone, e.all_day
    from candidates e
    cross join lateral boss_private.calendar_occurrences(e, p_from, p_to) x
    order by x.start_at, e.id, x.occurrence_key
    limit 501
  )
  select count(*), coalesce(
    jsonb_agg(jsonb_build_object(
      'event_id', id, 'occurrence_key', occurrence_key, 'start_at', start_at,
      'end_at', end_at, 'title', title, 'status', status, 'timezone', timezone, 'all_day', all_day
    ) order by start_at, id, occurrence_key), '[]'::jsonb
  )
  into occurrence_count, schedule
  from occurrences;

  return jsonb_build_object(
    'households', households, 'household_id', selected_household,
    'wallet_ids', '[]'::jsonb, 'occurrences', schedule - 500, 'limited', occurrence_count > 500
  );
end;
$$;

revoke all on function boss_private.family_schedule_read(timestamptz, timestamptz, uuid)
  from public, anon, authenticated, service_role;
grant execute on function boss_private.family_schedule_read(timestamptz, timestamptz, uuid)
  to authenticated;

create function public.boss_family_schedule_read(
  p_from timestamptz,
  p_to timestamptz,
  p_household_id uuid default null
) returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select boss_private.family_schedule_read(p_from, p_to, p_household_id)
$$;

revoke all on function public.boss_family_schedule_read(timestamptz, timestamptz, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.boss_family_schedule_read(timestamptz, timestamptz, uuid)
  to authenticated;

-- Existing callers can still request the combined view. Derive its household
-- from the authorized schedule, never directly from a caller's selection.
create or replace function boss_private.family_hub_read(
  p_from timestamptz, p_to timestamptz, p_household_id uuid
) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  schedule jsonb := boss_private.family_schedule_read(p_from, p_to, p_household_id);
  selected_household uuid := (schedule->>'household_id')::uuid;
  wallet_ids jsonb;
begin
  if selected_household is null then return schedule; end if;
  select coalesce(jsonb_agg(w.id order by w.currency, w.id), '[]'::jsonb)
  into wallet_ids
  from public.boss_bucks_wallets w
  where w.household_id = selected_household
    and boss_private.bucks_accessible(actor, w.id);

  return jsonb_set(schedule, '{wallet_ids}', wallet_ids);
end;
$$;
