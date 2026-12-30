\set ON_ERROR_STOP on
begin;
set local statement_timeout = '8s';
\ir phase8a/fixture.sql

create function pg_temp.staff_portal(location text default null, extra jsonb default '{}')
returns jsonb language sql volatile as $$
  select public.boss_merchants_read(pg_temp.mi(jsonb_strip_nulls(jsonb_build_object(
    'mode', 'portal', 'location_id', pg_temp.mid(location))) || extra))
$$;
create function pg_temp.staff_input(label text) returns jsonb language sql stable as $$
  select pg_temp.mi(jsonb_build_object('location_id', pg_temp.mid('loc-a'), 'capability', pg_temp.proof(label)))
$$;
grant execute on function pg_temp.staff_portal(text,jsonb), pg_temp.staff_input(text) to authenticated;

update public.people set display_name = 'Zoe' where id = pg_temp.f('staff');
update public.people set display_name = 'alex' where id = pg_temp.f('assistant');

set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.mm('one', 'intent.create', pg_temp.staff_input('one') || jsonb_build_object('revision_id', pg_temp.mid('offer')));
select pg_temp.actor('staff');
select pg_temp.mm('verify-one', 'token.verify', pg_temp.staff_input('one'));
select pg_temp.actor('parent');
select pg_temp.check('verification alone gives no credit', 'LEDGER',
  pg_temp.staff_portal()->'can_view_staff_recognition' = 'true' and
  pg_temp.staff_portal()->'staff_recognition' = '{"rows":[],"page":1,"has_more":false}');

select pg_temp.actor('staff');
select pg_temp.mm('confirm-one', 'token.redeem', pg_temp.staff_input('one'));
select pg_temp.check('repeated confirmation replays the same receipt', 'LEDGER',
  pg_temp.mm('confirm-one', 'token.redeem', pg_temp.staff_input('one'))->'replayed' = 'true');
select pg_temp.check('a clerk cannot see staff counts', 'SCOPE',
  not (pg_temp.staff_portal('loc-a') ?| array['staff_recognition','can_view_staff_recognition']));
select pg_temp.actor('parent');
select pg_temp.mm('two', 'intent.create', pg_temp.staff_input('two') || jsonb_build_object('revision_id', pg_temp.mid('offer')));
select pg_temp.actor('assistant');
select pg_temp.mm('confirm-two', 'token.redeem', pg_temp.staff_input('two'));

select pg_temp.actor('coach');
select pg_temp.check('manager sees one count per clerk with ties sorted by name and no private fields', 'SCOPE',
  pg_temp.staff_portal('loc-a')->'staff_recognition' =
    '{"rows":[{"name":"alex","confirmed":1},{"name":"Zoe","confirmed":1}],"page":1,"has_more":false}');
select pg_temp.denied('manager cannot read a sibling location', $$select pg_temp.staff_portal('loc-b')$$);
select pg_temp.denied('manager cannot read the company totals', $$select pg_temp.staff_portal()$$);
select pg_temp.actor('scorer');
select pg_temp.check('an offer editor cannot read staff counts', 'SCOPE',
  not (pg_temp.staff_portal('loc-a') ?| array['staff_recognition','can_view_staff_recognition']));

-- The fixture offer allows two uses. Confirm a different offer for the same clerk.
select pg_temp.actor('admin');
select pg_temp.mm('second-family', 'family.create', pg_temp.mi('{"reset_period":"lifetime","usage_timezone":"UTC"}'));
select pg_temp.mo('second-offer', jsonb_build_object('family_id', pg_temp.mid('second-family')));
select pg_temp.mm('second-submit', 'offer.status', pg_temp.mi(jsonb_build_object(
  'revision_id', pg_temp.mid('second-offer'), 'state', 'pending_review')));
select pg_temp.mm('second-publish', 'offer.status', pg_temp.mi(jsonb_build_object(
  'revision_id', pg_temp.mid('second-offer'), 'state', 'published', 'reason', 'Reviewed synthetic offer')));
select pg_temp.actor('parent');
select pg_temp.mm('three', 'intent.create', pg_temp.staff_input('three') || jsonb_build_object('revision_id', pg_temp.mid('second-offer')));
select pg_temp.actor('staff');
select pg_temp.mm('confirm-three', 'token.redeem', pg_temp.staff_input('three'));
reset role;
set constraints all immediate;

set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('owner sees highest count first across offers', 'LEDGER',
  pg_temp.staff_portal()#>'{staff_recognition,rows}' = '[{"name":"Zoe","confirmed":2},{"name":"alex","confirmed":1}]');
select pg_temp.check('location filter excludes confirmations elsewhere', 'SCOPE',
  pg_temp.staff_portal('loc-b')#>'{staff_recognition,rows}' = '[]');
select pg_temp.check('a page beyond the last result has no staff', 'PAGING',
  pg_temp.staff_portal(null, '{"staff_page":2}')->'staff_recognition' = '{"rows":[],"page":2,"has_more":false}');
select pg_temp.denied('staff pages must start at one', $$select pg_temp.staff_portal(null, '{"staff_page":0}')$$, 'PT422');
select pg_temp.denied('staff pages require a number', $$select pg_temp.staff_portal(null, '{"staff_page":"1"}')$$, 'PT422');
select pg_temp.denied('staff pages are bounded', $$select pg_temp.staff_portal(null, '{"staff_page":1000000}')$$, 'PT422');
select pg_temp.denied('staff pages are portal only', $$select public.boss_merchants_read('{"mode":"consumer","staff_page":1}')$$, 'PT422');
select pg_temp.check('member and sales views omit staff counts', 'PRIVACY',
  not (public.boss_merchants_read(pg_temp.mi('{"mode":"consumer"}')) ? 'staff_recognition')
  and not (public.boss_merchants_read(pg_temp.mi('{"mode":"sales"}')) ? 'staff_recognition'));
select pg_temp.check('merchant picker omits staff counts', 'SCOPE',
  not (public.boss_merchants_read('{"mode":"portal"}') ? 'staff_recognition'));

reset role;
update public.people set display_name = null where id = pg_temp.f('staff');
update public.people set display_name = '<invalid>' where id = pg_temp.f('assistant');
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('unsafe and missing names use a fallback without merging staff', 'PRIVACY',
  pg_temp.staff_portal()#>'{staff_recognition,rows}' =
    '[{"name":"Staff member","confirmed":2},{"name":"Staff member","confirmed":1}]');

reset role;
update public.people set display_name = 'clerk@example.invalid' where id = pg_temp.f('staff');
update public.people set display_name = U&'\00a0' where id = pg_temp.f('assistant');
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('contacts and blank labels never replace staff names', 'PRIVACY',
  pg_temp.staff_portal()#>'{staff_recognition,rows}' =
    '[{"name":"Staff member","confirmed":2},{"name":"Staff member","confirmed":1}]');

select pg_temp.actor('admin');
select pg_temp.check('another controlled merchant has separate counts', 'SCOPE',
  pg_temp.staff_portal(null, jsonb_build_object('merchant_id', pg_temp.mid('merchant-other','merchant_id')))
    #>'{staff_recognition,rows}' = '[]');
select pg_temp.mm('uncontrolled', 'merchant.create', jsonb_build_object(
  'market_id', pg_temp.mid('market','market_id'), 'name', 'SYNTHETIC guard check', 'category', 'retail'));
select pg_temp.check('merchant without the controlled flag gets no recognition data', 'SCOPE',
  not (pg_temp.staff_portal(null, jsonb_build_object('merchant_id', pg_temp.mid('uncontrolled','merchant_id'))) ? 'staff_recognition'));

select pg_temp.mm('correct-one', 'redemption.correct', pg_temp.mi(jsonb_build_object(
  'redemption_id', pg_temp.mid('confirm-one','redemption_id'), 'restore_allowance', true, 'reason', 'Synthetic correction with allowance')));
select pg_temp.mm('correct-three', 'redemption.correct', pg_temp.mi(jsonb_build_object(
  'redemption_id', pg_temp.mid('confirm-three','redemption_id'), 'restore_allowance', false, 'reason', 'Synthetic correction without allowance')));
select pg_temp.actor('parent');
select pg_temp.check('both correction types remove credit and staff with no remaining confirmations drop out', 'LEDGER',
  pg_temp.staff_portal()#>'{staff_recognition,rows}' = '[{"name":"Staff member","confirmed":1}]');

-- Exceed both the recent history limit (30 redemptions) and a staff page (25 people).
reset role;
create temp table test_clerks as select 'Clerk ' || lpad(n::text, 2, '0') as label from generate_series(1,25) n;
insert into public.people(id, display_name) select pg_temp.f(label), label from test_clerks;
insert into auth.users(id, email, email_confirmed_at)
  select pg_temp.f('auth-' || label), replace(label, ' ', '') || '@staff.example.invalid', now() from test_clerks;
insert into auth.sessions(id, user_id) select pg_temp.f('session-' || label), pg_temp.f('auth-' || label) from test_clerks;
insert into public.user_accounts(person_id, auth_user_id, account_status)
  select pg_temp.f(label), pg_temp.f('auth-' || label), 'active' from test_clerks;
set local role authenticated;
do $$
declare
  clerk text;
  proof_input jsonb;
begin
  for n in 1..31 loop
    clerk := 'Clerk ' || lpad(least(n,25)::text, 2, '0');
    if n <= 25 then
      perform pg_temp.actor('admin');
      perform pg_temp.mm('grant-' || n, 'access.grant', pg_temp.mi(jsonb_build_object(
        'role', 'redemption_clerk', 'person_id', pg_temp.f(clerk), 'location_id', pg_temp.mid('loc-a'))));
    end if;
    perform pg_temp.actor('parent');
    proof_input := pg_temp.staff_input('bulk-' || n);
    perform pg_temp.mm('intent-' || n, 'intent.create', proof_input || jsonb_build_object('revision_id', pg_temp.mid('second-offer')));
    perform pg_temp.actor(clerk);
    perform pg_temp.mm('confirm-' || n, 'token.redeem', proof_input);
  end loop;
end
$$;
select pg_temp.actor('parent');
select pg_temp.check('the first page has 25 staff in order', 'PAGING',
  (select jsonb_array_length(data->'rows') = 25 and data->'has_more' = 'true'
    and data#>'{rows,0}' = '{"name":"Clerk 25","confirmed":7}' and data#>>'{rows,24,name}' = 'Clerk 24'
    from (select pg_temp.staff_portal()->'staff_recognition' as data) first_page));
select pg_temp.check('the next page includes the older confirmation outside recent history', 'PAGING',
  pg_temp.staff_portal(null, '{"staff_page":2}')->'staff_recognition' =
    '{"rows":[{"name":"Staff member","confirmed":1}],"page":2,"has_more":false}');

reset role;
select count(*) passed_assertions, 'Phase 8A merchant staff recognition' suite from phase5a_assertions;
rollback;
