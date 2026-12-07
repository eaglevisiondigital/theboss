-- Decision 67: quarantine is scoped to the disputed person and target.
create table boss_private.guardianship_disputes (
  id uuid primary key default gen_random_uuid(),
  guardian_person_id uuid not null references public.people(id),
  participant_id uuid references public.participants(id),
  household_id uuid references public.households(id),
  household_dependents uuid[] not null default '{}',
  opened_at timestamptz not null default clock_timestamp(),
  released_at timestamptz,
  check (num_nonnulls(participant_id, household_id) = 1)
);
alter table boss_private.guardianship_disputes enable row level security;
revoke all on boss_private.guardianship_disputes from public, anon, authenticated, service_role;
create unique index guardianship_disputes_open_target
  on boss_private.guardianship_disputes(guardian_person_id, participant_id, household_id)
  nulls not distinct where released_at is null;
create index guardianship_disputes_guardian_idx on boss_private.guardianship_disputes(guardian_person_id);
create index guardianship_disputes_participant_idx on boss_private.guardianship_disputes(participant_id);
create index guardianship_disputes_household_idx on boss_private.guardianship_disputes(household_id);

-- A private marker binds the audit ID to the signed admin command. Trusted
-- audit writers have append access to the audit log but no access to this marker.
create table boss_private.guardianship_verification_events (
  audit_event_id uuid primary key references public.audit_events(id)
);
alter table boss_private.guardianship_verification_events enable row level security;
revoke all on boss_private.guardianship_verification_events from public, anon, authenticated, service_role;

create function boss_private.guardianship_restricted(
  p_guardian uuid, p_dependent uuid, p_household uuid default null
) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from boss_private.guardianship_disputes d
    left join public.participants p on p.id = d.participant_id
    where d.guardian_person_id = p_guardian and d.released_at is null
      and (p.person_id = p_dependent or d.household_id = p_household
        or p_dependent = any(d.household_dependents)
        or exists (
          select 1 from public.household_memberships m
          where m.starts_at <= statement_timestamp() and (
            (m.household_id = d.household_id and m.person_id = p_dependent
              and (m.ends_at is null or m.ends_at > d.opened_at))
            or (m.household_id = p_household and m.person_id = p.person_id
              and m.status = 'active' and (m.ends_at is null or m.ends_at > now()))
          )
        ))
  )
$$;
revoke all on function boss_private.guardianship_restricted(uuid,uuid,uuid)
  from public, anon, authenticated, service_role;

-- The projections carry effective family authority. Governance writes and the
-- independently permissioned staff branches continue to use their source rows.
create view boss_private.effective_guardian_relationships with (security_invoker = true) as
select g.* from public.guardian_relationships g
where not boss_private.guardianship_restricted(g.guardian_person_id, g.dependent_person_id);

create view boss_private.effective_household_memberships with (security_invoker = true) as
select m.* from public.household_memberships m
where not boss_private.guardianship_restricted(m.person_id, null, m.household_id);
revoke all on boss_private.effective_guardian_relationships, boss_private.effective_household_memberships
  from public, anon, authenticated, service_role;

create function boss_private.guardianship_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select boss_private.current_person_id() is not null
    and boss_private.has_permission('household.manage')
    and boss_private.has_permission('person.profile.manage')
$$;
revoke all on function boss_private.guardianship_admin() from public, anon, authenticated, service_role;

-- A repeat set is an explicit hold and keeps the original verification cutoff.
create function public.boss_guardianship_quarantine(
  p_guardian uuid, p_participant uuid, p_household uuid, p_reason text
) returns uuid language plpgsql volatile security invoker set search_path = '' as $$
begin
  return boss_private.set_guardianship_quarantine(p_guardian, p_participant, p_household, p_reason);
end
$$;

create function boss_private.set_guardianship_quarantine(
  p_guardian uuid, p_participant uuid, p_household uuid, p_reason text
) returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  dispute_id uuid;
  dependent_snapshot uuid[];
  event_action text := 'guardianship.quarantine.set';
begin
  if not boss_private.guardianship_admin() or actor = p_guardian then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  if num_nonnulls(p_participant, p_household) <> 1
     or p_reason is null or length(btrim(p_reason)) not between 1 and 500 then
    raise exception 'Invalid quarantine target or reason' using errcode = 'PT422';
  end if;
  if not exists (
    select 1 from public.guardian_relationships g
    join public.participants p on p.person_id = g.dependent_person_id
    where g.guardian_person_id = p_guardian and (
      p.id = p_participant or exists (
        select 1 from public.household_memberships hm
        where hm.household_id = p_household and hm.person_id = p.person_id
          and hm.status = 'active' and hm.starts_at <= now()
          and (hm.ends_at is null or hm.ends_at > now())
      )
    )
  ) then
    raise exception 'Invalid quarantine target' using errcode = 'PT422';
  end if;
  -- Use the same transaction lock for a new dispute and its release.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    'guardianship_dispute:' || p_guardian || ':' || coalesce(p_participant, p_household), 0));
  select d.id into dispute_id from boss_private.guardianship_disputes d
    where d.guardian_person_id = p_guardian and d.released_at is null
      and d.participant_id is not distinct from p_participant
      and d.household_id is not distinct from p_household;
  select coalesce(array_agg(distinct p.person_id), '{}') into dependent_snapshot
  from public.participants p join public.household_memberships m on m.person_id = p.person_id
  where m.household_id = p_household and m.status = 'active'
    and m.starts_at <= now() and (m.ends_at is null or m.ends_at > now());
  if dispute_id is not null then
    event_action := 'guardianship.quarantine.hold';
    update boss_private.guardianship_disputes d
    set household_dependents = array(
      select distinct person_id from unnest(d.household_dependents || dependent_snapshot) person_id)
    where d.id = dispute_id;
  else
    insert into boss_private.guardianship_disputes(guardian_person_id, participant_id, household_id, household_dependents)
    values (p_guardian, p_participant, p_household, dependent_snapshot) returning id into dispute_id;
  end if;
  insert into public.audit_events(actor_person_id, actor_auth_user_id, action, resource_type,
    resource_id, after_data, created_at)
  values (actor, auth.uid(), event_action, 'guardianship_dispute', dispute_id,
    jsonb_build_object('reason', btrim(p_reason), 'path', 'decision_67.admin_quarantine'), clock_timestamp());
  return dispute_id;
end
$$;

-- The approval consumes a fresh, signed guardian.verify audit record for the
-- exact target. The approver attests that this relationship is controlling.
create function boss_private.approve_controlling_representative(
  p_dispute uuid, p_verification uuid, p_reason text
) returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  dispute boss_private.guardianship_disputes;
  verification public.audit_events;
  representative public.guardian_relationships;
begin
  if not boss_private.guardianship_admin() then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  if p_reason is null or length(btrim(p_reason)) not between 1 and 500 then
    raise exception 'Invalid approval reason' using errcode = 'PT422';
  end if;
  select * into dispute from boss_private.guardianship_disputes where id = p_dispute;
  if not found then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    'guardianship_dispute:' || dispute.guardian_person_id || ':' ||
    coalesce(dispute.participant_id, dispute.household_id), 0));
  select * into dispute from boss_private.guardianship_disputes where id = p_dispute for update;

  select a.* into verification from public.audit_events a
    join boss_private.guardianship_verification_events v on v.audit_event_id = a.id
    where a.id = p_verification and a.action = 'guardian.verify' and a.resource_type = 'guardian_relationship';
  if not found or dispute.released_at is not null
     or verification.created_at < dispute.opened_at
     or verification.actor_person_id is null or verification.actor_auth_user_id is null
     or verification.actor_auth_user_id = auth.uid()
     or actor in (verification.actor_person_id, dispute.guardian_person_id)
     or verification.actor_person_id = dispute.guardian_person_id then
    raise exception 'Independent verification required' using errcode = 'PT403';
  end if;
  select * into representative from public.guardian_relationships
    where id = verification.resource_id and verified_at is not null and verified_at <= statement_timestamp()
      and authority_status = 'active' and starts_at <= now() and (ends_at is null or ends_at > now())
    for share;
  if not found or actor in (representative.guardian_person_id, representative.dependent_person_id)
     or boss_private.guardianship_restricted(representative.guardian_person_id,
        representative.dependent_person_id, dispute.household_id)
        and representative.guardian_person_id <> dispute.guardian_person_id
     or not exists (
       select 1 from public.participants p
       join public.people child on child.id = p.person_id and child.status = 'active'
       join public.people guardian on guardian.id = representative.guardian_person_id and guardian.status = 'active'
       where p.person_id = representative.dependent_person_id and p.status = 'active'
         and (p.id = dispute.participant_id or exists (
           select 1 from public.household_memberships child_member
           join public.household_memberships contact on contact.household_id = child_member.household_id
           where child_member.household_id = dispute.household_id
             and child_member.person_id = p.person_id and child_member.status = 'active'
             and child_member.starts_at <= now() and (child_member.ends_at is null or child_member.ends_at > now())
             and contact.person_id = representative.guardian_person_id and contact.is_primary_contact
             and contact.status = 'active' and contact.starts_at <= now()
             and (contact.ends_at is null or contact.ends_at > now())
         ))
     ) then
    raise exception 'Verified controlling representative required' using errcode = 'PT403';
  end if;

  update boss_private.guardianship_disputes set released_at = clock_timestamp() where id = p_dispute;
  insert into public.audit_events(actor_person_id, actor_auth_user_id, action, resource_type,
    resource_id, after_data, created_at)
  values (actor, auth.uid(), 'guardianship.quarantine.release', 'guardianship_dispute', p_dispute,
    jsonb_build_object('reason', btrim(p_reason), 'path', 'decision_66.independent_approval',
      'verification_event_id', p_verification, 'representative_relationship_id', representative.id), clock_timestamp());
  return p_dispute;
end
$$;

create function public.boss_guardianship_approve(
  p_dispute uuid, p_verification uuid, p_reason text
) returns uuid language sql volatile security invoker set search_path = '' as $$
  select boss_private.approve_controlling_representative(p_dispute, p_verification, p_reason)
$$;

revoke all on function public.boss_guardianship_quarantine(uuid,uuid,uuid,text),
  public.boss_guardianship_approve(uuid,uuid,text),
  boss_private.set_guardianship_quarantine(uuid,uuid,uuid,text),
  boss_private.approve_controlling_representative(uuid,uuid,text)
  from public, anon, authenticated, service_role;
grant execute on function public.boss_guardianship_quarantine(uuid,uuid,uuid,text),
  public.boss_guardianship_approve(uuid,uuid,text),
  boss_private.set_guardianship_quarantine(uuid,uuid,uuid,text),
  boss_private.approve_controlling_representative(uuid,uuid,text) to authenticated;

create function boss_private.current_guardianship_restricted(p_dependent uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select boss_private.guardianship_restricted(boss_private.current_person_id(), p_dependent)
$$;
revoke all on function boss_private.current_guardianship_restricted(uuid) from public, anon, authenticated, service_role;
grant execute on function boss_private.current_guardianship_restricted(uuid) to authenticated;
alter policy guardians_read on public.guardian_relationships to authenticated using (
  (guardian_person_id = (select boss_private.current_person_id())
    and not boss_private.current_guardianship_restricted(dependent_person_id))
  or dependent_person_id = (select boss_private.current_person_id())
  or (select boss_private.has_permission('household.view'))
);

-- Registration's original guardian capability helper is shared with payment
-- execution. Apply quarantine only at its registration and document callers.
create function boss_private.registration_family_guardian(p_participant uuid, p_flag text)
returns boolean language sql stable security definer set search_path = '' as $$
  select boss_private.registration_guardian(p_participant, p_flag)
    and not exists (
      select 1 from public.participants p where p.id = p_participant
        and boss_private.guardianship_restricted(boss_private.current_person_id(), p.person_id)
    )
$$;
revoke all on function boss_private.registration_family_guardian(uuid,text)
  from public, anon, authenticated, service_role;

-- Apply the overlay at family authority lookups in the pinned candidate.
-- Governance writes, role grants, billing and merchant functions retain their source tables.
-- Replacing only the source relation preserves each function's active-window,
-- capability, staff permission, tenant scope and caller checks.
do $migration$
declare
  target record;
  definition text;
  source text;
  replacement text;
  matching oid;
begin
  for target in select * from (values
    ('guardian', 'can_manage_dependent_profile'),
    ('guardian', 'admin_people'),
    ('guardian', 'calendar_person_related'),
    ('guardian', 'comm_guardian'),
    ('guardian', 'comm_participant_allowed'),
    ('guardian', 'comm_context_related'),
    ('guardian', 'comm_family_send'),
    ('guardian', 'notification_guardian'),
    ('guardian', 'attendance_guardian'),
    ('guardian', 'attendance_notification_candidates'),
    ('guardian', 'attendance_read'),
    ('guardian', 'volunteer_guardian'),
    ('guardian', 'volunteer_read'),
    ('guardian', 'volunteer_context_at'),
    ('guardian', 'notification_source_visible_phase4a'),
    ('guardian', 'notification_candidates_phase4a'),
    ('guardian', 'games_person_related'),
    ('guardian', 'games_organization_candidates'),
    ('guardian', 'athlete_history_read'),
    ('guardian', 'stat_read'),
    ('guardian', 'athlete_guardian'),
    ('guardian', 'achievement_mutate'),
    ('household', 'has_active_household_membership'),
    ('household', 'registration_read'),
    ('household', 'comm_read'),
    ('registration', 'registration_can_document'),
    ('registration', 'registration_can_view'),
    ('registration', 'registration_validate_form_answers'),
    ('registration', 'registration_command'),
    ('registration', 'registration_can_know_offering'),
    ('registration', 'registration_safe_offering'),
    ('registration', 'registration_detail'),
    ('registration', 'registration_read'),
    ('registration', 'registration_storage_insert'),
    ('registration', 'registration_storage_upload_select')
  ) as targets(kind, function_name) loop
    select p.oid into strict matching from pg_catalog.pg_proc p
    where p.pronamespace = 'boss_private'::regnamespace and p.proname = target.function_name;
    source := case target.kind
      when 'guardian' then 'public.guardian_relationships'
      when 'household' then 'public.household_memberships'
      else 'boss_private.registration_guardian(' end;
    replacement := case target.kind
      when 'guardian' then 'boss_private.effective_guardian_relationships'
      when 'household' then 'boss_private.effective_household_memberships'
      else 'boss_private.registration_family_guardian(' end;
    definition := pg_catalog.pg_get_functiondef(matching);
    if strpos(definition, source) = 0 then
      raise exception 'Expected family authority lookup in %', target.function_name;
    end if;
    execute replace(definition, source, replacement);
  end loop;
end
$migration$;

create function boss_private.guardianship_contact_restricted(p_actor uuid, p_contact uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select case when exists (
    select 1 from boss_private.guardianship_disputes d
    where d.guardian_person_id = p_actor and d.released_at is null
  ) then boss_private.guardianship_restricted(p_actor, p_contact)
    or exists (
      select 1 from public.guardian_relationships g
      where g.guardian_person_id = p_contact and g.authority_status = 'active'
        and g.verified_at <= now() and g.starts_at <= now()
        and (g.ends_at is null or g.ends_at > now())
        and boss_private.guardianship_restricted(p_actor, g.dependent_person_id)
    ) else false end
$$;
revoke all on function boss_private.guardianship_contact_restricted(uuid,uuid)
  from public, anon, authenticated, service_role;

-- A group can remain safe for other members while a disputed guardian loses
-- access. Check the current viewer against the thread's actual participants.
create function boss_private.guardianship_thread_restricted(p_actor uuid, p_thread uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select case when exists (
    select 1 from boss_private.guardianship_disputes d
    where d.guardian_person_id = p_actor and d.released_at is null
  ) then exists (
    select 1 from public.communication_threads t where t.id = p_thread and (
      boss_private.guardianship_restricted(p_actor, null, t.household_id)
      or exists (
        select 1 from public.communication_thread_members m
        where m.thread_id = t.id
          and boss_private.guardianship_restricted(p_actor, m.person_id)
      )
      or exists (
        select 1 from public.communication_messages m where m.thread_id = t.id
          and boss_private.guardianship_restricted(p_actor, m.author_person_id)
      )
      or (t.scope_type = 'team' and exists (
        select 1 from public.team_memberships m
        where m.team_id = t.scope_id and m.organization_id = t.organization_id
          and m.status = 'active' and m.starts_at <= now()
          and (m.ends_at is null or m.ends_at > now())
          and boss_private.guardianship_restricted(p_actor, m.person_id)
      ))
    )
  ) else false end
$$;
revoke all on function boss_private.guardianship_thread_restricted(uuid,uuid)
  from public, anon, authenticated, service_role;

do $migration$
declare
  definition text;
  anchor text;
begin
  definition := pg_catalog.pg_get_functiondef('boss_private.comm_thread_can_view(uuid,uuid)'::regprocedure);
  anchor := 'select * into t from public.communication_threads where id=p_thread;';
  if strpos(definition, anchor) = 0 then
    raise exception 'Expected communication thread access check';
  end if;
  execute replace(definition, anchor, anchor ||
    ' if boss_private.guardianship_thread_restricted(p_person,p_thread) then return false; end if;');

  definition := pg_catalog.pg_get_functiondef('boss_private.comm_validate_members(uuid,uuid,text,text,uuid,jsonb,uuid)'::regprocedure);
  anchor := 'foreach v in array a loop';
  if strpos(definition, anchor) = 0 then
    raise exception 'Expected communication membership validation';
  end if;
  execute replace(definition, anchor, anchor ||
    ' if boss_private.guardianship_restricted(p_actor,v,p_household) then raise exception ''Access denied.'' using errcode=''PT403''; end if;');

  definition := pg_catalog.pg_get_functiondef('boss_private.comm_read(jsonb)'::regprocedure);
  anchor := 'where p.status=''active'' and p.id<>actor';
  if strpos(definition, anchor) = 0 then
    raise exception 'Expected communication candidate projection';
  end if;
  execute replace(definition, anchor, anchor || ' and not boss_private.guardianship_contact_restricted(actor,p.id)');
end
$migration$;

do $migration$
declare
  definition text := pg_catalog.pg_get_functiondef(
    'boss_private.admin_mutate_command(text,jsonb,uuid,uuid,boolean,uuid)'::regprocedure);
  anchor text := 'scope_type,scope_id,request_id,after_data)
    values(v_org,p_actor,auth.uid(),p_operation';
  tail text := 'from jsonb_object_keys(i) key)));';
  declaration text := 'declare';
begin
  if strpos(definition, anchor) = 0 or strpos(definition, tail) = 0
     or strpos(definition, declaration) = 0 then
    raise exception 'Expected signed guardian verification audit insert';
  end if;
  definition := replace(definition, anchor, replace(anchor, 'after_data)', 'after_data,created_at)'));
  definition := regexp_replace(definition, '\mdeclare\M', 'declare verification_event_id uuid;');
  execute replace(definition, tail, 'from jsonb_object_keys(i) key)),
      case when p_operation = ''guardian.verify'' then clock_timestamp() else now() end)
      returning id into verification_event_id;
  if p_operation = ''guardian.verify'' then
    insert into boss_private.guardianship_verification_events(audit_event_id) values (verification_event_id);
  end if;');
end
$migration$;
