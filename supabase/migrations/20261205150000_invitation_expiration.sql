-- Decision 23 adopts the 15-minute prototype setting for each existing type.
create function boss_private.wave2_invitation_lifetime(p_kind text) returns interval
language sql immutable security invoker set search_path = '' as $$
  select case p_kind
    when 'org_contact' then interval '15 minutes'
    when 'household_viewer' then interval '15 minutes'
  end
$$;

revoke all on function boss_private.wave2_invitation_lifetime(text)
  from public, anon, authenticated, service_role;

alter table boss_private.wave2_invitations add column expires_at timestamptz;

update boss_private.wave2_invitations
set expires_at = issued_at + boss_private.wave2_invitation_lifetime(kind);

alter table boss_private.wave2_invitations
  alter column expires_at set not null,
  add constraint wave2_invitation_expiration_after_issue check (expires_at > issued_at);

create or replace function boss_private.wave2_issue_invitation(
  p_kind text, p_target uuid, p_email text, p_import_contact uuid default null
) returns uuid language plpgsql volatile security invoker set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  normalized text := boss_private.wave2_normalized_email(p_email);
  lifetime interval := boss_private.wave2_invitation_lifetime(p_kind);
  issued_time timestamptz;
  invitation_id uuid;
  replaced_id uuid;
begin
  if lifetime is null or p_target is null or normalized is null then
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
  issued_time := clock_timestamp();
  insert into boss_private.wave2_invitations (
    kind, target_id, inviter_person_id, recipient_email, import_contact_id, issued_at, expires_at
  ) values (
    p_kind, p_target, actor, normalized, p_import_contact, issued_time, issued_time + lifetime
  ) returning id into invitation_id;
  perform boss_private.wave2_invitation_audit(invitation_id, p_kind, 'invitation.issue');
  return invitation_id;
end
$$;

create or replace function boss_private.wave2_consume_invitation(p_kind text, p_invitation uuid)
returns boss_private.wave2_invitations language plpgsql volatile security invoker set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  normalized text := boss_private.wave2_verified_invitation_email();
  invitation boss_private.wave2_invitations;
  accepted_time timestamptz;
begin
  select * into invitation from boss_private.wave2_invitations
    where id = p_invitation and kind = p_kind and recipient_email = normalized
      and revoked_at is null and consumed_at is null
    for update;
  -- Read the clock after acquiring the row lock, including any time spent waiting.
  accepted_time := clock_timestamp();
  if not found or invitation.expires_at <= accepted_time then
    raise exception 'Invitation unavailable' using errcode = 'PT403';
  end if;
  update boss_private.wave2_invitations set consumed_at = accepted_time, consumed_by = actor
    where id = invitation.id returning * into invitation;
  perform boss_private.wave2_invitation_audit(invitation.id, p_kind, 'invitation.consume');
  return invitation;
end
$$;

-- The signed receipts include expiration for codes staff can share.
create or replace function boss_private.wave2_invitation_controls(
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
    return (select jsonb_build_object('invitation_id', i.id, 'expires_at', i.expires_at)
      from boss_private.wave2_invitations i where i.id = invitation_id);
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
    return (select jsonb_build_object('invitation_id', i.id, 'expires_at', i.expires_at)
      from boss_private.wave2_invitations i where i.id = invitation_id);
  end if;
  raise exception 'Invalid invitation operation' using errcode = 'PT422';
end
$$;

-- Viewer access retains its status after the original code expires.
create or replace function boss_private.engage_family_viewers(
  p_action text, p_invitation uuid, p_subject uuid, p_recipient uuid
) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  subject public.household_memberships;
  recipient public.household_memberships;
  link boss_private.engage_family_viewer_links;
  invite boss_private.wave2_invitations;
  guardian_id uuid;
  invite_id uuid;
  superseded_id uuid;
  address text;
  options jsonb;
  invites jsonb;
  schedule jsonb;
  range_start timestamptz := now();
  range_end timestamptz := now() + interval '30 days';
begin
  if p_action is null or p_action not in ('read', 'issue', 'accept', 'revoke', 'schedule')
    or ((p_action in ('accept', 'revoke', 'schedule')) <> (p_invitation is not null))
    or ((p_action = 'issue') <> (p_subject is not null and p_recipient is not null))
    or (p_action <> 'issue' and (p_subject is not null or p_recipient is not null)) then
    raise exception 'Invalid household viewer action' using errcode = 'PT422';
  end if;
  if boss_private.engage_family_merchant(actor) then
    raise exception 'Household viewer access unavailable' using errcode = 'PT403';
  end if;

  if p_action = 'read' then
    select coalesce(jsonb_agg(payload), '[]') into options from (
      select jsonb_build_object('id', s.id, 'name', person.display_name,
        'household', h.name, 'recipients', coalesce((
          select jsonb_agg(r.payload) from (
            select jsonb_build_object('id', m.id, 'name', p.display_name, 'kind',
              case when lower(btrim(m.relationship_type)) = 'grandparent' then 'grandparent' else 'family' end) payload
            from public.household_memberships m join public.people p on p.id = m.person_id
            where m.household_id = s.household_id and m.person_id not in (actor, s.person_id)
              and boss_private.engage_family_recipient_email(m.id, s.household_id) is not null
            order by p.display_name, m.id limit 50
          ) r
        ), '[]')) payload
      from public.household_memberships s join public.people person on person.id = s.person_id
      join public.households h on h.id = s.household_id
      where exists (select 1 from public.guardian_relationships g
        where g.guardian_person_id = actor and g.dependent_person_id = s.person_id
          and boss_private.engage_family_grantor(g.id, s.id) = actor)
      order by h.name, person.display_name, s.id limit 50
    ) rows;

    select coalesce(jsonb_agg(payload), '[]') into invites from (
      select jsonb_build_object('id', i.id, 'household', h.name,
        'subject', child.display_name, 'recipient', person.display_name,
        'kind', case when lower(btrim(r.relationship_type)) = 'grandparent' then 'grandparent' else 'family' end,
        'issued_by_me', i.inviter_person_id = actor,
        'status', case when i.revoked_at is not null or e.grant_revoked_at is not null then 'revoked'
          when i.consumed_at is not null then 'accepted'
          when i.expires_at <= statement_timestamp() then 'expired' else 'pending' end,
        'expires_at', i.expires_at) payload
      from boss_private.engage_family_viewer_links e
      join boss_private.wave2_invitations i on i.id = e.invitation_id and i.kind = 'household_viewer'
      join public.household_memberships s on s.id = e.subject_membership_id and s.id = i.target_id
      join public.household_memberships r on r.id = e.recipient_membership_id and r.household_id = s.household_id
      join public.households h on h.id = s.household_id and h.status = 'active'
      join public.people child on child.id = s.person_id join public.people person on person.id = r.person_id
      where boss_private.engage_family_grantor(e.guardian_relationship_id, s.id) = i.inviter_person_id
        and boss_private.engage_family_recipient_email(r.id, s.household_id) is not null
        and (i.inviter_person_id = actor or (i.consumed_by = actor and r.person_id = actor
          and e.grant_revoked_at is null and i.revoked_at is null))
      order by i.issued_at desc, i.id limit 50
    ) rows;
    return jsonb_build_object('subjects', options, 'invitations', invites);
  end if;

  if p_action = 'issue' then
    subject := boss_private.engage_current_household_member(p_subject);
    recipient := boss_private.engage_current_household_member(p_recipient);
    select g.id into guardian_id from public.guardian_relationships g
    where g.guardian_person_id = actor and g.dependent_person_id = subject.person_id
      and boss_private.engage_family_grantor(g.id, subject.id) = actor
    order by g.verified_at desc, g.id limit 1;
    address := boss_private.engage_family_recipient_email(p_recipient, subject.household_id);
    if guardian_id is null or address is null or recipient.person_id in (actor, subject.person_id) then
      raise exception 'Household viewer access unavailable' using errcode = 'PT403';
    end if;
    invite_id := boss_private.wave2_issue_invitation('household_viewer', subject.id, address);
    insert into boss_private.engage_family_viewer_links
      (invitation_id, subject_membership_id, recipient_membership_id, guardian_relationship_id)
    values (invite_id, subject.id, recipient.id, guardian_id);
    return jsonb_build_object('id', invite_id);
  end if;

  if p_action = 'schedule' then
    select * into link from boss_private.engage_family_viewer_links e where e.invitation_id = p_invitation;
  else
    select * into link from boss_private.engage_family_viewer_links e where e.invitation_id = p_invitation for update;
  end if;
  select * into invite from boss_private.wave2_invitations i
    where i.id = link.invitation_id and i.kind = 'household_viewer' and i.target_id = link.subject_membership_id;
  if invite.id is null then raise exception 'Household viewer access unavailable' using errcode = 'PT403'; end if;

  if p_action = 'revoke' then
    if actor is distinct from invite.inviter_person_id and actor is distinct from invite.consumed_by then
      raise exception 'Household viewer access unavailable' using errcode = 'PT403';
    end if;
    if invite.consumed_at is null then
      perform boss_private.wave2_revoke_invitation('household_viewer', invite.id);
    else
      update boss_private.engage_family_viewer_links set grant_revoked_at = clock_timestamp()
      where invitation_id = invite.id and grant_revoked_at is null;
      if found then
        perform boss_private.wave2_invitation_audit(invite.id, invite.kind, 'viewer_grant.revoke');
      end if;
    end if;
    return jsonb_build_object('revoked', true);
  end if;

  subject := boss_private.engage_current_household_member(link.subject_membership_id);
  recipient := boss_private.engage_current_household_member(link.recipient_membership_id);
  if actor is distinct from recipient.person_id or invite.revoked_at is not null or link.grant_revoked_at is not null
    or boss_private.engage_family_grantor(link.guardian_relationship_id, subject.id) is distinct from invite.inviter_person_id
    or boss_private.engage_family_recipient_email(recipient.id, subject.household_id) is null then
    raise exception 'Household viewer access unavailable' using errcode = 'PT403';
  end if;

  if p_action = 'accept' then
    if invite.consumed_at is not null then
      raise exception 'Household viewer access unavailable' using errcode = 'PT403';
    end if;
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
      'engage_family_grant:' || invite.inviter_person_id || ':' || subject.id || ':' || actor, 0));
    invite := boss_private.wave2_consume_invitation('household_viewer', invite.id);
    for superseded_id in
      update boss_private.engage_family_viewer_links e set grant_revoked_at = clock_timestamp()
      from boss_private.wave2_invitations previous
      where e.invitation_id = previous.id and e.invitation_id <> invite.id and e.grant_revoked_at is null
        and e.subject_membership_id = subject.id and previous.kind = 'household_viewer'
        and previous.inviter_person_id = invite.inviter_person_id and previous.consumed_by = actor
      returning e.invitation_id
    loop
      perform boss_private.wave2_invitation_audit(superseded_id, invite.kind, 'viewer_grant.supersede');
    end loop;
    return jsonb_build_object('id', invite.id);
  end if;
  if invite.consumed_by is distinct from actor then
    raise exception 'Household viewer access unavailable' using errcode = 'PT403';
  end if;

  select coalesce(jsonb_agg(payload order by starts, event_id, occurrence_key), '[]') into schedule from (
    select e.id as event_id, occurrence.occurrence_key, occurrence.start_at as starts,
      jsonb_build_object('title', occurrence.title, 'team', t.name, 'starts', occurrence.start_at,
        'ends', occurrence.end_at, 'status', occurrence.status) payload
    from public.team_memberships m
    join public.teams t on (t.organization_id, t.id) = (m.organization_id, m.team_id) and t.status = 'active'
    join public.event_targets target on (target.organization_id, target.team_id) = (t.organization_id, t.id)
    join public.events e on (e.organization_id, e.id) = (target.organization_id, target.event_id)
    cross join lateral boss_private.calendar_occurrences(e, range_start, range_end) occurrence
    where m.person_id = subject.person_id and m.status = 'active'
      and m.starts_at <= now() and (m.ends_at is null or m.ends_at > now())
      and (m.participant_id is null or exists (select 1 from public.participants p
        where p.id = m.participant_id and p.status = 'active'))
      and boss_private.calendar_feature(t.organization_id, 'team_calendar')
      and e.visibility in ('public', 'authenticated', 'member') and e.publication_state = 'published'
      and e.status not in ('draft', 'archived')
    group by e.id, occurrence.occurrence_key, occurrence.title, occurrence.start_at,
      occurrence.end_at, occurrence.status, t.id, t.name
    order by occurrence.start_at, e.id, occurrence.occurrence_key limit 100
  ) rows;
  return jsonb_build_object('events', schedule);
end $$;
