-- Keep the campaign read and its existing module indicator. Authorize signed
-- board projections separately at their actual scope, or by the family relation.
do $migration$
declare
  definition text := pg_get_functiondef('boss_private.fundraising_read(jsonb)'::regprocedure);
  catalog_only text := $old$'money_board_available',false,'catalog'$old$;
  scoped_read text := $old$'money_board_available',org is not null and boss_private.fundraising_module(org,'money_board')$old$;
  participant_boards text := $old$from public.money_boards b where b.fundraiser_id=f.id$old$;
  other_boards text := $old$from public.money_boards b where b.campaign_id=c.id and b.fundraiser_id is null and mode='organization'and(team is null or b.team_id=team)and(unit is null or b.team_id in(select id from public.teams where parent_unit_id=unit))$old$;
begin
  if strpos(definition, catalog_only) = 0 or strpos(definition, scoped_read) = 0
    or strpos(definition, participant_boards) = 0 or strpos(definition, other_boards) = 0 then
    raise exception 'Expected fundraising read definition for Money Board permission enforcement';
  end if;

  definition := replace(definition, catalog_only,
    $new$'money_board_available',false,'can_view_money_boards',false,'catalog'$new$);
  definition := replace(definition, scoped_read, scoped_read ||
    $new$,'can_view_money_boards', mode='organization' and org is not null
    and boss_private.fundraising_module(org,'fundraising')
    and boss_private.fundraising_module(org,'money_board')
    and boss_private.fundraising_role(actor,'money_board.view',org,unit,team)$new$);

  definition := replace(definition, participant_boards, participant_boards ||
    $new$
      and boss_private.fundraising_module(f.organization_id,'money_board')
      and (
        (mode='organization' and boss_private.fundraising_role(actor,'money_board.view',f.organization_id,f.unit_id,f.team_id))
        or (mode='family' and boss_private.fundraising_related(actor,f))
      )$new$);
  definition := replace(definition, other_boards,
    $new$from public.money_boards b
      left join public.teams board_team on board_team.id=b.team_id and board_team.organization_id=c.organization_id
      where b.campaign_id=c.id and b.fundraiser_id is null and mode='organization'
      and (team is null or b.team_id=team)
      and (unit is null or b.unit_id=unit or board_team.parent_unit_id=unit)
      and boss_private.fundraising_module(c.organization_id,'money_board')
      and boss_private.fundraising_role(actor,'money_board.view',c.organization_id,coalesce(b.unit_id,board_team.parent_unit_id),b.team_id)$new$);

  execute definition;
end;
$migration$;
