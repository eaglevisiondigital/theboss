-- Private preferences for the Partner discovery categories already in the app.
create table boss_private.partner_customer_favorites (
  person_id uuid not null references public.people(id),
  category text not null check (category in ('national', 'travel', 'gift_card')),
  saved_at timestamptz not null default clock_timestamp(),
  removed_at timestamptz,
  primary key (person_id, category)
);
alter table boss_private.partner_customer_favorites enable row level security;
revoke all on boss_private.partner_customer_favorites from public, anon, authenticated, service_role, boss_payment_worker;

create function boss_private.customer_partner_library(p_query jsonb, p_mutating boolean)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  actor uuid;
  category_key text := p_query->>'category';
  requested_saved boolean;
begin
  perform boss_private.require_live_auth();
  actor := boss_private.current_person_id();
  if actor is null or not boss_private.rails_actor_current(actor) then
    raise exception 'Access denied' using errcode='PT403';
  end if;

  perform boss_private.partner_keys(p_query, case when p_mutating then array['action','category','saved'] else array['mode'] end);
  if p_mutating then
    if category_key is null or category_key not in ('national','travel','gift_card')
       or jsonb_typeof(p_query->'saved') is distinct from 'boolean' then
      raise exception 'Invalid Partner favorite' using errcode='PT422';
    end if;
    requested_saved := (p_query->>'saved')::boolean;
    perform pg_advisory_xact_lock(hashtextextended('partner-library:' || actor::text || ':' || category_key, 0));
    if requested_saved then
      insert into boss_private.partner_customer_favorites(person_id,category)
      values (actor,category_key)
      on conflict (person_id,category) do update
      set saved_at=excluded.saved_at, removed_at=null
      where partner_customer_favorites.removed_at is not null;
    else
      update boss_private.partner_customer_favorites
      set removed_at=clock_timestamp()
      where person_id=actor and category=category_key and removed_at is null;
    end if;
  end if;

  return jsonb_build_object('saved_history', coalesce(
    (select jsonb_agg(jsonb_build_object('category', c.category, 'saved_at', c.saved_at, 'saved', c.removed_at is null)
                      order by c.saved_at desc, c.category)
     from boss_private.partner_customer_favorites c where c.person_id=actor),
    '[]'::jsonb));
end;
$$;
revoke all on function boss_private.customer_partner_library(jsonb,boolean) from public,anon,authenticated,service_role,boss_payment_worker;
grant execute on function boss_private.customer_partner_library(jsonb,boolean) to authenticated;

create or replace function public.boss_partners_read(query jsonb default '{}')
returns jsonb language sql volatile security invoker set search_path='' as $$
  select case when query->>'mode'='customer_library' then boss_private.customer_partner_library(query,false)
              else boss_private.partner_read(query) end
$$;

create or replace function public.boss_partners_mutate(command jsonb)
returns jsonb language sql volatile security invoker set search_path='' as $$
  select case when command->>'action'='customer_library.set' then boss_private.customer_partner_library(command,true)
              else boss_private.partner_mutate(command) end
$$;
