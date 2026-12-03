-- Resolve purchased geography from active, caller-owned membership sources.
-- An explicit team narrows coverage to that team's original campaign attribution.
create function boss_private.discounts_scope_source(p_actor uuid, p_market uuid, p_team uuid)
returns uuid language sql volatile security definer set search_path = '' as $$
  select s.id
  from public.merchant_markets market
  join public.discount_memberships m on m.country = market.country
  join public.discount_member_sources s on s.membership_id = m.id
  left join public.fundraising_fundraisers f on f.id = s.fundraiser_id
    and f.campaign_id = s.campaign_id and f.organization_id = s.organization_id
  where market.id = p_market and market.status = 'active'
    and (m.person_id = p_actor or m.household_id in (
      select h.household_id from public.household_memberships h
      where h.person_id = p_actor and h.status = 'active'
    ))
    and boss_private.discount_subject(p_actor, m.subject_type, m.subject_id)
    and boss_private.discount_source_valid(s.id)
    and (p_team is null or (f.team_id = p_team and boss_private.engage_team_viewer(p_actor, p_team)))
    and (s.tier = 'nationwide' or (s.tier = 'state' and m.region = market.region)
      or (s.tier = 'local' and m.region = market.region and m.market = market.market))
  order by boss_private.discount_tier_rank(s.tier) desc, s.ends_at desc, s.id
  limit 1
$$;

create function boss_private.discounts_member_offers(query jsonb, p_team uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid;
  market uuid;
  data jsonb;
  markets jsonb;
  covered boolean;
begin
  perform boss_private.require_live_auth();
  actor := boss_private.current_person_id();
  if actor is null or not boss_private.rails_actor_current(actor)
    or (p_team is not null and not boss_private.engage_team_viewer(actor, p_team)) then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  if query->>'mode' is distinct from 'consumer' then
    raise exception 'Expected consumer discovery' using errcode = 'PT422';
  end if;

  market := boss_private.athlete_uuid(query, 'market_id');
  covered := boss_private.discounts_scope_source(actor, market, p_team) is not null;
  data := boss_private.merchant_read(case when covered then query else query - 'market_id' end);
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'market', m.market,
    'region', m.region, 'country', m.country) order by m.id), '[]'::jsonb) into markets
  from (
    select g.* from public.merchant_markets g
    where g.status = 'active'
      and (not query ? 'market_after' or g.id > (query->>'market_after')::uuid)
      and (coalesce(query->>'market_search', '') = '' or lower(g.market) like lower(query->>'market_search') || '%')
      and boss_private.discounts_scope_source(actor, g.id, p_team) is not null
    order by g.id
    limit 50
  ) m;

  data := data || jsonb_build_object('markets', markets);
  if market is not null and not covered then
    data := data || jsonb_build_object('availability', 'outside_membership_coverage');
  end if;
  if p_team is not null then
    data := data - 'history';
  end if;
  return data;
end
$$;

create function public.boss_discounts_member_offers(query jsonb, p_team uuid default null)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.discounts_member_offers(query, p_team)
$$;

revoke all on function boss_private.discounts_scope_source(uuid,uuid,uuid),
  boss_private.discounts_member_offers(jsonb,uuid), public.boss_discounts_member_offers(jsonb,uuid)
  from public, anon, authenticated, service_role, boss_payment_worker;
grant execute on function boss_private.discounts_member_offers(jsonb,uuid), public.boss_discounts_member_offers(jsonb,uuid)
  to authenticated;

-- Reuse the public-directory ranking and apply the exact coverage predicate
-- before nearest-per-merchant reduction and the 30-row cap.
do $migration$
declare
  definition text := pg_get_functiondef('boss_private.discounts_discover(text,uuid,text,double precision,double precision)'::regprocedure);
  signature constant text := 'boss_private.discounts_discover(browse_scope text, anchor_market uuid, home_city text, search_latitude double precision, search_longitude double precision)';
  actor_check constant text := 'if actor is null or not boss_private.rails_actor_current(actor) then';
  location_check constant text := 'where l.status = ''active'' and case browse_scope';
begin
  if strpos(definition, signature) = 0 or strpos(definition, actor_check) = 0
      or strpos(definition, location_check) = 0 then
    raise exception 'Expected Discounts discovery definition';
  end if;
  definition := replace(definition, signature,
    'boss_private.discounts_discover_member(browse_scope text, anchor_market uuid, home_city text, search_latitude double precision, search_longitude double precision, p_team uuid)');
  definition := replace(definition, actor_check,
    'if actor is null or not boss_private.rails_actor_current(actor) or (p_team is not null and not boss_private.engage_team_viewer(actor, p_team)) then');
  definition := replace(definition, location_check,
    'where l.status = ''active'' and boss_private.discounts_scope_source(actor, g.id, p_team) is not null and case browse_scope');
  execute definition;
end
$migration$;

create function public.boss_discounts_member_discover(
  browse_scope text, anchor_market uuid default null, home_city text default null,
  search_latitude double precision default null, search_longitude double precision default null,
  p_team uuid default null
) returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.discounts_discover_member(
    browse_scope, anchor_market, home_city, search_latitude, search_longitude, p_team)
$$;

revoke all on function boss_private.discounts_discover_member(text,uuid,text,double precision,double precision,uuid),
  public.boss_discounts_member_discover(text,uuid,text,double precision,double precision,uuid)
  from public, anon, authenticated, service_role, boss_payment_worker;
grant execute on function boss_private.discounts_discover_member(text,uuid,text,double precision,double precision,uuid),
  public.boss_discounts_member_discover(text,uuid,text,double precision,double precision,uuid)
  to authenticated;
