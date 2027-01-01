-- Local PostgreSQL only. Use the synthetic Auth shim from local-bootstrap.sql.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts = on;
\ir ../../preview/board-test-checkout.sql
insert into auth.users(id,email,email_confirmed_at) values
 ('52737581-1a10-464c-99a0-11d5e360afd9','guardian@pr100-preview.example.invalid',now());
insert into auth.sessions(id,user_id,not_after) values('11225500-2312-4111-8111-000000000001','52737581-1a10-464c-99a0-11d5e360afd9',now()+interval '1 hour');
insert into public.people(id,display_name,date_of_birth) values
 ('52737581-1a10-464c-99a0-11d5e360afd9','PR100 guardian','1980-01-01');
insert into public.user_accounts(auth_user_id,person_id,account_status) select id,id,'active' from public.people where display_name='PR100 guardian';
insert into public.organizations(id,name,slug) values('c0ade4ec-596e-3359-404b-0b1c39884e17','Synthetic Org A','pr100-test');
insert into public.organization_modules(organization_id,module_id,status,starts_at)
 select 'c0ade4ec-596e-3359-404b-0b1c39884e17',id,'active',now()-interval '1 day' from public.modules where key in ('fundraising','money_board');
insert into public.fundraising_campaigns(id,organization_id,name,currency,goal_minor,starts_at,ends_at,launch_at,status,scope,channels,public_visible,created_by)
values ('41307680-389a-a8a0-c8fc-e46c158c16d0','c0ade4ec-596e-3359-404b-0b1c39884e17','Synthetic Winter Basketball','USD',5500,now()-interval '1 day',now()+interval '1 day',now(),'active','organization',array['money_board'],true,'52737581-1a10-464c-99a0-11d5e360afd9');
insert into public.money_boards(id,campaign_id,title,goal_minor,start_minor,increment_minor,tile_count,version,status,visibility)
values ('8c411be3-2ca8-c393-2d88-e18351f55d93','41307680-389a-a8a0-c8fc-e46c158c16d0','Synthetic Winter Money Board',5500,100,100,10,5,'published','public');
insert into public.money_board_generations(board_id,generation,start_minor,increment_minor,tile_count)
select id,1,100,100,10 from public.money_boards;
insert into public.money_board_tiles(board_id,generation_id,ordinal,amount_minor)
select board_id,id,n,n*100 from public.money_board_generations cross join generate_series(1,10) n;
select set_config('test.path',public_path,true) from public.money_boards;
select set_config('test.tile',id::text,true) from public.money_board_tiles where ordinal=5;
set local role authenticated;
set local request.jwt.claims='{"session_id":"11225500-2312-4111-8111-000000000001","role":"authenticated","sub":"52737581-1a10-464c-99a0-11d5e360afd9","iss":"https://invalid.example/auth/v1"}';
do $$
declare path text:=current_setting('test.path'); tile uuid:=current_setting('test.tile')::uuid; a jsonb; b jsonb;
begin
  assert not has_function_privilege('anon','public.boss_pr100_test_checkout(text,uuid,text)','execute');
  begin perform public.boss_pr100_test_checkout(path,tile,'test');raise exception 'wrong issuer';exception when sqlstate 'PT403' then null;end;
  perform set_config('request.jwt.claims','{"session_id":"11225500-2312-4111-8111-000000000001","role":"authenticated","sub":"52737581-1a10-464c-99a0-11d5e360afd9","iss":"https://cfgezlchrknnmpluipjj.supabase.co/auth/v1"}',true);
  begin perform public.boss_pr100_test_checkout(path,tile,'live');raise exception 'live';exception when sqlstate 'PT403' then null;end;
  begin perform public.boss_pr100_test_checkout('unknown',tile,'test');raise exception 'wrong path';exception when sqlstate 'PT403' then null;end;
  begin perform public.boss_pr100_test_checkout(path,gen_random_uuid(),'test');raise exception 'wrong tile';exception when sqlstate 'PT422' then null;end;
  a:=public.boss_pr100_test_checkout(path,tile,'test');
  b:=public.boss_pr100_test_checkout(path,tile,'test');
  assert a->>'replayed'='false' and b->>'replayed'='true' and a->>'evidence'=b->>'evidence';
  assert b#>>'{progress,net_raised_minor}'='500' and b#>>'{progress,claimed_count}'='1';
end $$;
reset role;
do $$ begin
  assert (select count(*)=1 from public.money_board_tile_claims) and not exists(select from public.payment_checkouts);
end $$;
select 8 as passed_assertions;
rollback;
