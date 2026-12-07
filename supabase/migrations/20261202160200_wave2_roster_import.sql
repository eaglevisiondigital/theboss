-- Decision #68. Only the roster review operation updates canonical assignments.
create table boss_private.roster_batches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  staged_by uuid not null references public.people(id),
  request_id uuid not null,
  input_hash bytea not null,
  created_at timestamptz not null default now(),
  unique (staged_by, request_id),
  unique (id, organization_id)
);

create table boss_private.roster_proposals (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null,
  organization_id uuid not null,
  unit_id uuid not null,
  team_id uuid not null,
  operation text not null check (operation in ('add', 'correct', 'transfer')),
  state text not null default 'pending' check (state in ('pending', 'approved', 'rejected')),
  source_membership_id uuid references public.team_memberships(id),
  source_fingerprint bytea,
  source_unit_id uuid references public.organization_units(id),
  import_reference text,
  identity_key text,
  display_name text,
  birth_date date,
  jersey_number text,
  position_label text,
  duplicate_detected boolean not null default false,
  reviewed_by uuid references public.people(id),
  review_request_id uuid,
  reviewed_at timestamptz,
  applied_membership_id uuid references public.team_memberships(id),
  created_at timestamptz not null default now(),
  foreign key (batch_id, organization_id) references boss_private.roster_batches(id, organization_id),
  foreign key (organization_id, unit_id) references public.organization_units(organization_id, id),
  foreign key (organization_id, team_id) references public.teams(organization_id, id),
  check ((operation = 'add') = (source_membership_id is null)),
  check ((source_membership_id is null) = (source_fingerprint is null and source_unit_id is null)),
  check ((operation = 'add') = (identity_key is not null)),
  check ((operation = 'add') = (display_name is not null)),
  check (operation <> 'add' or import_reference is not null),
  check ((state = 'pending') = (reviewed_by is null and reviewed_at is null and review_request_id is null)),
  check ((state = 'approved') = (applied_membership_id is not null)),
  unique (reviewed_by, review_request_id)
);
create index roster_batches_organization_idx on boss_private.roster_batches(organization_id);
create index roster_proposals_batch_idx on boss_private.roster_proposals(batch_id, organization_id);
create index roster_proposals_unit_idx on boss_private.roster_proposals(organization_id, unit_id);
create index roster_proposals_team_idx on boss_private.roster_proposals(organization_id, team_id, state, created_at desc, id);
create index roster_proposals_reference_idx on boss_private.roster_proposals(organization_id, import_reference) where operation = 'add';
create index roster_proposals_identity_idx on boss_private.roster_proposals(organization_id, identity_key, birth_date) where operation = 'add';
create unique index roster_proposals_approved_reference_idx on boss_private.roster_proposals(organization_id, import_reference)
  where operation = 'add' and state = 'approved';
create unique index roster_proposals_approved_identity_idx on boss_private.roster_proposals(organization_id, identity_key, birth_date)
  where operation = 'add' and state = 'approved';
create index roster_proposals_source_idx on boss_private.roster_proposals(source_membership_id);
create index roster_proposals_source_unit_idx on boss_private.roster_proposals(source_unit_id);
create index roster_proposals_applied_idx on boss_private.roster_proposals(applied_membership_id);

alter table boss_private.roster_batches enable row level security;
alter table boss_private.roster_proposals enable row level security;
revoke all on boss_private.roster_batches, boss_private.roster_proposals from public, anon, authenticated, service_role;

create function boss_private.roster_can_manage(p_organization uuid, p_unit uuid, p_team uuid)
returns boolean language sql stable security invoker set search_path = '' as $$
  select p_unit is not null
    and boss_private.has_permission('organization.members.manage', p_organization)
    and boss_private.has_permission('participant.profile.manage', p_organization, p_unit, p_team)
    and boss_private.has_permission('team.roster.manage', p_organization, p_unit, p_team)
$$;
revoke all on function boss_private.roster_can_manage(uuid,uuid,uuid) from public, anon, authenticated, service_role;

create function boss_private.roster_team(p_team uuid)
returns public.teams language plpgsql stable security invoker set search_path = '' as $$
declare v_team public.teams;
begin
  select * into v_team from public.teams t where t.id = p_team;
  if not found or not boss_private.roster_can_manage(v_team.organization_id, v_team.parent_unit_id, v_team.id) then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  return v_team;
end;
$$;
revoke all on function boss_private.roster_team(uuid) from public, anon, authenticated, service_role;

create function boss_private.roster_identity_key(p_name text)
returns text language sql immutable security invoker set search_path = '' as $$
  select lower(regexp_replace(btrim(p_name), '[[:space:]]+', ' ', 'g'))
$$;
revoke all on function boss_private.roster_identity_key(text) from public, anon, authenticated, service_role;

create function boss_private.roster_existing_identity(p_organization uuid, p_name_key text, p_birth_date date)
returns boolean language sql stable security invoker set search_path = '' as $$
  select exists (
    select 1
    from public.people p
    where boss_private.roster_identity_key(coalesce(p.display_name,
      nullif(concat_ws(' ',p.first_name,p.middle_name,p.last_name),''))) = p_name_key
    and (p_birth_date is null or p.date_of_birth is null or p.date_of_birth = p_birth_date)
    and (
      exists (select 1 from public.organization_memberships m where m.organization_id = p_organization and m.person_id = p.id)
      or exists (select 1 from public.team_memberships m where m.organization_id = p_organization and m.person_id = p.id)
    )
  )
$$;
revoke all on function boss_private.roster_existing_identity(uuid,text,date) from public, anon, authenticated, service_role;

create function boss_private.roster_assign_organization(p_org uuid, p_person uuid, p_actor uuid, p_request uuid, p_at timestamptz)
returns void language plpgsql security invoker set search_path = '' as $$
declare v_membership uuid;
begin
  -- Match the existing admin writer's organization lock ordering.
  perform 1 from public.organizations where id = p_org and status = 'active' for update;
  if not found then raise exception 'Access denied' using errcode = 'PT403'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('organization_membership:' || p_org::text,0));
  if exists (
    select 1 from public.organization_memberships m
    where m.organization_id = p_org and m.person_id = p_person and m.status = 'active'
    and m.starts_at <= transaction_timestamp() and (m.ends_at is null or m.ends_at > p_at)
  ) then return; end if;
  if exists (
    select 1 from public.organization_memberships m
    where m.organization_id = p_org and m.person_id = p_person
    and m.membership_type = 'member' and m.status = 'active' and m.starts_at > transaction_timestamp()
  ) then raise exception 'Assignment conflict' using errcode = 'PT409'; end if;
  insert into public.organization_memberships(organization_id,person_id,membership_type,starts_at)
    values (p_org,p_person,'member',transaction_timestamp()) returning id into v_membership;
  insert into public.audit_events(organization_id,actor_person_id,actor_auth_user_id,action,resource_type,resource_id,scope_type,scope_id,request_id)
    values(p_org,p_actor,auth.uid(),'organization_membership.add','organization_membership',v_membership,'organization',p_org,p_request);
end;
$$;
revoke all on function boss_private.roster_assign_organization(uuid,uuid,uuid,uuid,timestamptz) from public, anon, authenticated, service_role;

create function boss_private.roster_mutate(p_input jsonb, p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = '' set timezone = 'UTC' as $$
declare
  v_actor uuid := boss_private.require_admin_actor();
  v_operation text := p_input->>'operation';
  v_team public.teams;
  v_origin public.teams;
  v_batch boss_private.roster_batches;
  v_proposal boss_private.roster_proposals;
  v_source public.team_memberships;
  v_item jsonb;
  v_hash bytea;
  v_new_id uuid;
  v_person uuid;
  v_participant uuid;
  v_reference text;
  v_name_key text;
  v_birth_date date;
  v_state text;
  v_at timestamptz := clock_timestamp();
  v_format_at text;
begin
  if p_request_id is null or jsonb_typeof(p_input) is distinct from 'object'
    or pg_catalog.octet_length(p_input::text) > 48_000 or v_operation is null then
    raise exception 'Invalid roster request' using errcode = 'PT422';
  end if;
  -- A retry must serialize before loading its receipt or making any changes.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('roster-request:' || v_actor::text || ':' || p_request_id::text,0));

  if v_operation = 'review' then
    perform boss_private.admin_validate_input(p_input, array['operation','proposal_id','decision'], array['operation','proposal_id','decision']);
    v_state := p_input->>'decision';
    if v_state not in ('approved','rejected') then raise exception 'Invalid review decision' using errcode = 'PT422'; end if;
    select * into v_proposal from boss_private.roster_proposals where id = (p_input->>'proposal_id')::uuid for update;
    if not found then raise exception 'Access denied' using errcode = 'PT403'; end if;
    v_team := boss_private.roster_team(v_proposal.team_id);
    if v_team.parent_unit_id <> v_proposal.unit_id then raise exception 'Assignment changed' using errcode = 'PT409'; end if;
    if v_proposal.source_membership_id is not null then
      select * into strict v_source from public.team_memberships where id = v_proposal.source_membership_id;
      v_origin := boss_private.roster_team(v_source.team_id);
      if v_origin.parent_unit_id <> v_proposal.source_unit_id then raise exception 'Source assignment changed' using errcode = 'PT409'; end if;
    end if;
    if v_proposal.state <> 'pending' then
      if v_proposal.reviewed_by = v_actor and v_proposal.review_request_id = p_request_id and v_proposal.state = v_state then
        return jsonb_build_object('request_id',p_request_id,'resource_id',v_proposal.id,'state',v_state);
      end if;
      raise exception 'Proposal already reviewed' using errcode = 'PT409';
    end if;
    if exists (select 1 from boss_private.roster_batches b where b.staged_by = v_actor and b.request_id = p_request_id) then
      raise exception 'Request already used' using errcode = 'PT409';
    end if;

    if v_state = 'approved' then
      -- Approval is linearized at organization scale. Reimports into different
      -- teams cannot create two canonical identities for one incoming record.
      perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('roster-approval:' || v_team.organization_id::text,0));
      if v_proposal.operation = 'add' then
        if boss_private.enrollment_age_state(v_proposal.birth_date) = 'unknown' then
          raise exception 'Age information required' using errcode = 'PT422';
        end if;
        if exists (
          select 1 from boss_private.roster_proposals p
          where p.organization_id = v_team.organization_id and p.operation = 'add' and p.state = 'approved'
          and (p.import_reference = v_proposal.import_reference
            or (p.identity_key = v_proposal.identity_key and p.birth_date = v_proposal.birth_date))
        ) or boss_private.roster_existing_identity(v_team.organization_id,v_proposal.identity_key,v_proposal.birth_date) then
          raise exception 'Existing roster identity' using errcode = 'PT409';
        end if;
        insert into public.people(display_name,date_of_birth) values(v_proposal.display_name,v_proposal.birth_date) returning id into v_person;
        insert into public.participants(person_id,participant_type) values(v_person,'athlete') returning id into v_participant;
      else
        -- Corrections and transfers operate on the exact reviewed membership
        -- version. A stale proposal cannot overwrite a later staff change.
        select * into strict v_source from public.team_memberships where id = v_proposal.source_membership_id for update;
        if pg_catalog.sha256(pg_catalog.convert_to(to_jsonb(v_source)::text,'UTF8')) <> v_proposal.source_fingerprint
          or v_source.status <> 'active'
          or v_source.starts_at > v_at or (v_source.ends_at is not null and v_source.ends_at <= v_at) then
          raise exception 'Source assignment changed' using errcode = 'PT409';
        end if;
        v_person := v_source.person_id;
        v_participant := v_source.participant_id;
        if v_proposal.operation = 'transfer' and (
          select boss_private.enrollment_age_state(date_of_birth) from public.people where id = v_person
        ) = 'unknown' then
          raise exception 'Age information required' using errcode = 'PT422';
        end if;
      end if;

      if v_proposal.operation = 'correct' then
        perform boss_private.admin_mutate_command('team_membership.update',
          jsonb_build_object('id',v_source.id,'jersey_number',v_proposal.jersey_number,'position_label',v_proposal.position_label),v_actor,p_request_id);
        v_new_id := v_source.id;
      else
        perform boss_private.roster_assign_organization(v_team.organization_id,v_person,v_actor,p_request_id,v_at);
        v_format_at := to_char(v_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"');
        if v_proposal.operation = 'transfer' then
          perform boss_private.admin_mutate_command('team_membership.update',jsonb_build_object('id',v_source.id,'ends_at',v_format_at),v_actor,p_request_id);
        end if;
        v_new_id := (boss_private.admin_mutate_command('team_membership.add',jsonb_build_object(
          'team_id',v_team.id,'person_id',v_person,'participant_id',v_participant,
          'membership_type','athlete','starts_at',v_format_at,'jersey_number',v_proposal.jersey_number,
          'position_label',v_proposal.position_label),v_actor,p_request_id)->>'resource_id')::uuid;
      end if;
    end if;
    update boss_private.roster_proposals set state = v_state, reviewed_by = v_actor, reviewed_at = v_at,
      review_request_id = p_request_id, applied_membership_id = v_new_id where id = v_proposal.id;
    insert into public.audit_events(organization_id,actor_person_id,actor_auth_user_id,action,resource_type,resource_id,
      scope_type,scope_id,request_id,after_data)
      values(v_team.organization_id,v_actor,auth.uid(),'roster.proposal.' || v_state,'roster_proposal',v_proposal.id,
        'team',v_team.id,p_request_id,jsonb_build_object('operation',v_proposal.operation,'source_membership_id',v_source.id,'membership_id',v_new_id));
    return jsonb_build_object('request_id',p_request_id,'resource_id',v_proposal.id,'state',v_state);
  end if;

  if v_operation = 'import' then
    if exists (select 1 from jsonb_object_keys(p_input) k where k not in ('operation','team_id','rows'))
      or jsonb_typeof(p_input->'rows') is distinct from 'array' then
      raise exception 'Invalid roster batch' using errcode = 'PT422';
    end if;
    perform boss_private.admin_validate_input(p_input - 'rows',array['operation','team_id'],array['operation','team_id']);
    if jsonb_array_length(p_input->'rows') not between 1 and 100 then
      raise exception 'Invalid roster batch' using errcode = 'PT422';
    end if;
  elsif v_operation in ('correct','transfer') then
    perform boss_private.admin_validate_input(p_input,
      array['operation','team_id','source_membership_id','jersey_number','position_label'],array['operation','team_id','source_membership_id']);
  else
    raise exception 'Invalid roster operation' using errcode = 'PT422';
  end if;

  v_team := boss_private.roster_team((p_input->>'team_id')::uuid);
  if v_operation <> 'import' then
    select * into v_source from public.team_memberships where id = (p_input->>'source_membership_id')::uuid;
    if not found or v_source.membership_type <> 'athlete' or v_source.participant_id is null then
      raise exception 'Access denied' using errcode = 'PT403';
    end if;
    v_origin := boss_private.roster_team(v_source.team_id);
    if (v_operation = 'correct') is distinct from (v_origin.id = v_team.id) then
      raise exception 'Invalid assignment' using errcode = 'PT422';
    end if;
  end if;
  v_hash := pg_catalog.sha256(pg_catalog.convert_to(p_input::text,'UTF8'));
  select * into v_batch from boss_private.roster_batches b where b.staged_by = v_actor and b.request_id = p_request_id;
  if found then
    if v_batch.input_hash <> v_hash then raise exception 'Request already used' using errcode = 'PT409'; end if;
    return jsonb_build_object('request_id',p_request_id,'resource_id',v_batch.id,'state','staged');
  end if;
  if exists (select 1 from boss_private.roster_proposals where reviewed_by = v_actor and review_request_id = p_request_id) then
    raise exception 'Request already used' using errcode = 'PT409';
  end if;
  insert into boss_private.roster_batches(organization_id,staged_by,request_id,input_hash)
    values(v_team.organization_id,v_actor,p_request_id,v_hash) returning * into v_batch;

  if v_operation = 'import' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('roster-approval:' || v_team.organization_id::text,0));
    for v_item in select value from jsonb_array_elements(p_input->'rows') loop
      -- Only the contact designated as the guardian's may be staged and it is
      -- passed directly to the private imported-contact store.
      perform boss_private.admin_validate_input(v_item - 'guardian_email',
        array['reference','display_name','birth_date','jersey_number','position_label'],array['reference','display_name']);
      if v_item?'guardian_email' and jsonb_typeof(v_item->'guardian_email') not in ('string','null') then
        raise exception 'Invalid guardian email' using errcode = 'PT422';
      end if;
      if v_item->>'reference' !~ '^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$'
        or (v_item->>'birth_date' is not null and v_item->>'birth_date' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
        or length(v_item->>'jersey_number') > 30 or length(v_item->>'position_label') > 80 then
        raise exception 'Invalid roster row' using errcode = 'PT422';
      end if;
      v_reference := lower(v_item->>'reference');
      v_name_key := boss_private.roster_identity_key(v_item->>'display_name');
      v_birth_date := (v_item->>'birth_date')::date;
      if v_birth_date > current_date then raise exception 'Invalid birth date' using errcode = 'PT422'; end if;
      -- A stable source reference, matching known identity and current exact
      -- assignment can propose roster metadata changes. Name or DOB mismatch
      -- remains a potential duplicate for staff to resolve without rewriting identity.
      select m.* into v_source
      from boss_private.roster_proposals p
      join public.team_memberships m on m.id = p.applied_membership_id
      join public.people person on person.id = m.person_id and person.status = 'active'
      where p.organization_id = v_team.organization_id and p.operation = 'add' and p.state = 'approved'
        and p.import_reference = v_reference and p.identity_key = v_name_key and p.birth_date = v_birth_date
        and person.date_of_birth = v_birth_date and m.team_id = v_team.id and m.status = 'active'
        and m.starts_at <= v_at and (m.ends_at is null or m.ends_at > v_at)
        and (coalesce(v_item->>'jersey_number',m.jersey_number) is distinct from m.jersey_number
          or coalesce(v_item->>'position_label',m.position_label) is distinct from m.position_label);
      if found then
        insert into boss_private.roster_proposals(batch_id,organization_id,unit_id,team_id,operation,source_membership_id,
          source_fingerprint,source_unit_id,import_reference,jersey_number,position_label)
          values(v_batch.id,v_team.organization_id,v_team.parent_unit_id,v_team.id,'correct',v_source.id,
            pg_catalog.sha256(pg_catalog.convert_to(to_jsonb(v_source)::text,'UTF8')),v_team.parent_unit_id,v_reference,
            coalesce(v_item->>'jersey_number',v_source.jersey_number),coalesce(v_item->>'position_label',v_source.position_label))
          returning id into v_new_id;
      else
        insert into boss_private.roster_proposals(batch_id,organization_id,unit_id,team_id,operation,import_reference,
          identity_key,display_name,birth_date,jersey_number,position_label,duplicate_detected)
        values(v_batch.id,v_team.organization_id,v_team.parent_unit_id,v_team.id,'add',v_reference,v_name_key,
          btrim(v_item->>'display_name'),v_birth_date,v_item->>'jersey_number',v_item->>'position_label',
          exists (
            select 1 from boss_private.roster_proposals p
            where p.organization_id = v_team.organization_id and p.operation = 'add'
            and (p.import_reference = v_reference
              or (p.identity_key = v_name_key and (p.birth_date = v_birth_date or p.birth_date is null or v_birth_date is null)))
          ) or boss_private.roster_existing_identity(v_team.organization_id,v_name_key,v_birth_date))
        returning id into v_new_id;
      end if;
      if v_item->>'guardian_email' is not null then
        perform boss_private.wave2_record_imported_contact(v_team.organization_id,v_batch.id,v_new_id,v_item->>'guardian_email');
      end if;
    end loop;
  else
    if v_source.status <> 'active' or v_source.starts_at > v_at or (v_source.ends_at is not null and v_source.ends_at <= v_at)
      or length(p_input->>'jersey_number') > 30 or length(p_input->>'position_label') > 80 then
      raise exception 'Invalid source assignment' using errcode = 'PT422';
    end if;
    insert into boss_private.roster_proposals(batch_id,organization_id,unit_id,team_id,operation,source_membership_id,
      source_fingerprint,source_unit_id,jersey_number,position_label)
      values(v_batch.id,v_team.organization_id,v_team.parent_unit_id,v_team.id,v_operation,v_source.id,
        pg_catalog.sha256(pg_catalog.convert_to(to_jsonb(v_source)::text,'UTF8')),v_origin.parent_unit_id,
        p_input->>'jersey_number',p_input->>'position_label');
  end if;

  insert into public.audit_events(organization_id,actor_person_id,actor_auth_user_id,action,resource_type,resource_id,
    scope_type,scope_id,request_id,after_data)
    values(v_team.organization_id,v_actor,auth.uid(),'roster.batch.staged','roster_batch',v_batch.id,'team',v_team.id,
      p_request_id,jsonb_build_object('operation',v_operation,'count',coalesce(jsonb_array_length(p_input->'rows'),1)));
  return jsonb_build_object('request_id',p_request_id,'resource_id',v_batch.id,'state','staged');
exception
  when unique_violation or exclusion_violation or serialization_failure or deadlock_detected then
    raise exception 'Conflicting roster operation' using errcode = 'PT409';
  when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or invalid_parameter_value then
    raise exception 'Invalid roster input' using errcode = 'PT422';
end;
$$;
revoke all on function boss_private.roster_mutate(jsonb,uuid) from public, anon, authenticated, service_role;
grant execute on function boss_private.roster_mutate(jsonb,uuid) to authenticated;

create function public.boss_roster_mutate(p_input jsonb,p_request_id uuid)
returns jsonb language sql security invoker set search_path = '' as $$
  select boss_private.roster_mutate(p_input,p_request_id)
$$;
revoke all on function public.boss_roster_mutate(jsonb,uuid) from public, anon, authenticated, service_role;
grant execute on function public.boss_roster_mutate(jsonb,uuid) to authenticated;

create function boss_private.roster_read(p_organization uuid, p_team uuid, p_offset integer)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_team public.teams;
  v_orgs jsonb;
  v_teams jsonb := '[]'::jsonb;
  v_targets jsonb := '[]'::jsonb;
  v_members jsonb := '[]'::jsonb;
  v_proposals jsonb := '[]'::jsonb;
begin
  perform boss_private.require_admin_actor();
  if p_offset is null or p_offset < 0 or p_offset > 10000 or (p_team is not null and p_organization is null) then
    raise exception 'Invalid roster selection' using errcode = 'PT422';
  end if;
  if not (boss_private.has_permission('organization.members.manage') or exists (
    select 1 from public.organizations o where boss_private.has_permission('organization.members.manage',o.id)
  )) then raise exception 'Access denied' using errcode = 'PT403'; end if;

  select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'label',x.name) order by x.name,x.id),'[]'::jsonb) into v_orgs
  from (
    select o.id,o.name from public.organizations o
    where boss_private.has_permission('organization.members.manage',o.id)
    order by o.name,o.id limit 150
  ) x;
  if p_organization is not null then
    if not boss_private.has_permission('organization.members.manage',p_organization) then
      raise exception 'Access denied' using errcode = 'PT403';
    end if;
    select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'label',x.name,'unit',x.unit) order by x.name,x.id),'[]'::jsonb) into v_teams
    from (
      select t.id,t.name,u.name as unit from public.teams t
      join public.organization_units u on u.id = t.parent_unit_id
      where t.organization_id = p_organization and boss_private.roster_can_manage(t.organization_id,t.parent_unit_id,t.id)
      order by t.name,t.id limit 150
    ) x;
  end if;
  if p_team is not null then
    v_team := boss_private.roster_team(p_team);
    if v_team.organization_id <> p_organization then raise exception 'Access denied' using errcode = 'PT403'; end if;

    select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'label',x.name,'unit',x.unit,'organization',x.organization,'organization_id',x.organization_id)
      order by x.organization,x.unit,x.name,x.id),'[]'::jsonb) into v_targets
    from (
      select t.id,t.name,u.name as unit,o.name as organization,t.organization_id from public.teams t
      join public.organization_units u on u.id = t.parent_unit_id
      join public.organizations o on o.id = t.organization_id
      where t.id <> p_team and boss_private.roster_can_manage(t.organization_id,t.parent_unit_id,t.id)
      order by o.name,u.name,t.name,t.id limit 300
    ) x;
    select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'label',x.name,'jersey_number',x.jersey_number,'position_label',x.position_label)
      order by x.name,x.id),'[]'::jsonb) into v_members
    from (
      select m.id,coalesce(p.display_name,nullif(concat_ws(' ',p.first_name,p.middle_name,p.last_name),''),'Participant') as name,
        m.jersey_number,m.position_label
      from public.team_memberships m join public.people p on p.id = m.person_id and p.status = 'active'
      join public.participants a on a.id = m.participant_id and a.person_id = p.id and a.status = 'active'
      where m.team_id = p_team and m.membership_type = 'athlete' and m.status = 'active'
        and m.starts_at <= clock_timestamp() and (m.ends_at is null or m.ends_at > clock_timestamp())
      order by name,m.id limit 51 offset p_offset
    ) x;
    select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'batch_id',x.batch_id,'operation',x.operation,'state',x.state,
      'label',x.label,'source',x.source,'jersey_number',x.jersey_number,'position_label',x.position_label,
      'duplicate_detected',x.duplicate_detected,'age_known',x.age_known,'import_reference',x.import_reference,
      'imported_contact_id',x.imported_contact_id)
      order by (x.state = 'pending') desc,x.created_at desc,x.id),'[]'::jsonb) into v_proposals
    from (
      select r.id,r.batch_id,r.operation,r.state,
        coalesce(r.display_name,p.display_name,nullif(concat_ws(' ',p.first_name,p.middle_name,p.last_name),''),'Participant') as label,
        source_team.name as source,r.jersey_number,r.position_label,r.duplicate_detected,
        boss_private.enrollment_age_state(case when r.operation = 'add' then r.birth_date else p.date_of_birth end) <> 'unknown' as age_known,
        r.import_reference,r.created_at,
        case when boss_private.has_permission('organization.manage',r.organization_id) then contact.id end as imported_contact_id
      from boss_private.roster_proposals r
      left join public.team_memberships m on m.id = r.source_membership_id
      left join public.teams source_team on source_team.id = m.team_id
      left join public.people p on p.id = m.person_id
      left join boss_private.wave2_imported_contacts contact
        on contact.organization_id = r.organization_id and contact.batch_id = r.batch_id and contact.row_id = r.id
      where r.team_id = p_team and r.unit_id = v_team.parent_unit_id
        and (r.source_membership_id is null or boss_private.roster_can_manage(source_team.organization_id,source_team.parent_unit_id,source_team.id))
      order by (r.state = 'pending') desc,r.created_at desc,r.id limit 51 offset p_offset
    ) x;
  end if;
  return jsonb_build_object('organizations',v_orgs,'teams',v_teams,'targets',v_targets,'members',v_members,'proposals',v_proposals);
end;
$$;
revoke all on function boss_private.roster_read(uuid,uuid,integer) from public, anon, authenticated, service_role;
grant execute on function boss_private.roster_read(uuid,uuid,integer) to authenticated;

create function public.boss_roster_read(p_organization uuid,p_team uuid,p_offset integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select boss_private.roster_read(p_organization,p_team,p_offset)
$$;
revoke all on function public.boss_roster_read(uuid,uuid,integer) from public, anon, authenticated, service_role;
grant execute on function public.boss_roster_read(uuid,uuid,integer) to authenticated;
