-- Keep the signed reads and their existing guardian, role and module checks.
-- As in the operational sports migration, fail on a changed function body
-- rather than silently replacing an unrelated predicate or skipping a change.
do $migration$
declare
  signature regprocedure;
  definition text;
  anchor text;
  replacement text;
begin
  for signature, anchor, replacement in select * from (values
    -- A team room should never default the composer to an organization or
    -- another squad. Apply the filter before the target and candidate limits.
    ('boss_private.comm_read(jsonb)'::regprocedure,
      $old$where boss_private.comm_permission(actor,'announcements.send',org,kind,id) or boss_private.comm_can_create(actor,org,'group',kind,id) or boss_private.comm_permission(actor,'communications.manage',org,kind,id) order by label,id limit 100$old$,
      $new$where (team is null or view_name <> 'messages' or (kind = 'team' and id = team))
        and (boss_private.comm_permission(actor,'announcements.send',org,kind,id)
          or boss_private.comm_can_create(actor,org,'group',kind,id)
          or boss_private.comm_permission(actor,'communications.manage',org,kind,id))
        order by label,id limit 100$new$),
    -- The relationship predicate intentionally excludes coaches. For a team
    -- conversation, offer a staff member only with a current team membership
    -- and the same permission that comm_validate_members checks on submit.
    ('boss_private.comm_read(jsonb)'::regprocedure,
      $old$and boss_private.comm_context_related(p.id,org,a->>'scope_type',(a->>'scope_id')::uuid)) order by p.display_name,p.id limit 100$old$,
      $new$and (boss_private.comm_context_related(p.id,org,a->>'scope_type',(a->>'scope_id')::uuid)
        or (view_name = 'messages' and team is not null and a->>'scope_type' = 'team'
          and a->>'scope_id' = team::text
          and boss_private.comm_permission(p.id,'communications.view',org,'team',team)
          and exists (select 1 from public.team_memberships tm
            where tm.organization_id = org and tm.team_id = team and tm.person_id = p.id
              and tm.status = 'active' and tm.starts_at <= now() and (tm.ends_at is null or tm.ends_at > now())
              and tm.membership_type in ('coach','head_coach','assistant_coach','staff','team_staff')))))
        order by p.display_name,p.id limit 100$new$),
    -- Do not send a volunteer link to a room viewer without shift access.
    ('boss_private.engage_team_read(uuid)'::regprocedure,
      $old$'can_manage', can_manage,$old$,
      $new$'can_manage', can_manage,
      'show_volunteers', boss_private.volunteer_feature(team.organization_id,'volunteers')
        and (boss_private.volunteer_person_eligible(actor,team.organization_id,'team',p_team)
          or boss_private.volunteer_permission(actor,'volunteers.view',team.organization_id,'team',p_team)),$new$),
    -- The shift list already applies team and event filters. Keep them when
    -- a parent switches to My commitments from the same event.
    ('boss_private.volunteer_read(jsonb)'::regprocedure,
      $old$where a.person_id=actor and vs.organization_id=org and vs.start_at<v_to and vs.end_at>v_from and boss_private.volunteer_can_view_shift(vs.id,actor)$old$,
      $new$where a.person_id=actor and vs.organization_id=org and vs.start_at<v_to and vs.end_at>v_from
        and (team is null or vs.team_id=team) and (ev is null or vs.event_id=ev)
        and (unit is null or vs.organization_unit_id=unit or exists (
          select 1 from public.teams t where t.id=vs.team_id and t.parent_unit_id=unit))
        and boss_private.volunteer_can_view_shift(vs.id,actor)$new$)
  ) edits loop
    definition := pg_catalog.pg_get_functiondef(signature);
    if cardinality(string_to_array(definition, anchor)) <> 2 then
      raise exception 'Expected one Engage projection in %', signature;
    end if;
    execute replace(definition, anchor, replacement);
  end loop;
end
$migration$;
