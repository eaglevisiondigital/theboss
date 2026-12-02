-- Merchant-owned offer mechanisms are separate from the scoped BOSS eligibility proof.
create function boss_private.merchant_redemption_method_valid(method text, code text) returns boolean
language sql immutable set search_path = '' as $$
  select case when method = 'honor' then code is null
    when code is null or length(code) not between 1 and 32 then false
    when method = 'text' then code collate "C" !~ '[^A-Za-z]'
    when method = 'numeric' then code collate "C" !~ '[^0-9]'
    when method = 'mixed' then code collate "C" !~ '[^A-Za-z0-9]'
      and code collate "C" ~ '[A-Za-z]' and code collate "C" ~ '[0-9]'
    else false
  end
$$;
revoke execute on function boss_private.merchant_redemption_method_valid(text,text)
  from public, anon, authenticated, service_role, boss_payment_worker;

create table boss_private.merchant_redemption_methods (
  merchant_id uuid primary key references public.merchants(id),
  method text not null,
  code text,
  constraint merchant_redemption_method_contract check (boss_private.merchant_redemption_method_valid(method, code))
);
alter table boss_private.merchant_redemption_methods enable row level security;
revoke all on table boss_private.merchant_redemption_methods from public, anon, authenticated, service_role, boss_payment_worker;

alter function boss_private.merchant_command_keys(text) rename to merchant_command_keys_phase8a;
alter function boss_private.merchant_operate(uuid,text,jsonb,uuid) rename to merchant_operate_phase8a;
alter function boss_private.merchant_read(jsonb) rename to merchant_read_phase8a;
alter function boss_private.merchant_mutate(jsonb) rename to merchant_mutate_phase8a;
revoke execute on function boss_private.merchant_command_keys_phase8a(text),
  boss_private.merchant_operate_phase8a(uuid,text,jsonb,uuid),
  boss_private.merchant_read_phase8a(jsonb), boss_private.merchant_mutate_phase8a(jsonb)
  from public, anon, authenticated, service_role, boss_payment_worker;

create function boss_private.merchant_command_keys(action text) returns text[]
language sql immutable set search_path = '' as $$
  select case when action = 'merchant.edit'
    then boss_private.merchant_command_keys_phase8a(action) || array['redemption_method', 'redemption_code']
    else boss_private.merchant_command_keys_phase8a(action)
  end
$$;

create function boss_private.merchant_operate(actor uuid, action text, i jsonb, request uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  result jsonb;
  method text := i->>'redemption_method';
  code text := i->>'redemption_code';
begin
  -- The existing merchant.edit operation verifies company authority and version
  -- under the merchant fence. Its audit and receipt contain no submitted code.
  result := boss_private.merchant_operate_phase8a(actor, action, i, request);
  if action = 'merchant.edit' and (i ? 'redemption_method' or i ? 'redemption_code') then
    if jsonb_typeof(i->'redemption_method') is distinct from 'string'
      or (method = 'honor' and i ? 'redemption_code')
      or (method <> 'honor' and jsonb_typeof(i->'redemption_code') is distinct from 'string')
      or not boss_private.merchant_redemption_method_valid(method, code)
    then
      raise exception 'Valid merchant redemption method required' using errcode = 'PT422';
    end if;
    insert into boss_private.merchant_redemption_methods(merchant_id, method, code)
    values ((result->>'merchant_id')::uuid, method, code)
    on conflict (merchant_id) do update set method = excluded.method, code = excluded.code;
  end if;
  return result;
end
$$;

create function boss_private.merchant_read(query jsonb default '{}') returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  result jsonb;
  method jsonb;
begin
  result := boss_private.merchant_read_phase8a(query);
  if result->>'mode' = 'portal' and result->'can_manage' = 'true'::jsonb then
    select jsonb_strip_nulls(jsonb_build_object('kind', config.method, 'code', config.code)) into method
    from boss_private.merchant_redemption_methods config
    where config.merchant_id = (result->'merchant'->>'id')::uuid
      and boss_private.merchant_can(boss_private.current_person_id(), 'merchants.manage', config.merchant_id);

    if method is not null then
      return result || jsonb_build_object('redemption_method', method);
    end if;
  end if;
  return result;
end
$$;

create function boss_private.merchant_mutate(command jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  result jsonb;
  method jsonb;
  now_at timestamptz;
begin
  result := boss_private.merchant_mutate_phase8a(command);
  if command->>'action' = 'intent.create' then
    -- The original command validates live identity, exact scope and eligibility
    -- under the existing fences. Recheck the current use window on replay. The
    -- short code is attached to this response after the canonical receipt is saved.
    now_at := clock_timestamp();
    select jsonb_strip_nulls(jsonb_build_object('kind', config.method, 'code', config.code)) into method
    from boss_private.merchant_redemption_intents intent
    join boss_private.merchant_redemption_methods config on config.merchant_id = intent.merchant_id
    join public.merchant_offer_families family on family.id = intent.family_id
    where intent.id = (result->>'intent_id')::uuid
      and intent.person_id = boss_private.current_person_id()
      and intent.expires_at > now_at
      and intent.window_key = boss_private.merchant_window(family, now_at)
      and (family.usage_limit is null
        or boss_private.merchant_usage(intent.person_id, family.id, intent.window_key) < family.usage_limit);

    if method is not null then
      return result || jsonb_build_object('redemption_method', method);
    end if;
  end if;
  return result;
end
$$;

revoke execute on function boss_private.merchant_command_keys(text),
  boss_private.merchant_operate(uuid,text,jsonb,uuid), boss_private.merchant_read(jsonb), boss_private.merchant_mutate(jsonb)
  from public, anon, authenticated, service_role, boss_payment_worker;
grant execute on function boss_private.merchant_read(jsonb), boss_private.merchant_mutate(jsonb) to authenticated;

create or replace function public.boss_merchants_read(query jsonb default '{}') returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select boss_private.merchant_read(query)
$$;

create or replace function public.boss_merchants_mutate(command jsonb) returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select boss_private.merchant_mutate(command)
$$;
