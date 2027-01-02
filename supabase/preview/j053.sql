-- Platform Synthetic only. This isolated journal never contributes to raised totals.
create table boss_private.j053_gifts (
  request_id uuid primary key,
  receipt uuid unique not null default gen_random_uuid(),
  amount_minor integer not null check (amount_minor between 1 and 1000000),
  simulated_at timestamptz not null default clock_timestamp(),
  reversed_at timestamptz
);
alter table boss_private.j053_gifts enable row level security;
revoke all on boss_private.j053_gifts from public, anon, authenticated, service_role;

create function boss_private.j053_record(p_request uuid, p_amount integer, p_action text)
returns jsonb language plpgsql set search_path='' as $$
declare gift boss_private.j053_gifts;
begin
  if p_request is null or p_amount is null or p_amount not between 1 and 1000000
    or p_action is null or p_action not in ('confirm','reverse') then
    raise exception 'Check the test gift' using errcode='PT422';
  end if;
  if p_action='confirm' then
    insert into boss_private.j053_gifts(request_id,amount_minor) values(p_request,p_amount)
      on conflict (request_id) do nothing;
  end if;
  select * into gift from boss_private.j053_gifts where request_id=p_request for update;
  if gift.amount_minor is distinct from p_amount then
    raise exception 'Test gift does not match' using errcode='PT409';
  end if;
  if p_action='reverse' and gift.reversed_at is null then
    update boss_private.j053_gifts set reversed_at=clock_timestamp()
      where request_id=p_request returning * into gift;
  end if;
  return jsonb_build_object('mode','test','currency','USD','receipt',gift.receipt,
    'amount_minor',gift.amount_minor,'status',case when gift.reversed_at is null then 'simulated' else 'reversed' end);
end $$;
revoke all on function boss_private.j053_record(uuid,integer,text) from public, anon, authenticated, service_role;

create function boss_private.j053_support(p_request uuid,p_amount integer,p_action text,p_mode text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if p_mode is distinct from 'test' or auth.uid() is distinct from '52737581-1a10-464c-99a0-11d5e360afd9'::uuid
    or auth.jwt()->>'iss' is distinct from 'https://cfgezlchrknnmpluipjj.supabase.co/auth/v1'
    or auth.jwt()->>'role' is distinct from 'authenticated' then
    raise exception 'Synthetic supporter required' using errcode='PT403';
  end if;
  perform boss_private.games_require_live_auth();
  if not exists (select 1 from public.user_accounts a join auth.users u on u.id=a.auth_user_id
    where u.id=auth.uid() and u.email='guardian@pr100-preview.example.invalid'
    and a.account_status='active' and boss_private.rails_actor_current(a.person_id)) then
    raise exception 'Inactive test account' using errcode='PT403';
  end if;
  return boss_private.j053_record(p_request,p_amount,p_action);
end $$;
create function public.boss_j053_support(p_request uuid,p_amount integer,p_action text,p_mode text)
returns jsonb language sql security invoker set search_path='' as $$
  select boss_private.j053_support(p_request,p_amount,p_action,p_mode)
$$;
revoke all on function public.boss_j053_support(uuid,integer,text,text), boss_private.j053_support(uuid,integer,text,text)
  from public, anon, service_role;
grant execute on function public.boss_j053_support(uuid,integer,text,text), boss_private.j053_support(uuid,integer,text,text)
  to authenticated;
