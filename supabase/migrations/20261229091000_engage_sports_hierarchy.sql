-- Extend the existing signed Game Center feed. Only active school units with
-- an explicit league parent participate. A league filter never grants a role
-- on descendant teams. games_can_view and the roster gates still run per game.
do $migration$
declare
  definition text := pg_catalog.pg_get_functiondef('boss_private.games_read_phase5d(jsonb)'::regprocedure);
  before_sql text;
  after_sql text;
begin
  for before_sql, after_sql in select * from (values
    ($old$jsonb_build_object('id',t.id,'label',t.name) order by t.name,t.id),'[]') into teams$old$,
     $new$jsonb_build_object('id',t.id,'label',t.name,
       'unit_id',(select u.id from public.organization_units u
         where u.organization_id=org and u.id=t.parent_unit_id and u.status='active'),
       'season_id',t.season_id) order by t.name,t.id),'[]') into teams$new$),
    ($old$select coalesce(jsonb_agg(jsonb_build_object('id',u.id,'label',u.name) order by u.name,u.id),'[]') into units
 from(select * from public.organization_units u where u.organization_id=org and u.status='active' and(boss_private.games_role_permission(actor,'games.view',org) or exists(select 1 from jsonb_array_elements(teams) t join public.teams tm on tm.id=(t->>'id')::uuid where tm.parent_unit_id=u.id)) order by u.name,u.id limit 100)u;$old$,
     $new$with team_units as materialized (
       select distinct school.id, league.id as league_id
       from jsonb_array_elements(teams) choice
       join public.organization_units school on school.organization_id=org
         and school.id=(choice->>'unit_id')::uuid and school.status='active'
       left join public.organization_units league on school.unit_type='school'
         and league.organization_id=org and league.id=school.parent_unit_id
         and league.unit_type='league' and league.status='active'
     ), available as (
       select u.id, u.name, case when u.unit_type in ('league','school') then u.unit_type end as unit_type,
         parent.id as league_id
       from public.organization_units u
       left join public.organization_units parent on u.unit_type='school'
         and parent.organization_id=org and parent.id=u.parent_unit_id
         and parent.unit_type='league' and parent.status='active'
       where u.organization_id=org and u.status='active' and (
         boss_private.games_role_permission(actor,'games.view',org)
         or exists(select from team_units tu where u.id in (tu.id,tu.league_id))
       )
       order by u.name,u.id limit 100
     )
     select coalesce(jsonb_agg(jsonb_build_object('id',u.id,'label',u.name,
       'unit_type',u.unit_type,'league_id',u.league_id) order by u.name,u.id),'[]')
     into units from available u;$new$),
    ($old$and(unit is null or gg.parent_unit_id=unit or exists(select 1 from public.teams t where t.id=gg.opponent_team_id and t.parent_unit_id=unit))$old$,
     $new$and (unit is null or gg.parent_unit_id=unit
       or exists(select from public.teams t where t.id=gg.opponent_team_id and t.parent_unit_id=unit)
       or exists(
         select from public.organization_units school
         join public.organization_units league on league.organization_id=org
           and league.id=school.parent_unit_id and league.unit_type='league' and league.status='active'
         where school.organization_id=org and school.unit_type='school' and school.status='active'
           and league.id=unit and (school.id=gg.parent_unit_id
             or exists(select from public.teams t where t.id=gg.opponent_team_id and t.parent_unit_id=school.id))
       )
     )$new$)
  ) changes(old_fragment,new_fragment) loop
    if cardinality(string_to_array(definition,before_sql)) <> 2 then
      raise exception 'Unexpected Game Center read definition. Review the sports hierarchy migration.';
    end if;
    definition := replace(definition,before_sql,after_sql);
  end loop;
  execute definition;
end
$migration$;
