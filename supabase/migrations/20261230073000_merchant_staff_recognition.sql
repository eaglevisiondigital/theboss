-- TEST only. Keep the existing read permissions, portal and redemption settings.
create or replace function boss_private.merchant_read(query jsonb default '{}') returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  result jsonb;
  method jsonb;
  merchant_id_in_scope uuid;
  location_id_in_scope uuid;
  staff_page integer := 1;
  page_size constant integer := 25;
  recognition jsonb;
begin
  if query ? 'staff_page' then
    if query->>'mode' is distinct from 'portal' or query->>'merchant_id' is null
      or jsonb_typeof(query->'staff_page') <> 'number'
      or query->>'staff_page' !~ '^[1-9][0-9]{0,5}$' then
      raise exception 'Invalid staff page' using errcode = 'PT422';
    end if;
    staff_page := (query->>'staff_page')::integer;
  end if;

  result := boss_private.merchant_read_phase8a(query - 'staff_page');
  if result->>'mode' is distinct from 'portal' or result->'merchant'->>'id' is null then
    return result;
  end if;
  merchant_id_in_scope := (result->'merchant'->>'id')::uuid;
  location_id_in_scope := (query->>'location_id')::uuid;

  if result->'can_manage' = 'true'::jsonb then
    select jsonb_strip_nulls(jsonb_build_object('kind', config.method, 'code', config.code)) into method
    from boss_private.merchant_redemption_methods config
    where config.merchant_id = merchant_id_in_scope
      and boss_private.merchant_can(boss_private.current_person_id(), 'merchants.manage', config.merchant_id);

    if method is not null then
      result := result || jsonb_build_object('redemption_method', method);
    end if;
  end if;

  if exists (select 1 from public.merchants where id = merchant_id_in_scope and controlled)
    and boss_private.merchant_can(boss_private.current_person_id(), 'merchant_redemptions.view',
      merchant_id_in_scope, location_id_in_scope) then
    -- One row per confirmed intent. Count before paging, independently of recent history.
    with totals as (
      select r.clerk_id, count(*) as confirmed
      from public.merchant_redemptions r
      where r.merchant_id = merchant_id_in_scope
        and (location_id_in_scope is null or r.location_id = location_id_in_scope)
        and not exists (select 1 from public.merchant_redemption_corrections c where c.redemption_id = r.id)
      group by r.clerk_id
    ), named as (
      select t.clerk_id, t.confirmed,
        case when length(btrim(p.display_name)) between 1 and 120
          -- Match the portal's blank-name check even with PostgreSQL's C locale.
          and p.display_name ~ U&'[^[:space:]\00a0\1680\2000-\200a\2028\2029\202f\205f\3000\feff]'
          and p.display_name !~ U&'[[:cntrl:]<>@\0080-\009f]' and p.display_name !~ '([0-9][^0-9]*){7}'
          then btrim(p.display_name) else 'Staff member' end as name
      from totals t join public.people p on p.id = t.clerk_id
    ), ranked as (
      select name, confirmed, row_number() over (order by confirmed desc, lower(name), clerk_id) as position
      from named
    )
    select jsonb_build_object(
      'page', staff_page,
      'has_more', count(*) > page_size,
      'rows', coalesce(jsonb_agg(jsonb_build_object('name', name, 'confirmed', confirmed) order by position)
        filter (where position <= staff_page * page_size), '[]'::jsonb)
    ) into recognition
    from ranked
    where position between (staff_page - 1) * page_size + 1 and staff_page * page_size + 1;

    result := result || jsonb_build_object('can_view_staff_recognition', true, 'staff_recognition', recognition);
  end if;
  return result;
end
$$;
