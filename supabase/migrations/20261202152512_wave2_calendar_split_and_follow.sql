create table boss_private.calendar_event_follows (
  person_id uuid not null references public.people(id),
  event_id uuid not null references public.events(id),
  created_at timestamptz not null default now(),
  primary key (person_id, event_id)
);
create index calendar_event_follows_event_idx on boss_private.calendar_event_follows(event_id, person_id);
alter table boss_private.calendar_event_follows enable row level security;
revoke all on boss_private.calendar_event_follows from public, anon, authenticated, service_role, boss_payment_worker;

create table boss_private.calendar_series_splits (
  following_event_id uuid primary key references public.events(id),
  original_event_id uuid not null references public.events(id),
  occurrence_key text not null,
  unique (original_event_id, occurrence_key),
  check (following_event_id <> original_event_id)
);
alter table boss_private.calendar_series_splits enable row level security;
revoke all on boss_private.calendar_series_splits from public, anon, authenticated, service_role, boss_payment_worker;

create function boss_private.calendar_split_series(i jsonb, actor uuid, request uuid, replay_id uuid default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  original public.events;
  selected record;
  cutoff text := i->>'occurrence_key';
  before_count integer;
  following_count integer;
  original_rule jsonb;
  remaining_rule jsonb;
  targets jsonb;
  reminders jsonb;
  game jsonb;
  after_command jsonb;
  result jsonb;
  new_event_id uuid;
  new_event public.events;
  following_exceptions public.event_occurrence_exceptions[];
begin
  perform boss_private.calendar_validate_input(i,
    array['event_id','occurrence_key','expected_version','title','instructions'],
    array['event_id','occurrence_key','expected_version','title']);
  if cutoff !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}$' then
    raise exception 'Invalid original occurrence key' using errcode='PT422';
  end if;
  select * into original from public.events where id=(i->>'event_id')::uuid for update;
  if not found or not boss_private.calendar_can_manage_event('events.manage',original.id)
    or not boss_private.calendar_feature(original.organization_id,'recurrence')
    or (original.publication_state='published' and (
      not boss_private.calendar_feature(original.organization_id,'public_schedules')
      or not boss_private.calendar_can_manage_event('events.publish',original.id))) then
    raise exception 'Access denied' using errcode='PT403';
  end if;
  if replay_id is not null then
    if not boss_private.calendar_can_manage_event('events.create',replay_id)
      or (exists(select 1 from public.events where id=replay_id and publication_state='published')
          and not boss_private.calendar_can_manage_event('events.publish',replay_id)) then
      raise exception 'Access denied' using errcode='PT403';
    end if;
    return null;
  end if;
  if original.recurrence is null or original.version<>(i->>'expected_version')::bigint then
    raise exception 'Reload and review this series' using errcode='PT409';
  end if;

  select * into selected from boss_private.calendar_expand(original.start_at,original.end_at,original.timezone,
    original.recurrence,original.start_at,original.start_at+interval '5 years 1 day') slot
  where slot.occurrence_key=cutoff;
  if not found then raise exception 'Invalid original occurrence key' using errcode='PT422'; end if;
  select count(*) filter (where slot.occurrence_key<cutoff), count(*) filter (where slot.occurrence_key>=cutoff)
  into before_count, following_count
  from boss_private.calendar_expand(original.start_at,original.end_at,original.timezone,
    original.recurrence,original.start_at,original.start_at+interval '5 years 1 day') slot;
  if before_count=0 then raise exception 'Edit the original series to change its first occurrence' using errcode='PT409'; end if;

  -- Bound records retain their current identity and cannot silently move.
  if exists(select 1 from public.games where event_id=original.id and occurrence_key>=cutoff)
    or exists(select 1 from public.attendance_responses where event_id=original.id and occurrence_key>=cutoff)
    or exists(select 1 from public.attendance_checkins where event_id=original.id and occurrence_key>=cutoff)
    or exists(select 1 from public.volunteer_shifts where event_id=original.id and occurrence_key>=cutoff)
    or exists(select 1 from public.registration_offerings where event_id=original.id)
    or exists(select 1 from public.charges where event_id=original.id) then
    raise exception 'Reconcile existing occurrence records before splitting' using errcode='PT409';
  end if;

  select jsonb_agg(jsonb_build_object('target_type',t.target_type,'target_id',t.target_id)
                   order by t.target_type,t.target_id) into targets
  from public.event_targets t where t.event_id=original.id;
  select coalesce(jsonb_agg(jsonb_build_object('minutes_before',r.minutes_before,'audience',r.audience,'enabled',r.enabled)
                   order by r.minutes_before,r.id),'[]'::jsonb) into reminders
  from public.event_reminders r where r.event_id=original.id;
  select to_jsonb(g)-'event_id'-'organization_id' into game
  from public.event_game_details g where g.event_id=original.id;

  original_rule := (original.recurrence-'until'-'count') || jsonb_build_object('count',before_count);
  remaining_rule := (original.recurrence-'until'-'count') || jsonb_build_object('count',following_count);
  after_command := jsonb_build_object('operation','event.create','input',jsonb_build_object(
    'organization_id',original.organization_id,'title',i->>'title',
    'instructions',case when i?'instructions' then i->>'instructions' else original.instructions end,
    'description',original.description,'event_type_key',original.event_type_key,
    'start_at',selected.start_at,'end_at',selected.end_at,'timezone',original.timezone,'all_day',original.all_day,
    'arrival_at',selected.start_at-(original.start_at-original.arrival_at),
    'status',original.status,'visibility',original.visibility,'publication_state',original.publication_state,
    'venue_id',original.venue_id,'resource_id',original.resource_id,'rsvp_mode',original.rsvp_mode,
    'audience',original.audience,'recurrence',remaining_rule,'targets',targets,'reminders',reminders,'game',game
  ));

  -- Compare the complete finite tail before changing rows. Original slots keep
  -- the same calendar-local keys across leap dates, weekday lists and DST.
  if (select array_agg(slot.occurrence_key order by slot.occurrence_key)
      from boss_private.calendar_expand(original.start_at,original.end_at,original.timezone,original.recurrence,
        original.start_at,original.start_at+interval '5 years 1 day') slot where slot.occurrence_key>=cutoff)
     is distinct from
     (select array_agg(slot.occurrence_key order by slot.occurrence_key)
      from boss_private.calendar_expand(selected.start_at,selected.end_at,original.timezone,remaining_rule,
        selected.start_at,selected.start_at+interval '5 years 1 day') slot) then
    raise exception 'The recurrence would change its original slots' using errcode='PT409';
  end if;

  update public.organizations set updated_at=updated_at where id=original.organization_id;
  perform boss_private.notification_cancel_reminders(original.id,original.organization_id);
  select array_agg(ex) into following_exceptions from public.event_occurrence_exceptions ex
  where ex.event_id=original.id and ex.is_active and ex.occurrence_key>=cutoff;
  update public.event_occurrence_exceptions set is_active=false, updated_by_person_id=actor, updated_at=now(),version=version+1
  where event_id=original.id and is_active and occurrence_key>=cutoff;
  update public.events
  set recurrence=original_rule, updated_by_person_id=actor, updated_at=now(), version=version+1
  where id=original.id;
  result := boss_private.calendar_command(after_command,actor,request);
  new_event_id := (result->>'resource_id')::uuid;

  -- Preserve exception history and established Attendance configuration.
  insert into public.event_occurrence_exceptions (
    organization_id,event_id,occurrence_key,override_start_at,override_end_at,override_arrival_at,
    status,title,instructions,created_by_person_id,updated_by_person_id
  )
  select organization_id,new_event_id,occurrence_key,override_start_at,override_end_at,override_arrival_at,
    status,title,instructions,actor,actor
  from unnest(following_exceptions);
  select * into new_event from public.events where id=new_event_id;
  if jsonb_array_length(boss_private.calendar_conflicts(new_event,targets,new_event_id,true))>0 then
    raise exception 'Calendar conflict requires authorized review' using errcode='PT409';
  end if;

  insert into public.event_attendance_settings (
    organization_id,event_id,response_deadline_at,deadline_offset_minutes,deadline_policy,change_policy,audience,updated_by_person_id
  )
  select organization_id,new_event_id,response_deadline_at,deadline_offset_minutes,deadline_policy,change_policy,audience,actor
  from public.event_attendance_settings where event_id=original.id;
  insert into boss_private.engage_outdoor_events(event_id,latitude,longitude)
  select new_event_id,latitude,longitude from boss_private.engage_outdoor_events where event_id=original.id;
  insert into boss_private.engage_rsvp_capacity(event_id,occurrence_key,capacity)
  select new_event_id,occurrence_key,capacity from boss_private.engage_rsvp_capacity
  where event_id=original.id and occurrence_key>=cutoff;
  delete from boss_private.engage_rsvp_capacity where event_id=original.id and occurrence_key>=cutoff;

  insert into boss_private.calendar_series_splits(following_event_id,original_event_id,occurrence_key)
  values (new_event_id,original.id,cutoff);
  insert into boss_private.calendar_event_follows(person_id,event_id)
  select person_id,new_event_id from boss_private.calendar_event_follows where event_id=original.id;
  insert into public.audit_events (
    organization_id,actor_person_id,actor_auth_user_id,action,resource_type,resource_id,scope_type,scope_id,request_id,before_data,after_data
  ) values (original.organization_id,actor,auth.uid(),'event.split_following','event',original.id,
    'organization',original.organization_id,request,jsonb_build_object('recurrence',original.recurrence,'version',original.version),
    jsonb_build_object('recurrence',original_rule,'version',original.version+1,'following_event_id',new_event_id,'occurrence_key',cutoff));
  return result;
end;
$$;
revoke all on function boss_private.calendar_split_series(jsonb,uuid,uuid,uuid) from public,anon,authenticated,service_role,boss_payment_worker;

create function boss_private.calendar_set_follow(i jsonb, actor uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare selected uuid := (i->>'event_id')::uuid;
begin
  perform boss_private.calendar_validate_input(i-'following',array['event_id'],array['event_id']);
  if jsonb_typeof(i->'following') is distinct from 'boolean' then raise exception 'Invalid Calendar follow' using errcode='PT422'; end if;
  -- Serialize against a split before changing follow state.
  perform 1 from public.events where id=selected for share;
  if (i->>'following')::boolean then
    if not boss_private.calendar_can_view_event(selected) or not exists (
      select 1 from public.events where id=selected and status not in ('draft','archived')
    ) then raise exception 'Access denied' using errcode='PT403'; end if;
    insert into boss_private.calendar_event_follows(person_id,event_id) values (actor,selected) on conflict do nothing;
  else
    delete from boss_private.calendar_event_follows where person_id=actor and event_id=selected;
  end if;
  return jsonb_build_object('resource_type','calendar_follow','resource_id',selected,'version',1);
end;
$$;
revoke all on function boss_private.calendar_set_follow(jsonb,uuid) from public,anon,authenticated,service_role,boss_payment_worker;

create or replace function boss_private.calendar_mutate(p_command jsonb,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_actor uuid;v_hash bytea;r boss_private.calendar_operation_receipts%rowtype;result jsonb;
begin
 v_actor:=boss_private.require_admin_actor();
 if p_request_id is null or p_command is null or octet_length(p_command::text)>32768 then raise exception 'Invalid calendar operation' using errcode='PT422';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('calendar-request:'||v_actor::text||':'||p_request_id::text,0));
 v_hash:=pg_catalog.sha256(pg_catalog.convert_to(p_command::text,'UTF8'));
 select * into r from boss_private.calendar_operation_receipts where actor_person_id=v_actor and request_id=p_request_id;
 if found then
  if r.input_hash<>v_hash then raise exception 'Conflicting calendar operation' using errcode='PT409';end if;
  case r.command->>'operation'
    when 'event.split_following' then
      perform boss_private.calendar_split_series(r.command->'input',v_actor,p_request_id,(r.result->>'resource_id')::uuid);
    when 'event.follow' then
      if (r.command->'input'->>'following')::boolean and not boss_private.calendar_can_view_event((r.result->>'resource_id')::uuid) then
        raise exception 'Access denied' using errcode='PT403';
      end if;
    else
      perform boss_private.calendar_command(r.command,v_actor,p_request_id,false,true,(r.result->>'resource_id')::uuid);
  end case;
  return r.result;
 end if;
 perform boss_private.calendar_validate_input(p_command,array['operation','input'],array['operation','input']);
 result:=case p_command->>'operation'
   when 'event.split_following' then boss_private.calendar_split_series(p_command->'input',v_actor,p_request_id)
   when 'event.follow' then boss_private.calendar_set_follow(p_command->'input',v_actor)
   else boss_private.calendar_command(p_command,v_actor,p_request_id)
 end || jsonb_build_object('request_id',p_request_id);
 insert into boss_private.calendar_operation_receipts(actor_person_id,request_id,input_hash,command,result) values(v_actor,p_request_id,v_hash,p_command,result);
 return result;
exception
 when sqlstate 'PT401' or sqlstate 'PT403' or sqlstate 'PT409' or sqlstate 'PT422' then raise;
 when unique_violation or exclusion_violation or serialization_failure or deadlock_detected then raise exception 'Conflicting calendar operation' using errcode='PT409';
 when others then raise exception 'Invalid calendar operation' using errcode='PT422';
end;$$;

create function boss_private.calendar_read_followed(p_query jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  payload jsonb;
  actor uuid;
  follows jsonb;
begin
  actor := boss_private.require_admin_actor();
  payload := boss_private.calendar_read(p_query);
  select coalesce(jsonb_agg(f.event_id order by f.event_id),'[]'::jsonb) into follows
  from boss_private.calendar_event_follows f
  join (select distinct (item->>'event_id')::uuid as event_id
        from jsonb_array_elements(payload->'occurrences') item) visible using (event_id)
  where f.person_id=actor;
  return payload || jsonb_build_object('followed_event_ids',follows);
end;
$$;
revoke all on function boss_private.calendar_read_followed(jsonb) from public,anon,authenticated,service_role,boss_payment_worker;
grant execute on function boss_private.calendar_read_followed(jsonb) to authenticated;

create or replace function public.boss_calendar_read(p_query jsonb) returns jsonb
language sql stable security invoker set search_path='' as $$
  select boss_private.calendar_read_followed(p_query)
$$;
