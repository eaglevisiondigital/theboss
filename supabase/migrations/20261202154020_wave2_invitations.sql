-- Decision #72. Signed-in redemption binds the code to a verified Auth email.
-- There is no outbound delivery or newly configured invitation duration.
create table boss_private.wave2_imported_contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  batch_id uuid not null,
  row_id uuid not null,
  recorded_by uuid not null references public.people(id),
  email text not null,
  source text not null default 'roster_import' check (source = 'roster_import'),
  consent_state text not null default 'unknown' check (consent_state = 'unknown'),
  recorded_at timestamptz not null default clock_timestamp(),
  unique (organization_id, batch_id, row_id)
);

create index wave2_imported_contacts_recorded_by_idx on boss_private.wave2_imported_contacts (recorded_by);

create table boss_private.wave2_invitations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('org_contact','household_viewer')),
  target_id uuid not null,
  inviter_person_id uuid not null references public.people(id),
  recipient_email text not null,
  import_contact_id uuid references boss_private.wave2_imported_contacts(id),
  issued_at timestamptz not null default clock_timestamp(),
  revoked_at timestamptz,
  consumed_at timestamptz,
  consumed_by uuid references public.people(id),
  check ((consumed_at is null) = (consumed_by is null)),
  check (revoked_at is null or consumed_at is null),
  check (kind = 'org_contact' or import_contact_id is null)
);
create unique index wave2_one_open_invitation
  on boss_private.wave2_invitations (kind, target_id, recipient_email)
  where revoked_at is null and consumed_at is null;
create index wave2_invitations_issuer_idx on boss_private.wave2_invitations (inviter_person_id);
create index wave2_invitations_recipient_idx on boss_private.wave2_invitations (recipient_email);

create index wave2_invitations_consumed_by_idx on boss_private.wave2_invitations (consumed_by);
create index wave2_invitations_import_contact_idx on boss_private.wave2_invitations (import_contact_id);

create table boss_private.wave2_communication_opt_outs (
  person_id uuid primary key references public.people(id),
  changed_at timestamptz not null default clock_timestamp()
);
alter table boss_private.wave2_imported_contacts enable row level security;
alter table boss_private.wave2_invitations enable row level security;
alter table boss_private.wave2_communication_opt_outs enable row level security;
revoke all on boss_private.wave2_imported_contacts, boss_private.wave2_invitations,
  boss_private.wave2_communication_opt_outs from public, anon, authenticated, service_role;

create function boss_private.wave2_normalized_email(p_email text) returns text
language sql immutable set search_path = '' as $$
  select case when length(btrim(p_email)) between 3 and 254
    and btrim(p_email) ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    then lower(btrim(p_email)) end
$$;

-- This helper is available only to the scope-authorized roster import implementation.
create function boss_private.wave2_record_imported_contact(
  p_organization uuid, p_batch uuid, p_row uuid, p_email text
) returns uuid language plpgsql volatile security invoker set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  normalized text := boss_private.wave2_normalized_email(p_email);
  contact_id uuid;
begin
  if normalized is null or p_batch is null or p_row is null then
    raise exception 'Invalid imported contact' using errcode = 'PT422';
  end if;
  if not exists (select 1 from public.organizations o where o.id = p_organization and o.status = 'active') then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  insert into boss_private.wave2_imported_contacts
    (organization_id, batch_id, row_id, recorded_by, email)
  values (p_organization, p_batch, p_row, actor, normalized)
  on conflict (organization_id, batch_id, row_id) do nothing
  returning id into contact_id;
  if contact_id is null then
    select c.id into contact_id from boss_private.wave2_imported_contacts c
    where c.organization_id = p_organization and c.batch_id = p_batch
      and c.row_id = p_row and c.email = normalized;
    if contact_id is null then
      raise exception 'Imported contact already recorded' using errcode = 'PT409';
    end if;
  end if;
  return contact_id;
end
$$;

create function boss_private.wave2_invitation_audit(
  p_invitation uuid, p_kind text, p_action text
) returns void language sql volatile security invoker set search_path = '' as $$
  insert into public.audit_events (actor_person_id, actor_auth_user_id,
    action, resource_type, resource_id, after_data)
  values (boss_private.current_person_id(), auth.uid(), p_action, 'invitation', p_invitation,
    jsonb_build_object('kind', p_kind))
$$;

-- Private callers must authorize the specific target before calling this helper.
create function boss_private.wave2_issue_invitation(
  p_kind text, p_target uuid, p_email text, p_import_contact uuid default null
) returns uuid language plpgsql volatile security invoker set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  normalized text := boss_private.wave2_normalized_email(p_email);
  invitation_id uuid;
  replaced_id uuid;
begin
  if p_kind is null or p_kind not in ('org_contact','household_viewer') or p_target is null
     or normalized is null then
    raise exception 'Invalid invitation' using errcode = 'PT422';
  end if;
  if p_import_contact is not null and (p_kind <> 'org_contact' or not exists (
    select 1 from boss_private.wave2_imported_contacts c where c.id = p_import_contact
      and c.organization_id = p_target and c.email = normalized
  )) then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('wave2_invitation:' || p_kind || ':' || p_target || ':' || normalized, 0));
  update boss_private.wave2_invitations set revoked_at = clock_timestamp()
    where kind = p_kind and target_id = p_target and recipient_email = normalized
      and revoked_at is null and consumed_at is null returning id into replaced_id;
  if replaced_id is not null then
    perform boss_private.wave2_invitation_audit(replaced_id, p_kind, 'invitation.supersede');
  end if;
  insert into boss_private.wave2_invitations (kind, target_id, inviter_person_id, recipient_email, import_contact_id)
  values (p_kind, p_target, actor, normalized, p_import_contact) returning id into invitation_id;
  perform boss_private.wave2_invitation_audit(invitation_id, p_kind, 'invitation.issue');
  return invitation_id;
end
$$;

create function boss_private.wave2_verified_invitation_email() returns text
language sql stable security invoker set search_path = '' as $$
  select boss_private.wave2_normalized_email(u.email)
  from auth.users u
  where u.id = auth.uid() and u.email_confirmed_at is not null
    and u.email_confirmed_at <= now() and u.deleted_at is null
$$;

create function boss_private.wave2_consume_invitation(p_kind text, p_invitation uuid)
returns boss_private.wave2_invitations language plpgsql volatile security invoker set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  normalized text := boss_private.wave2_verified_invitation_email();
  invitation boss_private.wave2_invitations;
begin
  if normalized is null then
    raise exception 'Invitation unavailable' using errcode = 'PT403';
  end if;
  update boss_private.wave2_invitations set consumed_at = clock_timestamp(), consumed_by = actor
    where id = p_invitation and kind = p_kind and recipient_email = normalized
      and revoked_at is null and consumed_at is null
    returning * into invitation;
  if not found then
    raise exception 'Invitation unavailable' using errcode = 'PT403';
  end if;
  perform boss_private.wave2_invitation_audit(invitation.id, p_kind, 'invitation.consume');
  return invitation;
end
$$;

create function boss_private.wave2_revoke_invitation(p_kind text, p_invitation uuid)
returns void language plpgsql volatile security invoker set search_path = '' as $$
begin
  perform boss_private.require_admin_actor();
  update boss_private.wave2_invitations set revoked_at = clock_timestamp()
    where id = p_invitation and kind = p_kind and revoked_at is null and consumed_at is null;
  if found then
    perform boss_private.wave2_invitation_audit(p_invitation, p_kind, 'invitation.revoke');
  end if;
end
$$;

create function boss_private.wave2_invitation_controls(
  p_action text, p_organization uuid, p_email text, p_contact uuid, p_invitation uuid
) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  invitation boss_private.wave2_invitations;
  contact boss_private.wave2_imported_contacts;
  invitation_id uuid;
  opted_out boolean;
begin
  if p_action in ('preferences','opt_out','resume') then
    if p_action = 'opt_out' then
      insert into boss_private.wave2_communication_opt_outs (person_id)
      values (actor) on conflict (person_id) do nothing;
    elsif p_action = 'resume' then
      delete from boss_private.wave2_communication_opt_outs where person_id = actor;
    end if;
    if p_action <> 'preferences' and found then
      insert into public.audit_events
        (actor_person_id, actor_auth_user_id, action, resource_type, resource_id)
      values (actor, auth.uid(), 'communication.' || p_action, 'communication_preference', actor);
    end if;
    select exists(select 1 from boss_private.wave2_communication_opt_outs o where o.person_id = actor)
    into opted_out;
    if p_action = 'preferences' then
      return jsonb_build_object('opted_out', opted_out, 'organizations', (
        select coalesce(jsonb_agg(jsonb_build_object('id', allowed.id, 'name', allowed.name)
          order by allowed.name, allowed.id), '[]'::jsonb)
        from (select o.id, o.name from public.organizations o where o.status = 'active'
          and boss_private.has_permission('organization.manage', o.id)
          order by o.name, o.id limit 100) allowed
      ));
    end if;
    return jsonb_build_object('opted_out', opted_out);
  end if;

  if p_action = 'accept' then
    invitation := boss_private.wave2_consume_invitation('org_contact', p_invitation);
    if not exists (select 1 from public.organizations o where o.id = invitation.target_id and o.status = 'active') or
      not exists (
        select 1 from public.role_assignments a
        join public.people p on p.id = a.person_id and p.status = 'active'
        join public.roles r on r.id = a.role_id and r.status = 'active'
        join public.role_permissions rp on rp.role_id = r.id
        join public.permissions permission
          on permission.id = rp.permission_id and permission.key = 'organization.manage' and permission.status = 'active'
        where a.person_id = invitation.inviter_person_id and a.status = 'active' and a.starts_at <= now()
          and (a.ends_at is null or a.ends_at > now())
          and (a.scope_type = 'platform' or
            (a.scope_type = 'organization' and a.scope_id = invitation.target_id
              and a.organization_id = invitation.target_id))
      ) then
      raise exception 'Invitation unavailable' using errcode = 'PT403';
    end if;
    return jsonb_build_object('accepted', true);
  end if;

  if p_action in ('revoke','reissue') then
    select * into invitation from boss_private.wave2_invitations i
      where i.id = p_invitation and i.kind = 'org_contact';
    if not found or not boss_private.has_permission('organization.manage', invitation.target_id) then
      raise exception 'Access denied' using errcode = 'PT403';
    end if;
    if p_action = 'revoke' then
      perform boss_private.wave2_revoke_invitation('org_contact', p_invitation);
      return jsonb_build_object('revoked', true);
    end if;
    perform pg_advisory_xact_lock(hashtextextended('wave2_invitation:org_contact:' ||
      invitation.target_id || ':' || invitation.recipient_email, 0));
    select * into invitation from boss_private.wave2_invitations i
      where i.id = p_invitation for update;
    if invitation.consumed_at is not null then
      raise exception 'Invitation already accepted' using errcode = 'PT409';
    end if;
    invitation_id := boss_private.wave2_issue_invitation('org_contact', invitation.target_id,
      invitation.recipient_email, invitation.import_contact_id);
    return jsonb_build_object('invitation_id', invitation_id);
  end if;

  if p_action = 'issue' then
    if p_organization is null or not boss_private.has_permission('organization.manage', p_organization) then
      raise exception 'Access denied' using errcode = 'PT403';
    end if;
    if p_contact is not null then
      select * into contact from boss_private.wave2_imported_contacts c
        where c.id = p_contact and c.organization_id = p_organization;
      if not found or p_email is not null then
        raise exception 'Access denied' using errcode = 'PT403';
      end if;
      p_email := contact.email;
    end if;
    invitation_id := boss_private.wave2_issue_invitation('org_contact', p_organization, p_email, p_contact);
    return jsonb_build_object('invitation_id', invitation_id);
  end if;
  raise exception 'Invalid invitation operation' using errcode = 'PT422';
end
$$;

create function public.boss_wave2_invitations(
  p_action text, p_organization uuid default null, p_email text default null,
  p_contact uuid default null, p_invitation uuid default null
) returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.wave2_invitation_controls(p_action, p_organization, p_email, p_contact, p_invitation)
$$;

-- A channel/scope setting cannot override an account-wide optional communications opt-out.
-- Existing mandatory delivery and the original preference precedence are preserved.
create or replace function boss_private.notification_preference(
  p_person uuid, p_org uuid, p_team uuid, p_channel text, p_category text,
  p_mandatory boolean default false
) returns boolean language sql stable security definer set search_path = '' as $$
  select p_mandatory or (
    not exists (select 1 from boss_private.wave2_communication_opt_outs o where o.person_id = p_person)
    and coalesce((select preference.enabled from public.notification_preferences preference
      where preference.person_id = p_person and preference.channel = p_channel and preference.category = p_category
        and (preference.organization_id is null or preference.organization_id = p_org)
        and (preference.team_id is null or preference.team_id = p_team)
      order by (preference.team_id is not null) desc, (preference.organization_id is not null) desc
      limit 1), true)
  )
$$;

create or replace function boss_private.engage_push_enqueue() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into boss_private.engage_push_deliveries (subscription_id, notification_id)
  select distinct on (s.endpoint) s.id, new.id
  from public.notification_events ne
  join public.event_targets target on target.event_id = ne.source_id and target.target_type = 'team'
  join boss_private.engage_push_subscriptions s on s.team_id = target.target_id and s.person_id = new.recipient_person_id
  where ne.id = new.notification_event_id and ne.source_type = 'event'
    and ne.event_type in ('event.rescheduled', 'event.canceled')
    and boss_private.engage_team_viewer(s.person_id, s.team_id)
    and boss_private.notification_preference(s.person_id, ne.organization_id, s.team_id, 'push', 'events', false)
  order by s.endpoint, s.id
  on conflict do nothing;
  return new;
end $$;
create or replace function boss_private.engage_push_claim(p_limit integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare work jsonb;
begin
  with due as (
    select d.id, s.endpoint, s.public_key, s.auth_secret,
      boss_private.engage_team_viewer(s.person_id, s.team_id)
      and boss_private.notification_source_visible(ne, s.person_id)
      and boss_private.notification_preference(s.person_id, ne.organization_id, s.team_id, 'push', 'events', false)
      and exists (select 1 from public.event_targets target where target.event_id = ne.source_id
        and target.target_type = 'team' and target.target_id = s.team_id) as allowed
    from boss_private.engage_push_deliveries d
    join boss_private.engage_push_subscriptions s on s.id = d.subscription_id
    join public.notifications n on n.id = d.notification_id
    join public.notification_events ne on ne.id = n.notification_event_id
    where d.status in ('queued', 'sending') and d.due_at <= now()
    order by d.due_at, d.id limit least(greatest(coalesce(p_limit, 1), 1), 100)
    for update of d skip locked
  ), claimed as (
    update boss_private.engage_push_deliveries d
    set status = case when due.allowed is not true then 'suppressed'
      when d.attempts >= 5 then 'failed' else 'sending' end,
      lease_id = gen_random_uuid(), attempts = least(d.attempts + 1, 5),
      due_at = now() + interval '1 minute'
    from due where due.id = d.id
    returning d.id, d.status, d.lease_id, due.endpoint, due.public_key, due.auth_secret
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'lease_id', lease_id, 'endpoint', endpoint,
    'public_key', public_key, 'auth_secret', auth_secret))
    filter (where status = 'sending'), '[]'::jsonb) into work from claimed;
  return work;
end $$;

revoke all on function boss_private.wave2_normalized_email(text),
  boss_private.wave2_record_imported_contact(uuid,uuid,uuid,text),
  boss_private.wave2_invitation_audit(uuid,text,text),
  boss_private.wave2_issue_invitation(text,uuid,text,uuid),
  boss_private.wave2_verified_invitation_email(),
  boss_private.wave2_consume_invitation(text,uuid),
  boss_private.wave2_revoke_invitation(text,uuid)
from public, anon, authenticated, service_role;
revoke all on function public.boss_wave2_invitations(text,uuid,text,uuid,uuid),
  boss_private.wave2_invitation_controls(text,uuid,text,uuid,uuid)
from public, anon, authenticated, service_role;
grant execute on function public.boss_wave2_invitations(text,uuid,text,uuid,uuid),
  boss_private.wave2_invitation_controls(text,uuid,text,uuid,uuid) to authenticated;
