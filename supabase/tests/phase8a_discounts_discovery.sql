\set ON_ERROR_STOP on
begin;
set local statement_timeout = '8s';
\ir phase8a/fixture.sql

insert into public.merchant_markets (id,country,region,market)
values (pg_temp.f('side-market'),'US','VA','Synthetic Adjacent Market');

-- Extra merchants let the nearby test prove both ordering and the exact result cap.
insert into public.merchants (id,name,category,primary_market_id,status,created_by)
select pg_temp.f('directory-merchant-'||n), 'Synthetic merchant '||n, 'restaurants',
  case n when 1 then pg_temp.mid('market','market_id') when 2 then pg_temp.f('side-market')
    when 3 then pg_temp.mid('market-other','market_id') when 4 then pg_temp.mid('market-ca','market_id')
    else pg_temp.mid('market','market_id') end, 'active', pg_temp.f('admin')
from generate_series(1,35) n;
insert into public.merchant_locations (id,merchant_id,market_id,name,address,city,postal_code,timezone,status)
select pg_temp.f('directory-location-'||n),m.id,m.primary_market_id,'Synthetic location',
  '5 Synthetic Street','Another Synthetic City','00000','America/New_York',
  case when n = 35 then 'paused' else 'active' end
from generate_series(1,35) n
join public.merchants m on m.id = pg_temp.f('directory-merchant-'||n);
insert into boss_private.discounts_location_coordinates (location_id,latitude,longitude)
select pg_temp.f('directory-location-'||n),40,-80+n/1000.0 from generate_series(1,35) n;

set local role anon;
select pg_temp.denied('anonymous discovery denied','select public.boss_discounts_discover(''favorites'')','42501');
reset role;

set local role authenticated;
select pg_temp.actor('admin');
select public.boss_discounts_save_location(pg_temp.mid('merchant','merchant_id'),pg_temp.mid('loc-a'),40,-80);
select public.boss_discounts_save_location(pg_temp.mid('merchant','merchant_id'),pg_temp.mid('loc-a'),40,-80);
select public.boss_discounts_save_location(pg_temp.mid('merchant','merchant_id'),pg_temp.mid('loc-b'),45,-80);
select pg_temp.actor('coach');
select pg_temp.denied('location manager cannot set another location coordinates',
  format('select public.boss_discounts_save_location(%L,%L,42,-80)',pg_temp.mid('merchant','merchant_id'),pg_temp.mid('loc-b')),'PT403');
select pg_temp.actor('household-only');
select pg_temp.denied('member cannot set location coordinates',
  format('select public.boss_discounts_save_location(%L,%L,42,-80)',pg_temp.mid('merchant','merchant_id'),pg_temp.mid('loc-a')),'PT403');
select pg_temp.denied('raw coordinates denied','select * from boss_private.discounts_location_coordinates','42501');
select pg_temp.actor('parent');

create function pg_temp.discover(scope text, city text default null) returns jsonb language sql as $$
  select public.boss_discounts_discover(scope,pg_temp.mid('market','market_id'),city);
$$;

select pg_temp.check('Local excludes adjacent cities','DISCOVERY',
  jsonb_array_length(pg_temp.discover('local','Synthetic City')) = 1);
select pg_temp.check('Metro includes another city inside the same market','DISCOVERY',
  pg_temp.discover('metro') @> jsonb_build_array(jsonb_build_object('merchant_id',pg_temp.f('directory-merchant-1')))
  and not pg_temp.discover('metro') @> jsonb_build_array(jsonb_build_object('merchant_id',pg_temp.f('directory-merchant-2'))));
select pg_temp.check('Statewide includes a different market in the same state','DISCOVERY',
  pg_temp.discover('statewide') @> jsonb_build_array(jsonb_build_object('merchant_id',pg_temp.f('directory-merchant-2')))
  and not pg_temp.discover('statewide') @> jsonb_build_array(jsonb_build_object('merchant_id',pg_temp.f('directory-merchant-3'))));
select pg_temp.check('Nationwide includes another state and excludes another country','DISCOVERY',
  pg_temp.discover('nationwide') @> jsonb_build_array(jsonb_build_object('merchant_id',pg_temp.f('directory-merchant-3')))
  and not pg_temp.discover('nationwide') @> jsonb_build_array(jsonb_build_object('merchant_id',pg_temp.f('directory-merchant-4'))));
select pg_temp.check('Local requires a city','DISCOVERY',pg_temp.discover('local') = '[]'::jsonb);
select pg_temp.check('Near Me returns exactly 30 unique nearest merchants','NEARBY',(
  select jsonb_array_length(data) = 30
    and data->0->>'location_id' = pg_temp.mid('loc-a')::text
    and data->29->>'location_id' = pg_temp.f('directory-location-29')::text
    and (select count(distinct item->>'merchant_id') from jsonb_array_elements(data) item) = 30
  from (select public.boss_discounts_discover('nearby',null,null,40,-80) data) p
));
select pg_temp.check('Discovery omits identity, exact coordinates and offer terms','PRIVACY',
  (select bool_and(not (item ?| array['latitude','longitude','person_id','terms','email']))
   from jsonb_array_elements(public.boss_discounts_discover('nearby',null,null,40,-80)) item));
select pg_temp.denied('Out-of-bounds search coordinates denied',
  'select public.boss_discounts_discover(''nearby'',null,null,91,0)','PT422');

select pg_temp.mm('save-favorite','favorite.set',pg_temp.mi('{"favorite":true}'));
select pg_temp.check('Favorite appears outside a market filter','FAVORITES',
  jsonb_array_length(public.boss_discounts_discover('favorites')) = 1);
select pg_temp.actor('household-only');
select pg_temp.check('Another member cannot see my favorites','FAVORITES',public.boss_discounts_discover('favorites') = '[]'::jsonb);
select pg_temp.actor('parent');
select pg_temp.mm('remove-favorite','favorite.set',pg_temp.mi('{"favorite":false}'));
select pg_temp.check('Removing a favorite updates the native list','FAVORITES',public.boss_discounts_discover('favorites') = '[]'::jsonb);
select pg_temp.check('Statewide browsing does not grant out-of-coverage offers','GEOGRAPHY',
  jsonb_array_length(public.boss_merchants_read(jsonb_build_object('market_id',pg_temp.mid('market-other','market_id')))->'offers') = 0);
reset role;
select pg_temp.check('Coordinates set is idempotent and audited','AUDIT',
  (select count(*) = 2 from public.merchant_history where action = 'location.coordinates'));
set constraints all immediate;
select count(*) as passed_assertions from pg_temp.phase5a_assertions;
rollback;
