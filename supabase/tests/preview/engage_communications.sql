-- Included after the sports fixture, inside the pilot's rollback transaction.
-- Use the same signed RPCs and identifiers the Engage screens use.
select pg_temp.as_actor('admin');
set local role authenticated;
do $$
declare
  org uuid := pg_temp.pilot_id('org');
  team uuid := pg_temp.pilot_id('team');
  start_time timestamptz := date_trunc('day', now() at time zone 'UTC') at time zone 'UTC' + interval '3 days 16 hours';
  target jsonb := jsonb_build_object('organization_id',org,'scope_type','team','scope_id',team);
  inbox jsonb := public.boss_communications_read(jsonb_build_object('view','messages','organization_id',org,'team_id',team));
  thread uuid;
  practice uuid;
  duty uuid;
  shift uuid;
  message jsonb;
begin
  perform pg_temp.prove(jsonb_array_length(inbox->'targets') = 1
    and inbox #>> '{targets,0,scope_id}' = team::text
    and inbox #> '{targets,0,thread_kinds}' @> '["team_chat","group"]'
    and inbox->'candidates' @> jsonb_build_array(
      jsonb_build_object('id',pg_temp.pilot_id('guardian')),jsonb_build_object('id',pg_temp.pilot_id('coach')))
    and not (inbox->'candidates' @> jsonb_build_array(jsonb_build_object('id',pg_temp.pilot_id('outsider')))),
    'Team composer offers the selected team, its coach and the verified guardian');

  thread := (public.boss_communications_mutate(pg_temp.pilot_id('team-chat'),jsonb_build_object(
    'operation','thread.create','input',target || '{"title":"Practice updates","kind":"team_chat"}'::jsonb))->>'resource_id')::uuid;
  perform set_config('boss.pilot_team_chat', thread::text, true);
  message := jsonb_build_object('operation','message.send','input',
    jsonb_build_object('thread_id',thread,'body','Please bring a water bottle.'));
  perform public.boss_communications_mutate(pg_temp.pilot_id('team-message'),message);
  perform public.boss_communications_mutate(pg_temp.pilot_id('team-message'),message);

  thread := (public.boss_communications_mutate(pg_temp.pilot_id('group-chat'),jsonb_build_object(
    'operation','thread.create','input',target || jsonb_build_object('title','Practice helpers','kind','group',
      'members',jsonb_build_array(pg_temp.pilot_id('guardian')))))->>'resource_id')::uuid;
  perform set_config('boss.pilot_group_chat', thread::text, true);
  perform public.boss_communications_mutate(pg_temp.pilot_id('group-message'),jsonb_build_object(
    'operation','message.send','input',jsonb_build_object('thread_id',thread,'body','Can you help with check-in?')));

  perform public.boss_attendance_mutate(jsonb_build_object('operation','attendance.configure','input',
    jsonb_build_object('organization_id',org,'configuration','{"attendance":true,"rsvp":true,"guardian_rsvp":true}'::jsonb)),
    pg_temp.pilot_id('enable-guardian-rsvp'));
  practice := (public.boss_calendar_mutate(jsonb_build_object('operation','event.create','input',jsonb_build_object(
    'organization_id',org,'title','Calvary open practice','event_type_key','practice',
    'start_at',to_char(start_time at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'end_at',to_char((start_time + interval '1 hour') at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'timezone','UTC','status','scheduled','visibility','member','publication_state','unpublished',
    'rsvp_mode','required','audience',jsonb_build_array('participants','guardians'),
    'targets',jsonb_build_array(jsonb_build_object('target_type','team','target_id',team)))),
    pg_temp.pilot_id('practice')) ->> 'resource_id')::uuid;
  perform set_config('boss.pilot_practice', practice::text, true);

  duty := (public.boss_volunteers_mutate(pg_temp.pilot_id('check-in-role'),jsonb_build_object(
    'operation','role.upsert','input',jsonb_build_object('organization_id',org,'name','Welcome desk')))->>'resource_id')::uuid;
  shift := (public.boss_volunteers_mutate(pg_temp.pilot_id('check-in-shift'),jsonb_build_object(
    'operation','shift.upsert','input',target || jsonb_build_object('role_id',duty,'title','Check in families',
    'event_id',practice,'occurrence_key',to_char(start_time at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS'),
    'start_at',start_time - interval '15 minutes','end_at',start_time + interval '15 minutes',
    'visibility','members','status','open','capacity',1)))->>'resource_id')::uuid;
  perform set_config('boss.pilot_shift', shift::text, true);
end $$;
reset role;

select pg_temp.as_actor('guardian');
set local role authenticated;
do $$
declare
  team uuid := pg_temp.pilot_id('team');
  practice uuid := current_setting('boss.pilot_practice')::uuid;
  shift uuid := current_setting('boss.pilot_shift')::uuid;
  room jsonb := public.boss_engage_team_read(team);
  filters jsonb := jsonb_build_object('team_id',team,'organization_id',pg_temp.pilot_id('org'));
  dates jsonb := jsonb_build_object('from',now(),'to',now()+interval '7 days');
  report jsonb;
  occurrence text;
  game_event uuid;
  signup jsonb;
begin
  report := public.boss_communications_read(filters || jsonb_build_object(
    'view','messages','thread_id',current_setting('boss.pilot_team_chat')));
  perform pg_temp.prove(jsonb_array_length(report #> '{detail,messages}') = 1
    and report #>> '{detail,messages,0,body}' = 'Please bring a water bottle.'
    and report->'threads' @> '[{"title":"Practice updates"},{"title":"Practice helpers"}]',
    'Guardian sees both conversations and just one copy of the retried team message');
  report := public.boss_communications_read(filters || jsonb_build_object(
    'view','messages','thread_id',current_setting('boss.pilot_group_chat')));
  perform pg_temp.prove(report #>> '{detail,messages,0,body}' = 'Can you help with check-in?'
    and report #> '{detail,thread,operations}' ? 'message.send',
    'Group member can read and reply');
  perform public.boss_communications_mutate(pg_temp.pilot_id('guardian-reply'),jsonb_build_object(
    'operation','message.send','input',jsonb_build_object('thread_id',current_setting('boss.pilot_group_chat'),
      'body','Yes, I can help.')));

  select e->>'occurrence_key' into strict occurrence from jsonb_array_elements(room->'events') e
    where e->>'event_id'=practice::text;
  report := public.boss_calendar_read(filters || dates || '{"view":"team"}'::jsonb);
  perform pg_temp.prove(report->'occurrences' @> jsonb_build_array(jsonb_build_object(
    'event_id',practice,'occurrence_key',occurrence,'title','Calvary open practice')),
    'Calendar and the guardian team room show the same practice occurrence');

  perform public.boss_attendance_mutate(jsonb_build_object('operation','response.set','input',jsonb_build_object(
    'event_id',practice,'occurrence_key',occurrence,'person_id',pg_temp.pilot_id('athlete'),
    'participant_id',pg_temp.pilot_id('participant'),'subject_kind','participant',
    'status','attending','expected_version',0)),pg_temp.pilot_id('guardian-rsvp'));
  report := public.boss_attendance_read(filters || dates || jsonb_build_object(
    'view','family','event_id',practice,'occurrence_key',occurrence));
  perform pg_temp.prove(report->'occurrences' @> jsonb_build_array(jsonb_build_object(
    'event_id',practice,'subjects',jsonb_build_array(jsonb_build_object('person_id',pg_temp.pilot_id('athlete'),
    'response',jsonb_build_object('status','attending'))))),
    'Guardian RSVP is saved for the roster athlete');

  filters := filters || dates || jsonb_build_object('event_id',practice);
  report := public.boss_volunteers_read(filters || '{"view":"upcoming"}'::jsonb);
  perform pg_temp.prove(room->>'show_volunteers'='true' and report->'shifts' @> jsonb_build_array(jsonb_build_object(
    'id',shift,'role_label','Welcome desk','can_signup',true,'unfilled',1)),
    'Guardian can open the volunteer role and sign up for the practice shift');
  signup := jsonb_build_object('operation','assignment.signup','input',jsonb_build_object('shift_id',shift));
  perform public.boss_volunteers_mutate(pg_temp.pilot_id('guardian-shift'),signup);
  perform public.boss_volunteers_mutate(pg_temp.pilot_id('guardian-shift'),signup);
  report := public.boss_volunteers_read(filters || '{"view":"family"}'::jsonb);
  perform pg_temp.prove(report->'commitments' @> jsonb_build_array(jsonb_build_object(
    'id',shift,'filled',1,'unfilled',0,'can_signup',false,'my_assignment',jsonb_build_object('status','active')))
    and not (report #> '{commitments,0}' ? 'assignments'),
    'One active guardian commitment fills the shift without exposing another roster');
  select (e->>'event_id')::uuid into strict game_event from jsonb_array_elements(room->'events') e
    where e->>'event_id'<>practice::text;
  report := public.boss_volunteers_read(filters || jsonb_build_object('view','family','event_id',game_event));
  perform pg_temp.prove(report->'commitments' = '[]'::jsonb and report->'shifts' = '[]'::jsonb,
    'The game volunteer view excludes the practice commitment');
end $$;
reset role;

select pg_temp.as_actor('admin');
set local role authenticated;
select pg_temp.prove(public.boss_communications_read(jsonb_build_object(
  'thread_id',current_setting('boss.pilot_group_chat'))) #>> '{detail,messages,1,body}'='Yes, I can help.',
  'Organizer reads the guardian group reply');
reset role;

select pg_temp.as_actor('coach');
set local role authenticated;
do $$
begin
  perform public.boss_communications_read(jsonb_build_object('thread_id',current_setting('boss.pilot_group_chat')));
  raise exception 'A coach outside the group read the conversation';
exception when sqlstate 'PT403' then
  perform pg_temp.prove(true, 'Team role alone does not grant group access');
end $$;
reset role;

select pg_temp.as_actor('outsider');
set local role authenticated;
do $$
begin
  begin
    perform public.boss_communications_read(jsonb_build_object('thread_id',current_setting('boss.pilot_team_chat')));
    raise exception 'An outsider read the team chat';
  exception when sqlstate 'PT403' then
    perform pg_temp.prove(true, 'Outsider cannot read team messages');
  end;
  begin
    perform public.boss_volunteers_read(jsonb_build_object('shift_id',current_setting('boss.pilot_shift')));
    raise exception 'An outsider read the shift';
  exception when sqlstate 'PT403' then
    perform pg_temp.prove(true, 'Outsider cannot read the private shift');
  end;
end $$;
reset role;
