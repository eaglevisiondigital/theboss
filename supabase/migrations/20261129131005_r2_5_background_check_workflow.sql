-- Record an organization's provider outcome and enforce its requirements at
-- the existing coach membership, role assignment and volunteer write paths.
create table boss_private.engage_check_policies (
  organization_id uuid not null references public.organizations(id),
  scope_id uuid not null,
  kind text not null check (kind in ('coach', 'volunteer')),
  provider text not null check (length(btrim(provider)) between 1 and 120),
  primary key (organization_id, kind, scope_id)
);

create table boss_private.engage_check_outcomes (
  organization_id uuid not null references public.organizations(id),
  person_id uuid not null references public.people(id),
  kind text not null check (kind in ('coach', 'volunteer')),
  provider text not null check (length(btrim(provider)) between 1 and 120),
  status text not null check (status in ('pending', 'cleared', 'not_cleared', 'revoked')),
  recorded_by uuid not null references public.people(id),
  recorded_at timestamptz not null default clock_timestamp(),
  primary key (organization_id, person_id, kind, provider)
);

alter table boss_private.engage_check_policies enable row level security;
alter table boss_private.engage_check_outcomes enable row level security;
revoke all on boss_private.engage_check_policies, boss_private.engage_check_outcomes from public, anon, authenticated, service_role;

create function boss_private.engage_check_lock(p_org uuid) returns void
language sql volatile set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended('engage-check:' || p_org::text, 0));
$$;

create function boss_private.engage_check_cleared(p_org uuid, p_person uuid, p_kind text, p_provider text) returns boolean
language sql volatile security definer set search_path = '' as $$
  select exists (
    select 1 from boss_private.engage_check_outcomes
    where organization_id = p_org and person_id = p_person and kind = p_kind and provider = p_provider and status = 'cleared'
  );
$$;

create function boss_private.engage_check_provider(p_org uuid, p_kind text, p_scope uuid) returns text
language sql volatile security definer set search_path = '' as $$
  select provider from boss_private.engage_check_policies
  where organization_id = p_org and kind = p_kind and scope_id = p_scope;
$$;

create function boss_private.engage_check_role_gate() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  kind_key text := 'coach';
  check_scope uuid := new.organization_id;
  required_provider text;
begin
  if new.status <> 'active' or new.organization_id is null then return new; end if;
  if tg_table_name = 'team_memberships' then
    if new.membership_type not in ('coach', 'head_coach', 'assistant_coach') then return new; end if;
  elsif tg_table_name = 'role_assignments' then
    if not exists (select 1 from public.roles where id = new.role_id and key in ('head_coach', 'assistant_coach')) then
      return new;
    end if;
  else
    kind_key := 'volunteer';
    select role_id into check_scope from public.volunteer_shifts
    where organization_id = new.organization_id and id = new.shift_id for share;
  end if;

  perform boss_private.engage_check_lock(new.organization_id);
  required_provider := boss_private.engage_check_provider(new.organization_id, kind_key, check_scope);
  if required_provider is not null and not boss_private.engage_check_cleared(new.organization_id, new.person_id, kind_key, required_provider) then
    raise exception 'This role requires a cleared background check.' using errcode = 'PT403';
  end if;
  return new;
end;
$$;

create trigger engage_check_coaching_role_gate
before insert or update on public.role_assignments for each row execute function boss_private.engage_check_role_gate();
create trigger engage_check_coaching_membership_gate
before insert or update on public.team_memberships for each row execute function boss_private.engage_check_role_gate();
create trigger engage_check_volunteer_assignment_gate
before insert or update on public.volunteer_assignments for each row execute function boss_private.engage_check_role_gate();

create function boss_private.engage_check_active_holders(p_org uuid, p_kind text, p_scope uuid)
returns table (person_id uuid) language sql volatile security definer set search_path = '' as $$
  select a.person_id from public.role_assignments a join public.roles r on r.id = a.role_id
  where p_kind = 'coach' and a.organization_id = p_org and r.key in ('head_coach', 'assistant_coach')
    and a.status = 'active' and (a.ends_at is null or a.ends_at > clock_timestamp())
  union
  select m.person_id from public.team_memberships m
  where p_kind = 'coach' and m.organization_id = p_org and m.membership_type in ('coach', 'head_coach', 'assistant_coach')
    and m.status = 'active' and (m.ends_at is null or m.ends_at > clock_timestamp())
  union
  select a.person_id from public.volunteer_assignments a
  join public.volunteer_shifts s on s.organization_id = a.organization_id and s.id = a.shift_id
  where p_kind = 'volunteer' and a.organization_id = p_org and (p_scope is null or s.role_id = p_scope)
    and a.status = 'active' and s.status in ('open', 'closed') and s.end_at > clock_timestamp();
$$;

create function boss_private.engage_check_shift_gate() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  required_provider text;
begin
  perform boss_private.engage_check_lock(new.organization_id);
  required_provider := boss_private.engage_check_provider(new.organization_id, 'volunteer', new.role_id);
  if new.status in ('open', 'closed') and new.end_at > clock_timestamp() and required_provider is not null
    and exists (
      select 1 from public.volunteer_assignments a where a.shift_id = new.id and a.status = 'active'
        and not boss_private.engage_check_cleared(new.organization_id, a.person_id, 'volunteer', required_provider)
    ) then
    raise exception 'This shift has a volunteer whose check has not cleared.' using errcode = 'PT403';
  end if;
  return new;
end;
$$;

create trigger engage_check_volunteer_shift_gate before update of role_id, status, end_at
on public.volunteer_shifts for each row execute function boss_private.engage_check_shift_gate();

create function boss_private.engage_checks(p_command jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  org uuid := (p_command->>'organization_id')::uuid;
  op text := p_command->>'operation';
  kind_key text := p_command->>'kind';
  subject uuid := (p_command->>'person_id')::uuid;
  target_scope uuid := (p_command->>'scope_id')::uuid;
  new_status text := p_command->>'status';
  provider_name text := nullif(btrim(p_command->>'provider'), '');
  before_state jsonb;
  after_state jsonb;
begin
  perform boss_private.games_require_live_auth();
  if org is null or not exists (select 1 from public.organizations where id = org and status = 'active') then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  perform boss_private.admin_require_permission('organization.manage', org);

  if op = 'read' then
    return jsonb_build_object(
      'roles', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'label', name) order by name) from
        (select id, name from public.volunteer_role_definitions where organization_id = org and status = 'active' order by name, id limit 100) r), '[]'),
      'people', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'label', label) order by label) from (
        select p.id, coalesce(p.display_name, p.preferred_name, concat_ws(' ', p.first_name, p.last_name)) as label
        from public.people p where p.status = 'active' and (
          exists(select 1 from public.organization_memberships m where m.person_id = p.id and m.organization_id = org
            and m.status = 'active' and m.starts_at <= now() and (m.ends_at is null or m.ends_at > now()))
          or exists(select 1 from public.team_memberships m where m.person_id = p.id and m.organization_id = org
            and m.status = 'active' and m.starts_at <= now() and (m.ends_at is null or m.ends_at > now()))
        ) order by label, p.id limit 500
      ) p), '[]'),
      'policies', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'scope_id', scope_id, 'provider', provider) order by kind, scope_id)
        from boss_private.engage_check_policies where organization_id = org), '[]'),
      'outcomes', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'person_id', person_id, 'provider', provider, 'status', status) order by person_id, kind, provider)
        from boss_private.engage_check_outcomes where organization_id = org), '[]')
    );
  end if;

  if kind_key is null or kind_key not in ('coach', 'volunteer') then
    raise exception 'Invalid check type' using errcode = 'PT422';
  end if;
  perform boss_private.engage_check_lock(org);
  if op = 'policy.set' then
    if target_scope is null or (kind_key = 'coach' and target_scope <> org) or (kind_key = 'volunteer' and not exists (
      select 1 from public.volunteer_role_definitions where id = target_scope and organization_id = org and status = 'active'
    )) or length(provider_name) > 120 then
      raise exception 'Invalid policy' using errcode = 'PT422';
    end if;
    select jsonb_build_object('provider', provider) into before_state from boss_private.engage_check_policies
      where organization_id = org and kind = kind_key and scope_id = target_scope;
    if provider_name is null then
      delete from boss_private.engage_check_policies where organization_id = org and kind = kind_key and scope_id = target_scope;
    else
      if exists(select 1 from boss_private.engage_check_active_holders(org, kind_key, target_scope) h
        where not boss_private.engage_check_cleared(org, h.person_id, kind_key, provider_name)) then
        raise exception 'Clear checks for current role holders or end their assignments first.' using errcode = 'PT409';
      end if;
      insert into boss_private.engage_check_policies(organization_id, kind, scope_id, provider)
      values (org, kind_key, target_scope, provider_name)
      on conflict (organization_id, kind, scope_id) do update set provider = excluded.provider;
      after_state := jsonb_build_object('provider', provider_name);
    end if;
  elsif op = 'outcome.set' then
    if subject is null or provider_name is null or length(provider_name) > 120 or new_status is null or new_status not in ('pending', 'cleared', 'not_cleared', 'revoked')
      or subject = actor or not exists (select 1 from public.people where id = subject and status = 'active')
      or not (
        exists (select 1 from public.organization_memberships where organization_id = org and person_id = subject
          and status = 'active' and starts_at <= now() and (ends_at is null or ends_at > now()))
        or exists (select 1 from public.team_memberships where organization_id = org and person_id = subject
          and status = 'active' and starts_at <= now() and (ends_at is null or ends_at > now()))
      ) then
      raise exception 'Invalid check subject or outcome.' using errcode = 'PT422';
    end if;
    if new_status <> 'cleared' and exists(
      select 1 from boss_private.engage_check_policies policy
      cross join lateral boss_private.engage_check_active_holders(org, kind_key, policy.scope_id) h
      where policy.organization_id = org and policy.kind = kind_key and policy.provider = provider_name and h.person_id = subject
    ) then
      raise exception 'End the required role before changing clearance.' using errcode = 'PT409';
    end if;
    select jsonb_build_object('status', status) into before_state from boss_private.engage_check_outcomes
      where organization_id = org and kind = kind_key and person_id = subject and provider = provider_name;
    insert into boss_private.engage_check_outcomes (organization_id, person_id, kind, provider, status, recorded_by)
    values (org, subject, kind_key, provider_name, new_status, actor)
    on conflict (organization_id, person_id, kind, provider)
    do update set status = excluded.status, recorded_by = excluded.recorded_by, recorded_at = clock_timestamp();
    after_state := jsonb_build_object('status', new_status, 'provider', provider_name);
  else
    raise exception 'Invalid background check operation.' using errcode = 'PT422';
  end if;

  insert into public.audit_events (organization_id, actor_person_id, actor_auth_user_id, action, resource_type,
    resource_id, scope_type, scope_id, request_id, before_data, after_data)
  values (org, actor, auth.uid(), 'engage.check.' || op, 'engage_background_check',
    coalesce(subject, target_scope), 'organization', org, gen_random_uuid(), before_state, after_state);
  return jsonb_build_object('ok', true);
exception when invalid_text_representation then
  raise exception 'Invalid check fields.' using errcode = 'PT422';
end;
$$;

create function public.boss_engage_checks(p_command jsonb) returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select boss_private.engage_checks(p_command);
$$;

revoke all on function boss_private.engage_check_lock(uuid), boss_private.engage_check_cleared(uuid,uuid,text,text),
  boss_private.engage_check_provider(uuid,text,uuid), boss_private.engage_check_role_gate(),
  boss_private.engage_check_active_holders(uuid,text,uuid), boss_private.engage_check_shift_gate(),
  boss_private.engage_checks(jsonb), public.boss_engage_checks(jsonb) from public, anon, authenticated, service_role;
grant execute on function boss_private.engage_checks(jsonb), public.boss_engage_checks(jsonb) to authenticated;
