-- A person's optional Discounts ranking origin. Direct access is closed and
-- membership/household authorization never shares one person's address.
create table boss_private.discounts_home_addresses (
  person_id uuid primary key references public.people(id),
  street text not null check (length(btrim(street)) between 1 and 160 and street !~ '[[:cntrl:]<>]'),
  city text not null check (length(btrim(city)) between 1 and 100 and city !~ '[[:cntrl:]<>]'),
  state text not null check (state ~ '^[A-Z]{2}$'),
  zip text not null check (zip ~ '^[0-9]{5}(-[0-9]{4})?$')
);
alter table boss_private.discounts_home_addresses enable row level security;
revoke all on boss_private.discounts_home_addresses from public, anon, authenticated, service_role, boss_payment_worker;

create function boss_private.discounts_home_address(p_action text, p_address jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid;
  can_save boolean;
  address jsonb;
begin
  perform boss_private.require_live_auth();
  actor := boss_private.current_person_id();
  if actor is null or not boss_private.rails_actor_current(actor) then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;

  select exists (
    select 1 from public.discount_memberships m
    join public.discount_member_sources s on s.membership_id = m.id
    where (m.person_id = actor or m.household_id in (
      select h.household_id from public.household_memberships h
      where h.person_id = actor and h.status = 'active'
    ))
    and boss_private.discount_subject(actor, m.subject_type, m.subject_id)
    and boss_private.discount_source_valid(s.id)
  ) into can_save;

  if p_action = 'save' and can_save then
    if jsonb_typeof(p_address) is distinct from 'object'
      or jsonb_typeof(p_address->'street') is distinct from 'string'
      or jsonb_typeof(p_address->'city') is distinct from 'string'
      or jsonb_typeof(p_address->'state') is distinct from 'string'
      or jsonb_typeof(p_address->'zip') is distinct from 'string'
      or (p_address - array['street','city','state','zip']) <> '{}'::jsonb then
      raise exception 'Invalid home address' using errcode = 'PT422';
    end if;
    insert into boss_private.discounts_home_addresses(person_id, street, city, state, zip)
    values (actor, btrim(p_address->>'street'), btrim(p_address->>'city'),
      btrim(p_address->>'state'), btrim(p_address->>'zip'))
    on conflict (person_id) do update set street = excluded.street, city = excluded.city,
      state = excluded.state, zip = excluded.zip;
  elsif p_action = 'remove' and p_address is null then
    delete from boss_private.discounts_home_addresses where person_id = actor;
  elsif p_action is distinct from 'read' or p_address is not null then
    raise exception 'Home address action denied' using errcode = 'PT403';
  end if;

  select jsonb_build_object('street', a.street, 'city', a.city, 'state', a.state, 'zip', a.zip)
    into address from boss_private.discounts_home_addresses a where a.person_id = actor;
  return jsonb_build_object('can_save', can_save, 'address', address);
end
$$;

create function public.boss_discounts_home_address(p_action text, p_address jsonb default null)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.discounts_home_address(p_action, p_address)
$$;

revoke all on function boss_private.discounts_home_address(text,jsonb),
  public.boss_discounts_home_address(text,jsonb)
  from public, anon, authenticated, service_role, boss_payment_worker;
grant execute on function boss_private.discounts_home_address(text,jsonb),
  public.boss_discounts_home_address(text,jsonb) to authenticated;
