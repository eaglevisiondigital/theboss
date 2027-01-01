-- PR 100 synthetic noncash credit only. Not in the production migration path.
-- A wallet identifies the family. Each independent account identifies one child.
create table boss_private.review_child_accounts (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.boss_bucks_wallets,
  organization_id uuid not null references public.organizations,
  child_id uuid not null references public.people,
  benefit_from date not null,
  benefit_until date not null check (benefit_until > benefit_from),
  unique(wallet_id, organization_id, child_id, benefit_from)
);
create table boss_private.review_child_items (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references boss_private.review_child_accounts,
  label text not null check (length(label) between 1 and 96),
  amount_minor integer not null check (amount_minor <> 0),
  unique (account_id,id)
);
-- A positive item is a grant. Negative items are pre-assessed TEST fees.
-- A posting never takes a caller-specified amount or source account.
create table boss_private.review_child_entries (
  item_id uuid primary key,
  account_id uuid not null,
  actor uuid references public.people,
  posted_at timestamptz not null default clock_timestamp(),
  foreign key (account_id,item_id) references boss_private.review_child_items(account_id,id)
);
do $$
declare t text;
begin
  foreach t in array array['review_child_accounts','review_child_items','review_child_entries'] loop
    execute format('alter table boss_private.%I enable row level security',t);
    execute format('revoke all on boss_private.%I from public,anon,authenticated,service_role',t);
    execute format('create trigger preserve_history before update or delete on boss_private.%I for each row execute function boss_private.reject_audit_rewrite()',t);
    execute format('create trigger preserve_history_table before truncate on boss_private.%I for each statement execute function boss_private.reject_audit_rewrite()',t);
  end loop;
end $$;

create view boss_private.review_child_scope with (security_invoker=true) as
 select c.*,p.display_name,w.currency,a.person_id as guardian
 from boss_private.review_child_accounts c
 join public.people p on p.id=c.child_id and p.status='active'
 join public.boss_bucks_wallets w on w.id=c.wallet_id and w.status='active'
 join public.boss_bucks_access a on a.wallet_id=w.id and a.organization_id=c.organization_id
 join boss_private.effective_guardian_relationships g on g.id=a.guardian_relationship_id
   and g.dependent_person_id=c.child_id and g.guardian_person_id=a.person_id
 join public.organizations o on o.id=c.organization_id and o.status='active'
 where a.status='active' and a.access_kind='manager' and a.starts_at<=now() and (a.ends_at is null or a.ends_at>now())
   and g.authority_status='active' and g.can_manage_boss_bucks and g.verified_at<=now()
   and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
   and boss_private.bucks_guardian(a.person_id,c.child_id,w.household_id)
   and not exists (select 1 from unnest(array[a.person_id,c.child_id]) as required(person)
     where not exists(select 1 from public.organization_memberships m where m.person_id=required.person
       and m.organization_id=c.organization_id and m.status='active' and m.starts_at<=now()
       and (m.ends_at is null or m.ends_at>now())));
revoke all on boss_private.review_child_scope from public,anon,authenticated,service_role;

create function boss_private.review_child_ledger(command jsonb) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare
  actor_id uuid := boss_private.current_person_id();
  selected boss_private.review_child_scope%rowtype;
  fee boss_private.review_child_items%rowtype;
  action text := command->>'action';
  balance bigint;
  replay boolean := false;
  result jsonb;
begin
  if actor_id is null or not boss_private.rails_actor_current(actor_id) then
    raise exception 'Sign in required' using errcode='PT403';
  end if;
  if jsonb_typeof(command) is distinct from 'object' or action is null or action not in ('list','read','apply')
     or command - (case action when 'list' then array['action'] when 'read' then array['action','account','child']
       else array['action','account','child','fee'] end) <> '{}' then
    raise exception 'Unexpected command' using errcode='PT422';
  end if;
  if action='list' then
    return (select jsonb_build_object('accounts',coalesce(jsonb_agg(jsonb_build_object(
      'account',id,'child',child_id,'name',display_name,'organization',organization_id) order by display_name),'[]'))
      from boss_private.review_child_scope where guardian=actor_id and current_date>=benefit_from and current_date<benefit_until);
  end if;
  select * into selected from boss_private.review_child_scope
    where guardian=actor_id and id=(command->>'account')::uuid and child_id=(command->>'child')::uuid
    and current_date>=benefit_from and current_date<benefit_until;
  if not found then raise exception 'Child scope denied' using errcode='PT403'; end if;
  if action='apply' then
    -- Serialize competing fee requests for this child before re-reading the journal.
    perform 1 from boss_private.review_child_accounts where id=selected.id for update;
    if not exists(select 1 from boss_private.review_child_scope where id=selected.id and guardian=actor_id)
      then raise exception 'Authority ended' using errcode='PT403'; end if;
    select * into fee from boss_private.review_child_items where account_id=selected.id and id=(command->>'fee')::uuid and amount_minor<0;
    if not found then raise exception 'Fee scope denied' using errcode='PT403'; end if;
    replay:=exists(select 1 from boss_private.review_child_entries where item_id=fee.id);
    if not replay then
      select coalesce(sum(i.amount_minor),0) into balance from boss_private.review_child_entries e
        join boss_private.review_child_items i on i.id=e.item_id where e.account_id=selected.id;
      if balance + fee.amount_minor < 0 then raise exception 'Insufficient child funds' using errcode='PT409'; end if;
      insert into boss_private.review_child_entries(item_id,account_id,actor) values(fee.id,selected.id,actor_id);
    end if;
  end if;
  select jsonb_build_object('account',selected.id,'child',selected.child_id,'name',selected.display_name,
    'organization',selected.organization_id,'currency',selected.currency,'from',selected.benefit_from,
    'until',selected.benefit_until,'replayed',replay,
    'balance',coalesce(sum(i.amount_minor) filter(where e.item_id is not null),0),
    'entries',coalesce(jsonb_agg(jsonb_build_object('label',i.label,'amount',i.amount_minor,'posted',e.posted_at)
      order by e.posted_at,i.id) filter(where e.item_id is not null),'[]'),
    'fees',coalesce(jsonb_agg(jsonb_build_object('id',i.id,'label',i.label,'amount',-i.amount_minor)
      order by i.id) filter(where e.item_id is null and i.amount_minor<0),'[]'))
    into result from boss_private.review_child_items i left join boss_private.review_child_entries e on e.item_id=i.id
    where i.account_id=selected.id;
  return result;
exception when invalid_text_representation then raise exception 'Invalid identifier' using errcode='PT422';
end $$;
create function public.boss_child_ledger(command jsonb) returns jsonb
 language sql volatile security invoker set search_path='' as $$ select boss_private.review_child_ledger(command) $$;
revoke all on function public.boss_child_ledger(jsonb), boss_private.review_child_ledger(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.boss_child_ledger(jsonb), boss_private.review_child_ledger(jsonb) to authenticated;
