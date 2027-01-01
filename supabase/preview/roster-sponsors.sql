-- Synthetic preview only. Teams with no parent unit cannot use unit-based imports.
-- Keep existing import and transfer privileges unchanged. Add read-only lists.
create function boss_private.review_roster(p_organization uuid,p_team uuid,p_offset integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=boss_private.require_admin_actor(); result jsonb; extra jsonb; members jsonb;
begin
  if p_organization is null or p_team is not null and not exists(
    select 1 from public.teams where id=p_team and organization_id=p_organization and parent_unit_id is null
  ) then return boss_private.roster_read(p_organization,p_team,p_offset); end if;
  result:=boss_private.roster_read(p_organization,null,p_offset);
  select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'label',t.name,'unit','Organization','read_only',true) order by t.name,t.id),'[]')
    into extra from public.teams t where t.organization_id=p_organization and t.parent_unit_id is null and t.status='active'
    and exists(select 1 from public.organization_memberships m where m.organization_id=p_organization and m.person_id=actor
      and m.status='active' and m.starts_at<=now() and (m.ends_at is null or m.ends_at>now()))
    and boss_private.has_permission('organization.members.manage',p_organization)
    and boss_private.has_permission('participant.profile.manage',p_organization,null,t.id)
    and boss_private.has_permission('team.roster.manage',p_organization,null,t.id);
  result:=jsonb_set(result,'{teams}',extra||(result->'teams'));
  if p_team is null then return result; end if;
  if not exists(select 1 from jsonb_array_elements(extra) x where x->>'id'=p_team::text)
    then raise exception 'Team access denied' using errcode='PT403'; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.label,x.id),'[]') into members from (
    select m.id,p.display_name as label,m.jersey_number,m.position_label
    from public.team_memberships m join public.people p on p.id=m.person_id and p.status='active'
      join public.participants a on a.id=m.participant_id and a.person_id=p.id and a.status='active'
    where m.team_id=p_team and m.organization_id=p_organization and m.membership_type='athlete' and m.status='active'
      and m.starts_at<=now() and (m.ends_at is null or m.ends_at>now())
    order by p.display_name,m.id limit 51 offset p_offset
  )x;
  return jsonb_set(result,'{members}',members);
end $$;
create or replace function public.boss_roster_read(p_organization uuid,p_team uuid,p_offset integer)
returns jsonb language sql stable security invoker set search_path='' as $$
 select boss_private.review_roster(p_organization,p_team,p_offset)
$$;
revoke all on function boss_private.review_roster(uuid,uuid,integer) from public,anon,service_role;
grant execute on function boss_private.review_roster(uuid,uuid,integer) to authenticated;

create table boss_private.review_sponsors(
 id uuid primary key default gen_random_uuid(),
 campaign_id uuid not null references public.fundraising_campaigns,
 name text not null check(length(name) between 1 and 90 and name !~ '[<>[:cntrl:]]'),
 tier text not null check(tier in ('platinum','gold','silver','bronze')),
 revision integer not null default 1, actor_id uuid not null references public.people,
 removed boolean not null default false
);
create unique index review_sponsor_names on boss_private.review_sponsors(campaign_id,lower(name)) where not removed;
alter table boss_private.review_sponsors enable row level security;
revoke all on boss_private.review_sponsors from public,anon,authenticated,service_role;

create function boss_private.review_sponsor(command jsonb) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare actor uuid:=boss_private.require_admin_actor(); org uuid:=(command->>'org')::uuid;
  campaign uuid:=(command->>'campaign')::uuid; op text:=command->>'action'; result jsonb;
  sponsor_name text:=regexp_replace(trim(command->>'name'),' +',' ','g');
begin
  if not boss_private.fundraising_module(org,'fundraising') or not boss_private.has_permission('organization.manage',org)
    or not boss_private.fundraising_role(actor,'fundraising.manage',org) then
    raise exception 'Organization access denied' using errcode='PT403';end if;
  if op='list' then
    select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'sponsors',(
      select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'tier',s.tier,'revision',s.revision)
        order by array_position(array['platinum','gold','silver','bronze'],s.tier),lower(s.name)),'[]')
      from boss_private.review_sponsors s where s.campaign_id=c.id and not s.removed)) order by c.name),'[]')
      into result from public.fundraising_campaigns c where c.organization_id=org and c.status in('draft','active','scheduled')
        and c.ends_at>now();
    return result;
  end if;
  if op is null or op not in ('add','update','remove') or (op<>'remove' and
    (sponsor_name is null or sponsor_name !~ '[[:alnum:]]' or length(sponsor_name)>90 or sponsor_name ~ '[<>[:cntrl:]]'
    or coalesce(command->>'tier','') not in ('platinum','gold','silver','bronze'))) then
    raise exception 'Invalid sponsor' using errcode='PT422';end if;
  perform 1 from public.fundraising_campaigns c where c.id=campaign and c.organization_id=org
    and c.status in('draft','active','scheduled') and c.ends_at>now() for update;
  if not found then raise exception 'Campaign unavailable' using errcode='PT403';end if;
  if op='add' then
    insert into boss_private.review_sponsors(campaign_id,name,tier,actor_id)
      values(campaign,sponsor_name,command->>'tier',actor)
      returning jsonb_build_object('id',id,'revision',revision) into result;
  else
    update boss_private.review_sponsors set name=case when op='remove' then name else sponsor_name end,
      tier=case when op='remove' then tier else command->>'tier' end,removed=op='remove',actor_id=actor,revision=revision+1
      where id=(command->>'id')::uuid and campaign_id=campaign and not removed and revision=(command->>'revision')::int
      returning jsonb_build_object('id',id,'revision',revision) into result;
    if not found then raise exception 'Stale sponsor' using errcode='PT409';end if;
  end if;
  return result;
exception when unique_violation then raise exception 'Duplicate sponsor' using errcode='PT409';
when invalid_text_representation or numeric_value_out_of_range then raise exception 'Invalid input' using errcode='PT422';
end $$;
create function public.boss_review_sponsor(command jsonb) returns jsonb
language sql volatile security invoker set search_path='' as $$select boss_private.review_sponsor(command)$$;
revoke all on function public.boss_review_sponsor(jsonb),boss_private.review_sponsor(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.boss_review_sponsor(jsonb),boss_private.review_sponsor(jsonb) to authenticated;
