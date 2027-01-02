-- Manual TEST install only on cfgezlchrknnmpluipjj. No provider or wallet references.
create table boss_private.j132_entries (
  org text not null check(org in ('district','other')),
  merchant text generated always as ('TEST-merchant-' || org) stored,
  bank text generated always as ('TEST-bank-' || org) stored,
  entry text not null check(entry ~ '^TEST-[A-Z0-9]{1,24}$'),
  sale text not null check(sale ~ '^TEST-[A-Z0-9]{1,24}$'),
  kind text not null check(kind in ('settlement','chargeback')),
  cents integer not null check(cents between 1 and 100000000),
  booked date not null,
  respond_by date,
  primary key(org,entry),
  unique(org,sale,kind),
  check((kind='settlement' and respond_by is null) or
    (kind='chargeback' and respond_by is not null and respond_by>=booked))
);
alter table boss_private.j132_entries enable row level security;
revoke all on boss_private.j132_entries from public,anon,authenticated,service_role;

create function boss_private.j132_record(p_org text,p_merchant text,p_entry text,p_sale text,
  p_kind text,p_cents integer,p_date date,p_due date default null)
returns text language plpgsql security invoker set search_path='' as $$
declare original boss_private.j132_entries; prior boss_private.j132_entries;
begin
  if p_org is null or p_org not in ('district','other') or p_merchant is distinct from 'TEST-merchant-'||p_org then
    raise exception 'Unknown TEST account' using errcode='PT403';
  end if;
  if p_kind='chargeback' then
    select * into original from boss_private.j132_entries where org=p_org and merchant=p_merchant
      and sale=p_sale and kind='settlement' for update;
    if not found or p_cents>original.cents or p_date<original.booked then
      raise exception 'Check transaction, amount and date' using errcode='PT422';
    end if;
  end if;
  insert into boss_private.j132_entries(org,entry,sale,kind,cents,booked,respond_by)
    values(p_org,p_entry,p_sale,p_kind,p_cents,p_date,p_due)
    on conflict (org,entry) do nothing;
  if found then return 'recorded'; end if;
  select * into strict prior from boss_private.j132_entries where org=p_org and entry=p_entry;
  if (prior.sale,prior.kind,prior.cents,prior.booked,prior.respond_by)
    is distinct from (p_sale,p_kind,p_cents,p_date,p_due) then
    raise exception 'Conflicting TEST entry' using errcode='PT409';
  end if;
  return 'replayed';
end $$;

create function boss_private.j132_read(p_org text,p_merchant text)
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'settlements',coalesce(jsonb_agg(jsonb_build_object('id',entry,'organizationId',org,
      'merchantRef',merchant,'bankRef',bank,'transactionRef',sale,'amountCents',cents,
      'date',booked,'status','settled') order by booked,entry) filter(where kind='settlement'),'[]'),
    'chargebacks',coalesce(jsonb_agg(jsonb_build_object('id',entry,'organizationId',org,
      'merchantRef',merchant,'transactionRef',sale,'amountCents',cents,'respondBy',respond_by,
      'status','open') order by respond_by,entry) filter(where kind='chargeback'),'[]'))
  from boss_private.j132_entries where org=p_org and merchant=p_merchant
$$;
revoke all on function boss_private.j132_record(text,text,text,text,text,integer,date,date),
  boss_private.j132_read(text,text) from public,anon,authenticated,service_role;
