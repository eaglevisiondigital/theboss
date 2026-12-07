-- A household viewer may see a narrow schedule for one authorized dependent.
-- This record never becomes a household member, role, guardian or Wallet grant.
create table boss_private.engage_family_viewer_links (
  invitation_id uuid primary key references boss_private.wave2_invitations(id),
  subject_membership_id uuid not null references public.household_memberships(id),
  recipient_membership_id uuid not null references public.household_memberships(id),
  guardian_relationship_id uuid not null references public.guardian_relationships(id),
  grant_revoked_at timestamptz,
  check (subject_membership_id <> recipient_membership_id)
);
create index engage_family_viewer_subject_idx on boss_private.engage_family_viewer_links(subject_membership_id);
create index engage_family_viewer_recipient_idx on boss_private.engage_family_viewer_links(recipient_membership_id);
create index engage_family_viewer_guardian_idx on boss_private.engage_family_viewer_links(guardian_relationship_id);

create table boss_private.engage_supporter_follows (
  person_id uuid not null references public.people(id),
  team_id uuid not null references public.teams(id),
  followed_at timestamptz not null default clock_timestamp(),
  primary key (person_id, team_id)
);
create index engage_supporter_follows_team_idx on boss_private.engage_supporter_follows(team_id);

alter table boss_private.engage_family_viewer_links enable row level security;
alter table boss_private.engage_supporter_follows enable row level security;
revoke all on boss_private.engage_family_viewer_links, boss_private.engage_supporter_follows
  from public, anon, authenticated, service_role, boss_payment_worker;

create function boss_private.engage_family_merchant(p_person uuid) returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.merchant_access_assignments a where a.person_id = p_person
    and a.status = 'active' and a.starts_at <= now() and (a.ends_at is null or a.ends_at > now()))
  or exists (select 1 from public.merchant_staff_assignments a where a.person_id = p_person
    and a.status = 'active' and a.starts_at <= now() and (a.ends_at is null or a.ends_at > now()))
  or exists (select 1 from public.merchant_sales_assignments a where a.person_id = p_person
    and a.status = 'active' and a.starts_at <= now() and (a.ends_at is null or a.ends_at > now()))
  or exists (select 1 from public.role_assignments a join public.roles r on r.id = a.role_id and r.status = 'active'
    where a.person_id = p_person and a.status = 'active' and a.starts_at <= now() and (a.ends_at is null or a.ends_at > now())
      and r.key in ('merchant_network_staff', 'merchant_owner', 'merchant_admin', 'location_manager',
        'offer_editor', 'redemption_clerk', 'support_reviewer', 'sales_rep', 'regional_manager'))
$$;

create function boss_private.engage_current_household_member(p_membership uuid)
returns public.household_memberships language sql stable security invoker set search_path = '' as $$
  select m.* from boss_private.effective_household_memberships m
  join public.households h on h.id = m.household_id and h.status = 'active'
  join public.people p on p.id = m.person_id and p.status = 'active'
  where m.id = p_membership and m.status = 'active' and m.starts_at <= now()
    and (m.ends_at is null or m.ends_at > now())
$$;

create function boss_private.engage_family_grantor(p_guardian uuid, p_subject uuid)
returns uuid language sql stable security invoker set search_path = '' as $$
  select g.guardian_person_id from boss_private.effective_guardian_relationships g
  join boss_private.engage_current_household_member(p_subject) subject
    on subject.person_id = g.dependent_person_id
  where g.id = p_guardian and g.authority_status = 'active' and g.can_manage_profile
    and g.verified_at <= now() and g.starts_at <= now() and (g.ends_at is null or g.ends_at > now())
    and boss_private.notification_person_active(g.guardian_person_id)
    and not boss_private.engage_family_merchant(g.guardian_person_id)
    and not boss_private.guardianship_restricted(g.guardian_person_id, subject.person_id, subject.household_id)
    and exists (select 1 from boss_private.effective_household_memberships m
      where m.household_id = subject.household_id and m.person_id = g.guardian_person_id
        and m.status = 'active' and m.starts_at <= now() and (m.ends_at is null or m.ends_at > now()))
$$;

create function boss_private.engage_family_recipient_email(p_recipient uuid, p_household uuid)
returns text language sql stable security invoker set search_path = '' as $$
  select boss_private.wave2_normalized_email(u.email)
  from boss_private.engage_current_household_member(p_recipient) m
  join public.user_accounts a on a.person_id = m.person_id and a.account_status = 'active'
  join auth.users u on u.id = a.auth_user_id and u.email_confirmed_at <= now()
  where m.household_id = p_household and boss_private.notification_person_active(m.person_id)
    and not boss_private.comm_is_minor(m.person_id)
    and not boss_private.engage_family_merchant(m.person_id)
$$;

create function boss_private.engage_family_viewers(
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
          when i.consumed_at is not null then 'accepted' else 'pending' end) payload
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

create function boss_private.engage_public_supporter_team(p_team uuid) returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (
    select 1 from public.teams t
    join public.event_targets target on (target.organization_id, target.team_id) = (t.organization_id, t.id)
    join public.events e on (e.organization_id, e.id) = (target.organization_id, target.event_id)
    where t.id = p_team and t.status = 'active' and t.visibility = 'public'
      and e.visibility = 'public' and e.publication_state = 'published' and e.status not in ('draft', 'archived')
      and boss_private.calendar_feature(t.organization_id, 'public_schedules')
      and boss_private.calendar_feature(t.organization_id, 'team_calendar')
  )
$$;

create function boss_private.engage_team_follow(p_action text, p_team uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_admin_actor();
  teams jsonb;
begin
  if p_action is null or p_action not in ('read', 'follow', 'unfollow', 'gear')
    or (p_action <> 'read' and p_team is null) then
    raise exception 'Invalid team action' using errcode = 'PT422';
  end if;
  if p_action = 'gear' then
    if boss_private.engage_family_merchant(actor) or not boss_private.engage_team_viewer(actor, p_team) then
      raise exception 'Team gear unavailable' using errcode = 'PT403';
    end if;
    return (select jsonb_build_object('team', t.name) from public.teams t where t.id = p_team);
  end if;
  if p_action = 'follow' then
    if not boss_private.engage_public_supporter_team(p_team) then
      raise exception 'Team unavailable' using errcode = 'PT403';
    end if;
    insert into boss_private.engage_supporter_follows(person_id, team_id)
    values (actor, p_team) on conflict do nothing;
    return jsonb_build_object('followed', true);
  end if;
  if p_action = 'unfollow' then
    delete from boss_private.engage_supporter_follows where person_id = actor and team_id = p_team;
    return jsonb_build_object('followed', false);
  end if;
  select coalesce(jsonb_agg(payload order by followed desc, name, id), '[]') into teams from (
    select jsonb_build_object('id', t.id, 'name', t.name, 'followed', f.team_id is not null) payload,
      t.id, t.name, f.team_id is not null as followed
    from public.teams t
    left join boss_private.engage_supporter_follows f on f.team_id = t.id and f.person_id = actor
    where t.status = 'active' and t.visibility = 'public'
      and (p_team is null or t.id = p_team)
      and boss_private.engage_public_supporter_team(t.id)
    order by followed desc, t.name, t.id limit 100
  ) rows;
  return jsonb_build_object('teams', teams);
end $$;

create function public.boss_engage_family_viewers(
  p_action text, p_invitation uuid default null, p_subject uuid default null, p_recipient uuid default null
) returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.engage_family_viewers(p_action, p_invitation, p_subject, p_recipient)
$$;
create function public.boss_engage_team_follow(p_action text, p_team uuid default null)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.engage_team_follow(p_action, p_team)
$$;

revoke all on function boss_private.engage_family_merchant(uuid),
  boss_private.engage_current_household_member(uuid), boss_private.engage_family_grantor(uuid,uuid),
  boss_private.engage_family_recipient_email(uuid,uuid), boss_private.engage_public_supporter_team(uuid),
  boss_private.engage_family_viewers(text,uuid,uuid,uuid), boss_private.engage_team_follow(text,uuid),
  public.boss_engage_family_viewers(text,uuid,uuid,uuid), public.boss_engage_team_follow(text,uuid)
  from public, anon, authenticated, service_role, boss_payment_worker;
grant execute on function boss_private.engage_family_viewers(text,uuid,uuid,uuid),
  boss_private.engage_team_follow(text,uuid), public.boss_engage_family_viewers(text,uuid,uuid,uuid),
  public.boss_engage_team_follow(text,uuid) to authenticated;
