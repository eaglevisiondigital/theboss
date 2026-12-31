-- Synthetic merchant intake only. Never return submitted images, contact
-- details or the person identifier. No role or authorization transition.
create function boss_private.my_discount_submissions() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid;
begin
  perform boss_private.require_live_auth();
  actor := boss_private.current_person_id();
  if actor is null or boss_private.rails_actor_current(actor) is not true then
    raise exception 'Sign in required' using errcode = 'PT403';
  end if;
  return (
    select coalesce(jsonb_agg(row_data order by created_at desc, id desc), '[]'::jsonb)
    from (
      select id, created_at, jsonb_build_object(
        'id', id, 'created', created_at, 'status', status,
        'business', submission->>'name', 'location', submission->>'location_name',
        'market', submission->>'market', 'offer', submission->>'description'
      ) as row_data
      from boss_private.merchant_discount_intake
      where person_id = actor
      order by created_at desc, id desc limit 10
    ) recent
  );
end
$$;

create function public.boss_my_discount_submissions() returns jsonb
language sql security invoker set search_path = '' as $$
  select boss_private.my_discount_submissions()
$$;

revoke all on function public.boss_my_discount_submissions(), boss_private.my_discount_submissions()
  from public, anon, authenticated, service_role, boss_payment_worker, boss_discounts_push_worker;
grant execute on function public.boss_my_discount_submissions(), boss_private.my_discount_submissions()
  to authenticated;
