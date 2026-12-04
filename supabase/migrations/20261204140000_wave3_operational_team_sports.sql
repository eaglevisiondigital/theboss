-- Operational team classification uses existing team authorization and has no
-- effect on Game Center, scoring, stat permissions, or feature access.
alter table public.teams
  add column operational_sport text,
  add constraint teams_operational_sport_check
    check (operational_sport in ('track_and_field', 'swimming', 'cheerleading'));

do $migration$
declare
  definition text := pg_catalog.pg_get_functiondef(
    'boss_private.admin_mutate_command(text,jsonb,uuid,uuid,boolean,uuid)'::regprocedure);
  old_sql text;
  new_sql text;
begin
  for old_sql, new_sql in select * from (values
    ($sql$array['organization_id','parent_unit_id','season_id','name','short_name','slug','status','visibility']$sql$,
     $sql$array['organization_id','parent_unit_id','season_id','name','short_name','slug','status','visibility','operational_sport']$sql$),
    ($sql$array['id','name','short_name','slug','status','visibility']$sql$,
     $sql$array['id','name','short_name','slug','status','visibility','operational_sport']$sql$),
    ($sql$insert into public.teams(id,organization_id,parent_unit_id,season_id,name,short_name,slug,status,visibility)$sql$,
     $sql$insert into public.teams(id,organization_id,parent_unit_id,season_id,name,short_name,slug,status,visibility,operational_sport)$sql$),
    ($sql$coalesce((i->>'visibility')::text,'private'));$sql$,
     $sql$coalesce((i->>'visibility')::text,'private'),i->>'operational_sport');$sql$),
    ($sql$else r.visibility end where id=v_id;$sql$,
     $sql$else r.visibility end,
      operational_sport=case when i?'operational_sport' then i->>'operational_sport' else r.operational_sport end
      where id=v_id;$sql$)
  ) as patches(old_fragment, new_fragment) loop
    if cardinality(string_to_array(definition, old_sql)) <> 2 then
      raise exception 'Expected exactly one team mutation fragment: %', old_sql;
    end if;
    definition := replace(definition, old_sql, new_sql);
  end loop;
  execute definition;
end
$migration$;

do $migration$
declare
  signature regprocedure;
  definition text;
  anchor constant text := $sql$'visibility',t.visibility)$sql$;
begin
  foreach signature in array array[
    'public.boss_admin_read(text,uuid,text)'::regprocedure,
    'boss_private.admin_platform_records(text,uuid)'::regprocedure
  ] loop
    definition := pg_catalog.pg_get_functiondef(signature);
    if cardinality(string_to_array(definition, anchor)) <> 2 then
      raise exception 'Expected exactly one team projection in %', signature;
    end if;
    execute replace(definition, anchor, $sql$'visibility',t.visibility,'operational_sport',t.operational_sport)$sql$);
  end loop;
end
$migration$;

do $migration$
declare
  definition text := pg_catalog.pg_get_functiondef('boss_private.engage_team_read(uuid)'::regprocedure);
  old_sql text;
  new_sql text;
begin
  for old_sql, new_sql in select * from (values
    ($sql$jsonb_build_object('id', id, 'name', name)$sql$,
     $sql$jsonb_build_object('id', id, 'name', name, 'operational_sport', operational_sport)$sql$),
    ($sql$select t.id, t.name from public.teams t$sql$,
     $sql$select t.id, t.name, t.operational_sport from public.teams t$sql$),
    ($sql$'organization_id', team.organization_id)$sql$,
     $sql$'organization_id', team.organization_id, 'operational_sport', team.operational_sport)$sql$)
  ) as patches(old_fragment, new_fragment) loop
    if cardinality(string_to_array(definition, old_sql)) <> 2 then
      raise exception 'Expected exactly one Engage team fragment: %', old_sql;
    end if;
    definition := replace(definition, old_sql, new_sql);
  end loop;
  execute definition;
end
$migration$;
