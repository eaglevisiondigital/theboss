-- Browse range affects merchant discovery only. Offer access still uses the
-- existing exact market, source validity and location checks.
create table boss_private.discounts_location_coordinates (
  location_id uuid primary key references public.merchant_locations(id),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180)
);
alter table boss_private.discounts_location_coordinates enable row level security;
revoke all on boss_private.discounts_location_coordinates from public, anon, authenticated, service_role, boss_payment_worker;

create function boss_private.discounts_save_location(
  merchant uuid, location uuid, latitude double precision, longitude double precision
) returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid;
begin
  perform boss_private.require_live_auth();
  actor := boss_private.current_person_id();
  perform boss_private.merchant_fence(actor, merchant);
  perform boss_private.merchant_require(actor, 'merchant_locations.manage', merchant, location);
  if merchant is null or location is null or
    (latitude between -90 and 90 and longitude between -180 and 180) is not true then
    raise exception 'A valid location and coordinate pair are required' using errcode = 'PT422';
  end if;

  insert into boss_private.discounts_location_coordinates as c (location_id, latitude, longitude)
  values (location, latitude, longitude)
  on conflict (location_id) do update
    set latitude = excluded.latitude, longitude = excluded.longitude
    where (c.latitude, c.longitude) is distinct from (excluded.latitude, excluded.longitude);
  if found then
    perform boss_private.merchant_audit(actor, merchant, 'location.coordinates', location, gen_random_uuid());
  end if;
end
$$;

create function boss_private.discounts_discover(
  browse_scope text, anchor_market uuid, home_city text,
  search_latitude double precision, search_longitude double precision
) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  actor uuid;
  origin public.merchant_markets;
begin
  perform boss_private.require_live_auth();
  actor := boss_private.current_person_id();
  if actor is null or not boss_private.rails_actor_current(actor) then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  if browse_scope is null or browse_scope not in ('local','metro','statewide','nationwide','nearby','favorites')
    or home_city is not null and (length(btrim(home_city)) not between 1 and 100 or home_city ~ '[<>[:cntrl:]]')
    or browse_scope = 'nearby' and
      (search_latitude between -90 and 90 and search_longitude between -180 and 180) is not true
    or browse_scope <> 'nearby' and num_nonnulls(search_latitude, search_longitude) <> 0 then
    raise exception 'Invalid discovery filters' using errcode = 'PT422';
  end if;

  if browse_scope in ('local','metro','statewide','nationwide') then
    select * into origin from public.merchant_markets where id = anchor_market and status = 'active';
    if not found or browse_scope = 'local' and home_city is null then return '[]'::jsonb; end if;
  end if;

  return (
    with candidates as (
      select m.id as merchant_id, m.name as merchant_name, l.id as location_id, l.name as location_name,
        l.address, l.city, l.postal_code, g.id as market_id, g.region, g.country,
        f.merchant_id is not null as favorite,
        case when browse_scope = 'nearby' then
          12742 * asin(sqrt(least(1::double precision,
            sin(radians(c.latitude - search_latitude) / 2)^2 +
            cos(radians(search_latitude)) * cos(radians(c.latitude)) *
            sin(radians(c.longitude - search_longitude) / 2)^2)))
        end as distance_km
      from public.merchant_locations l
      join public.merchants m on m.id = l.merchant_id and m.status = 'active'
      join public.merchant_markets g on g.id = l.market_id and g.status = 'active'
      left join public.merchant_favorites f on f.person_id = actor and f.merchant_id = m.id
      left join boss_private.discounts_location_coordinates c on browse_scope = 'nearby' and c.location_id = l.id
      where l.status = 'active' and case browse_scope
        when 'local' then g.id = origin.id and lower(l.city) = lower(btrim(home_city))
        when 'metro' then g.id = origin.id
        when 'statewide' then (g.country, g.region) = (origin.country, origin.region)
        when 'nationwide' then g.country = origin.country
        when 'nearby' then c.location_id is not null
        when 'favorites' then f.merchant_id is not null
        else false
      end
    ), distinct_merchants as (
      select distinct on (merchant_id) *
      from candidates
      order by merchant_id, distance_km nulls last, location_id
    ), bounded as (
      select * from distinct_merchants
      order by distance_km nulls last, merchant_name, merchant_id
      limit 30
    )
    select coalesce(jsonb_agg(to_jsonb(b) order by b.distance_km nulls last, b.merchant_name, b.merchant_id), '[]')
    from bounded b
  );
end
$$;

create function public.boss_discounts_save_location(
  merchant uuid, location uuid, latitude double precision, longitude double precision
) returns void language sql volatile security invoker set search_path = '' as $$
  select boss_private.discounts_save_location(merchant, location, latitude, longitude)
$$;
create function public.boss_discounts_discover(
  browse_scope text, anchor_market uuid default null, home_city text default null,
  search_latitude double precision default null, search_longitude double precision default null
) returns jsonb language sql stable security invoker set search_path = '' as $$
  select boss_private.discounts_discover(browse_scope, anchor_market, home_city, search_latitude, search_longitude)
$$;
revoke all on function
  boss_private.discounts_save_location(uuid,uuid,double precision,double precision),
  public.boss_discounts_save_location(uuid,uuid,double precision,double precision),
  boss_private.discounts_discover(text,uuid,text,double precision,double precision),
  public.boss_discounts_discover(text,uuid,text,double precision,double precision)
from public, anon, authenticated, service_role, boss_payment_worker;
grant execute on function
  boss_private.discounts_save_location(uuid,uuid,double precision,double precision),
  public.boss_discounts_save_location(uuid,uuid,double precision,double precision),
  boss_private.discounts_discover(text,uuid,text,double precision,double precision),
  public.boss_discounts_discover(text,uuid,text,double precision,double precision)
to authenticated;
