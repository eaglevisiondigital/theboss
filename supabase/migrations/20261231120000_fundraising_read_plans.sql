-- Cache the query plan for repeated role and module checks on a campaign page.
-- Never cache an authorization result. Preserve the volatile, clock-based
-- predicates, argument defaults, empty search path, ownership and grants.
create or replace function boss_private.fundraising_role(actor uuid,k text,org uuid,unit uuid default null,team uuid default null)returns boolean language plpgsql volatile security definer set search_path='' as $$
begin
  return (select k in('fundraising.view','fundraising.create','fundraising.manage','fundraising.publish','fundraising.financial_view','money_board.view','money_board.manage')
 and exists(select 1 from public.people where id=actor and status='active')and exists(select 1 from public.organizations where id=org and status='active')
 and(team is null or exists(select 1 from public.teams t where t.id=team and t.organization_id=org and t.status='active'and t.parent_unit_id is not distinct from unit))
 and(unit is null or exists(select 1 from public.organization_units u where u.id=unit and u.organization_id=org and u.status='active'))
 and exists(select 1 from public.role_assignments a join public.roles r on r.id=a.role_id and r.status='active'join public.role_permissions rp on rp.role_id=r.id join public.permissions p on p.id=rp.permission_id and p.key=k and p.status='active'
 where a.person_id=actor and a.status='active'and a.starts_at<=clock_timestamp()and(a.ends_at is null or a.ends_at>clock_timestamp())and(
 a.scope_type='platform'and a.scope_id is null and a.organization_id is null and(r.key in('super_administrator','platform_administrator')or exists(select 1 from public.organization_memberships m where m.person_id=actor and m.organization_id=org and m.status='active'and m.starts_at<=clock_timestamp()and(m.ends_at is null or m.ends_at>clock_timestamp())))
 or a.organization_id=org and(
 a.scope_type='organization'and a.scope_id=org and exists(select 1 from public.organization_memberships m where m.person_id=actor and m.organization_id=org and m.status='active'and m.starts_at<=clock_timestamp()and(m.ends_at is null or m.ends_at>clock_timestamp()))
 or a.scope_type='organization_unit'and unit is not null and a.scope_id=unit and exists(select 1 from public.organization_memberships m where m.person_id=actor and m.organization_id=org and m.status='active'and m.starts_at<=clock_timestamp()and(m.ends_at is null or m.ends_at>clock_timestamp()))
 or a.scope_type='team'and team is not null and a.scope_id=team and exists(select 1 from public.team_memberships m where m.person_id=actor and m.team_id=team and m.organization_id=org and m.status='active'and m.starts_at<=clock_timestamp()and(m.ends_at is null or m.ends_at>clock_timestamp()))))));
end
$$;

create or replace function boss_private.fundraising_module(org uuid,k text)returns boolean language plpgsql volatile security definer set search_path='' as $$
begin
  return (select k in('fundraising','money_board')and exists(select 1 from public.organization_modules m join public.modules c on c.id=m.module_id and c.key=k and c.status='active'join public.organizations o on o.id=m.organization_id and o.status='active'
 where m.organization_id=org and m.status='active'and m.starts_at<=clock_timestamp()and(m.ends_at is null or m.ends_at>clock_timestamp())));
end
$$;

create or replace function boss_private.fundraising_eligible(f public.fundraising_fundraisers)returns boolean language plpgsql volatile security definer set search_path='' as $$
begin
  return (select f.status in('pending','active')and f.starts_at<=clock_timestamp()and(f.ends_at is null or f.ends_at>clock_timestamp())
 and exists(select 1 from public.participants p join public.people person on person.id=p.person_id and person.status='active'where p.id=f.participant_id and p.person_id=f.person_id and p.status='active')
 and exists(select 1 from public.organization_memberships m where m.organization_id=f.organization_id and m.person_id=f.person_id and m.status='active'and m.starts_at<=clock_timestamp()and(m.ends_at is null or m.ends_at>clock_timestamp()))
 and(f.team_id is null or exists(select 1 from public.team_memberships m where m.organization_id=f.organization_id and m.team_id=f.team_id and m.person_id=f.person_id and m.participant_id=f.participant_id and m.status='active'and m.starts_at<=clock_timestamp()and(m.ends_at is null or m.ends_at>clock_timestamp()))));
end
$$;
