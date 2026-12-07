-- A family status read uses current family scope and each product's own authority.
-- The Engage viewer invitation remains scoped to its schedule.
create function boss_private.family_money_status(p_household_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  result jsonb;
begin
  with household_options as (
      select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'name', coalesce(h.name, 'Household'))
        order by h.name, h.id), '[]'::jsonb) as households
      from public.households h
      where exists (
        select 1 from public.household_memberships m
        where (m.household_id, m.person_id) = (h.id, actor)
          and (boss_private.engage_current_household_member(m.id)).id is not null
      )
    ), scope as materialized (
      select households, coalesce(p_household_id, (households->0->>'id')::uuid) as household_id
      from household_options
      where not boss_private.engage_family_merchant(actor)
        and (p_household_id is null or households @> jsonb_build_array(jsonb_build_object('id', p_household_id)))
    ), memberships as materialized (
      select m.id, m.subject_type, p.name, boss_private.discount_effective(m.id) as effective
      from public.discount_memberships m
      join public.discount_products p on p.id = m.product_id
      cross join scope s
      where (m.person_id = actor or m.household_id = s.household_id)
        and boss_private.discount_subject(actor, m.subject_type, m.subject_id)
    )
    select jsonb_build_object(
      'households', s.households,
      'household_id', s.household_id,
      'wallets', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', w.id, 'currency', w.currency,
          'available_minor', boss_private.bucks_available(w.id)::text,
          'organizations', coalesce((
            select jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name,
              'available_minor', boss_private.bucks_available(w.id, o.id)::text) order by o.name, o.id)
            from public.boss_bucks_accounts a
            join public.organizations o on o.id = a.organization_id
            where a.wallet_id = w.id
          ), '[]'::jsonb)
        ) order by w.currency, w.id)
        from public.boss_bucks_wallets w
        where w.household_id = s.household_id and boss_private.bucks_accessible(actor, w.id)
      ), '[]'::jsonb),
      'discounts', coalesce((
        select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'subject_type', m.subject_type,
          'state', m.effective->'state', 'tier', m.effective->'tier', 'ends_at', m.effective->'ends_at')
          order by m.subject_type, m.name, m.id)
        from memberships m
      ), '[]'::jsonb),
      'fundraising', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', f.id, 'campaign', c.name, 'participant', coalesce(f.public_display_name, p.display_name),
          'currency', c.currency, 'confirmed_minor', boss_private.fundraising_raised(c.id, f.id)::text
        ) order by c.name, coalesce(f.public_display_name, p.display_name), f.id)
        from public.fundraising_fundraisers f
        join public.fundraising_campaigns c on c.id = f.campaign_id
        join public.people p on p.id = f.person_id
        where f.household_id = s.household_id
          and boss_private.fundraising_module(c.organization_id, 'fundraising')
          and boss_private.fundraising_related(actor, f)
          and not boss_private.guardianship_restricted(actor, f.person_id, s.household_id)
          and exists (
            select 1 from public.household_memberships m
            where (m.household_id, m.person_id) = (s.household_id, f.person_id)
              and (boss_private.engage_current_household_member(m.id)).id is not null
          )
      ), '[]'::jsonb)
    ) into result from scope s;

  if result is null then
    raise exception 'Family money status unavailable' using errcode = 'PT403';
  end if;
  return result;
end $$;

create function public.boss_family_money_status(p_household_id uuid default null)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.family_money_status(p_household_id)
$$;

revoke all on function boss_private.family_money_status(uuid), public.boss_family_money_status(uuid)
  from public, anon, authenticated, service_role, boss_payment_worker;
grant execute on function boss_private.family_money_status(uuid), public.boss_family_money_status(uuid)
  to authenticated;
