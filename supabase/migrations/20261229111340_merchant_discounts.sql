-- Merchant discounts, TEST only. The existing merchant directory, account,
-- role and membership records remain the authority for this catalog.
-- No market, merchant, access assignment, consent or delivery is seeded.
create function boss_private.deal_image_valid(uri text, max_length integer)
returns boolean language plpgsql immutable strict set search_path = '' as $$
declare
  image bytea;
begin
  if length(uri) > max_length or uri !~ '^data:image/webp;base64,[A-Za-z0-9+/]+={0,2}$' then
    return false;
  end if;
  image := decode(substr(uri, 24), 'base64');
  return length(image) >= 20 and substr(image, 1, 4) = 'RIFF'::bytea
    and substr(image, 9, 4) = 'WEBP'::bytea
    and substr(image, 13, 4) in ('VP8 '::bytea, 'VP8L'::bytea, 'VP8X'::bytea);
exception when data_exception then return false;
end
$$;

create function boss_private.deal_terms_valid(
  kind text, bps integer, maximum_cents integer, cents integer, minimum_cents integer
) returns boolean language sql immutable set search_path = '' as $$
  select case kind
    when 'percentage_off' then bps between 1 and 10000 and cents is null and minimum_cents is null
      and (maximum_cents is null or maximum_cents between 1 and 1000000000)
    when 'fixed_amount_off' then cents between 1 and 1000000000 and bps is null and maximum_cents is null
      and (minimum_cents is null or minimum_cents between 1 and 1000000000)
    else kind in ('buy_one','buy_two','free_item','other')
      and num_nonnulls(bps, maximum_cents, cents, minimum_cents) = 0
  end is true
$$;

-- Coupon text stays in BOSS. Block links and bare domains even if a
-- submission bypasses the back-office form.
create function boss_private.deal_text_valid(value text) returns boolean
language sql immutable strict set search_path = '' as $$
  select length(value) <= 500 and value !~ '[<>[:cntrl:]]'
    and value !~* '(//|\m(https?|ftp|mailto|tel|javascript|data):|www\.|[[:alnum:]_-]\.[[:alpha:]]{2,}\M)'
$$;

create table boss_private.merchant_discount_profiles (
  merchant_id uuid primary key references public.merchants(id),
  logo text not null check (boss_private.deal_image_valid(logo, 100000)),
  enrollment bigint unique not null check (enrollment > 0)
);

-- A physical state is independent of the market, which may cross a state line.
create table boss_private.merchant_discount_states (
  location_id uuid primary key references public.merchant_locations(id),
  state text not null check (state ~ '^[A-Z]{2}$')
);

create table boss_private.merchant_discount_deals (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references boss_private.merchant_discount_profiles(merchant_id),
  version integer not null default 1 check (version > 0),
  description text not null check (btrim(description) <> '' and boss_private.deal_text_valid(description)),
  instructions text not null check (btrim(instructions) <> '' and boss_private.deal_text_valid(instructions)),
  exclusions text not null default '' check (boss_private.deal_text_valid(exclusions)),
  offer_type text not null,
  discount_bps integer,
  maximum_minor integer,
  amount_minor integer,
  minimum_minor integer,
  photo text not null check (boss_private.deal_image_valid(photo, 250000)),
  redemption_method text not null check (redemption_method in ('app','code','barcode','qr')),
  standing boolean not null,
  usage_limit integer check (usage_limit in (100,1000,10000)),
  daily_limit integer check (daily_limit > 0),
  total_limit integer check (total_limit > 0),
  usage_timezone text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  redemptions integer not null default 0 check (redemptions >= 0 and redemptions <= usage_limit),
  unique (merchant_id, id),
  check (boss_private.deal_terms_valid(offer_type, discount_bps, maximum_minor, amount_minor, minimum_minor)),
  check (isfinite(starts_at) and isfinite(ends_at) and ends_at > starts_at),
  check (daily_limit <= total_limit),
  check (not standing or (num_nonnulls(usage_limit, daily_limit, total_limit) = 0 and
    (ends_at at time zone 'UTC') >= (starts_at at time zone 'UTC') + interval '1 year'))
);
create unique index merchant_discount_standing on boss_private.merchant_discount_deals (merchant_id) where standing;

create table boss_private.merchant_discount_locations (
  merchant_id uuid not null,
  deal_id uuid not null,
  location_id uuid not null,
  variant text check (btrim(variant) <> '' and boss_private.deal_text_valid(variant)),
  primary key (deal_id, location_id),
  foreign key (merchant_id, deal_id) references boss_private.merchant_discount_deals(merchant_id, id),
  foreign key (merchant_id, location_id) references public.merchant_locations(merchant_id, id)
);
create index merchant_discount_placements_idx on boss_private.merchant_discount_locations (merchant_id, deal_id);
create index merchant_discount_lookup on boss_private.merchant_discount_locations (location_id, merchant_id);

create table boss_private.merchant_discount_features (
  market_id uuid not null references public.merchant_markets(id),
  rank integer not null check (rank between 1 and 18),
  deal_id uuid not null references boss_private.merchant_discount_deals(id),
  primary key (market_id, rank),
  unique (deal_id, market_id)
);

-- Draft messages follow the deal's current coverage. This is deliberately
-- separate from all notification jobs, recipient lists and delivery workers.
create table boss_private.merchant_discount_drafts (
  deal_id uuid primary key references boss_private.merchant_discount_deals(id),
  message text not null check (length(btrim(message)) between 1 and 240 and message !~ '[<>[:cntrl:]]')
);

create table boss_private.merchant_discount_intake (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id),
  created_at timestamptz not null default clock_timestamp(),
  status text not null default 'pending' check (status = 'pending'),
  submission jsonb not null check (jsonb_typeof(submission) = 'object')
);
create index merchant_discount_submissions on boss_private.merchant_discount_intake (person_id, created_at);

create table boss_private.merchant_discount_requests (
  person_id uuid not null references public.people(id),
  request_id uuid not null,
  primary key (person_id, request_id)
);

-- The member's tap spends a use immediately. The same immutable row is
-- the receipt for that use and the only source for its short-lived code.
-- A fresh private seed lets a lost response be recovered without storing
-- the code or deriving it from any identifier visible to the caller.
create function boss_private.deal_code(seed uuid) returns text
language sql immutable strict set search_path = '' as $$
  select upper(left(encode(sha256(uuid_send(seed)), 'hex'), 12))
$$;

create table boss_private.merchant_discount_intents (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id),
  request_id uuid not null,
  source_id uuid not null references public.discount_member_sources(id),
  deal_id uuid not null references boss_private.merchant_discount_deals(id),
  version integer not null,
  location_id uuid not null references public.merchant_locations(id),
  terms jsonb not null,
  seed uuid not null default gen_random_uuid(),
  token_digest bytea generated always as (sha256(decode(boss_private.deal_code(seed), 'hex'))) stored unique,
  redeemed_at timestamptz not null,
  expires_at timestamptz not null,
  check (expires_at > redeemed_at and expires_at <= redeemed_at + interval '5 minutes'),
  unique (person_id, request_id)
);
create index merchant_discount_source on boss_private.merchant_discount_intents (source_id);
create index merchant_discount_usage on boss_private.merchant_discount_intents (deal_id, person_id, redeemed_at);
create index merchant_discount_store on boss_private.merchant_discount_intents (location_id);

create table boss_private.merchant_discount_confirmations (
  intent_id uuid primary key references boss_private.merchant_discount_intents(id),
  clerk_id uuid not null references public.people(id),
  request_id uuid not null,
  confirmed_at timestamptz not null default clock_timestamp(),
  unique (clerk_id, request_id)
);
create trigger merchant_discount_confirmation_history before update or delete on boss_private.merchant_discount_confirmations
  for each row execute function boss_private.reject_audit_rewrite();
create trigger merchant_discount_intent_history before update or delete on boss_private.merchant_discount_intents
  for each row execute function boss_private.reject_audit_rewrite();

-- Serialize every offer edit against its merchant. A standing offer keeps its
-- original start and cannot be shortened, capped, removed or turned into a
-- special. All other offers must fit entirely within its annual coverage.
create function boss_private.deal_standing_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Deal history is retained' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and (
    (new.id, new.merchant_id, new.standing, new.usage_timezone)
      is distinct from (old.id, old.merchant_id, old.standing, old.usage_timezone)
    or (old.standing and (new.starts_at <> old.starts_at or new.ends_at < old.ends_at))
    or new.redemptions < old.redemptions
  ) then raise exception 'Keep the standing offer and redemption history' using errcode = '23514'; end if;
  perform 1 from public.merchants where id = new.merchant_id for update;
  if new.standing then
    if new.starts_at > clock_timestamp() then raise exception 'Standing offers start immediately' using errcode = '23514'; end if;
  elsif not exists (
    select 1 from boss_private.merchant_discount_deals d where d.merchant_id = new.merchant_id
      and d.standing and d.starts_at <= new.starts_at and d.ends_at >= new.ends_at
  ) then raise exception 'An unlimited standing offer must cover this window' using errcode = '23514'; end if;
  return new;
end
$$;
create trigger merchant_discount_standing_guard before insert or update or delete on boss_private.merchant_discount_deals
  for each row execute function boss_private.deal_standing_guard();

-- Keep an active place to redeem the standing offer, even when a location
-- is edited through the original merchant workspace.
create function boss_private.deal_location_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from boss_private.merchant_discount_deals d
    where d.merchant_id = old.merchant_id and d.standing and d.ends_at > clock_timestamp()
      and not exists (
        select 1 from boss_private.merchant_discount_locations p
        join public.merchant_locations l on l.id = p.location_id and l.status = 'active'
        join public.merchant_markets g on g.id = l.market_id and g.status = 'active'
        where p.deal_id = d.id
      )
  ) then raise exception 'Keep an active location for the standing offer' using errcode = 'PT409'; end if;
  return new;
end
$$;
create trigger merchant_discount_location_guard after update of status on public.merchant_locations
  for each row when (old.status = 'active' and new.status <> 'active') execute function boss_private.deal_location_guard();

-- Launch tags are available to the form without activating a market on
-- migration. Existing active US markets also remain available nationwide.
create function boss_private.deal_markets() returns table(market text, region text)
language sql stable set search_path = '' as $$
  select distinct on (m.market) m.market, m.region
  from (
    select g.market, g.region, 0 as priority from public.merchant_markets g
      where g.country = 'US' and g.status = 'active'
    union all values ('Emerald Coast','FL',1), ('Manhattan','KS',1),
      ('Kansas City Metro','MO',1), ('Tulsa','OK',1), ('Wichita','KS',1),
      ('Topeka','KS',1), ('Birmingham','AL',1), ('Golden Valley','MN',1)
  ) m order by m.market, m.priority, m.region
$$;

create function boss_private.deal_market_id(p_market text, admin boolean) returns uuid
language plpgsql set search_path = '' as $$
declare
  region_name text;
  market_id uuid;
begin
  select region into region_name from boss_private.deal_markets() where market = p_market;
  if not found then raise exception 'Choose a listed US market' using errcode = 'PT422'; end if;
  select id into market_id from public.merchant_markets
    where country = 'US' and region = region_name and market = p_market and status = 'active';
  if not found then
    insert into public.merchant_markets (country, region, market) values ('US', region_name, p_market)
      on conflict (country, region, market) do update set status = 'active'
        where admin or merchant_markets.status = 'active'
      returning id into market_id;
    if not found then raise exception 'Market activation requires review' using errcode = 'PT403'; end if;
  end if;
  return market_id;
end
$$;

create function boss_private.deal_office(actor uuid, merchant uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  admin boolean := boss_private.merchant_platform(actor, 'merchants.manage');
  manage boolean := false;
  edit boolean := false;
  redeem boolean := false;
  beta boolean := false;
  profile jsonb;
  locations jsonb := '[]';
  deals jsonb := '[]';
  drafts jsonb := '[]';
  features jsonb := '[]';
begin
  if merchant is not null then
    manage := boss_private.merchant_can(actor, 'merchants.manage', merchant);
    edit := boss_private.merchant_can(actor, 'merchant_offers.manage', merchant)
      and boss_private.merchant_feature(merchant, 'offers') and boss_private.merchant_feature(merchant, 'redemption');
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', l.id, 'name', l.name, 'address', l.address, 'city', l.city,
      'state', s.state, 'phone', l.phone, 'latitude', point.latitude, 'longitude', point.longitude,
      'timezone', l.timezone, 'postal_code', l.postal_code, 'version', l.version,
      'market', g.market, 'can_redeem', access.allowed
    ) order by l.name), '[]'), coalesce(bool_or(access.allowed), false)
    into locations, redeem
    from public.merchant_locations l
    left join boss_private.merchant_discount_states s on s.location_id = l.id
    left join boss_private.discounts_location_coordinates point on point.location_id = l.id
    join public.merchant_markets g on g.id = l.market_id and g.status = 'active' and g.country = 'US'
    cross join lateral (select boss_private.merchant_feature(merchant, 'redemption')
      and boss_private.merchant_can(actor, 'merchant_redemptions.manage', merchant, l.id) as allowed) access
    where l.merchant_id = merchant and l.status = 'active' and (manage or edit or access.allowed);

    if not (manage or edit or redeem) then raise exception 'Merchant access required' using errcode = 'PT403'; end if;
    select jsonb_build_object('id', m.id, 'name', m.name, 'category', m.category, 'market', g.market,
      'version', m.version, 'logo', p.logo, 'business_description', m.description), (p.enrollment <= 500) is true and manage
    into profile, beta
    from public.merchants m join public.merchant_markets g on g.id = m.primary_market_id
    left join boss_private.merchant_discount_profiles p on p.merchant_id = m.id
    where m.id = merchant and m.status = 'active';
    if not found then raise exception 'Active merchant required' using errcode = 'PT403'; end if;

    if edit or manage then
      select coalesce(jsonb_agg(to_jsonb(d) || (
        select jsonb_build_object('location_ids', jsonb_agg(p.location_id order by p.location_id),
          'variants', coalesce(jsonb_object_agg(p.location_id, p.variant) filter (where p.variant is not null), '{}'))
        from boss_private.merchant_discount_locations p where p.deal_id = d.id
      ) order by d.standing desc, d.starts_at desc, d.id), '[]') into deals
      from boss_private.merchant_discount_deals d where d.merchant_id = merchant;
    end if;
    if manage then
      select coalesce(jsonb_agg(to_jsonb(t)), '[]') into drafts
      from boss_private.merchant_discount_drafts t join boss_private.merchant_discount_deals d on d.id = t.deal_id
      where d.merchant_id = merchant;
    end if;
    if admin then
      select coalesce(jsonb_agg(jsonb_build_object('market', g.market, 'deal_id', f.deal_id, 'rank', f.rank)), '[]')
      into features from boss_private.merchant_discount_features f
      join public.merchant_markets g on g.id = f.market_id
      join boss_private.merchant_discount_deals d on d.id = f.deal_id where d.merchant_id = merchant;
    end if;
  end if;
  return jsonb_build_object(
    'can_create', admin, 'can_manage', manage, 'can_edit', edit, 'can_redeem', redeem, 'can_feature', admin,
    'markets', (select jsonb_agg(market order by market) from boss_private.deal_markets()),
    'categories', (select jsonb_agg(jsonb_build_object('key', key, 'name', name) order by name)
      from public.merchant_categories where status = 'active'),
    'merchants', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name) order by m.name, m.id),'[]')
      from public.merchants m where m.status = 'active' and (admin or exists (
        select 1 from public.merchant_access_assignments a where a.person_id = actor and a.merchant_id = m.id
          and a.status = 'active' and (
            boss_private.merchant_can(actor, 'merchants.manage', m.id)
            or (boss_private.merchant_feature(m.id, 'offers') and boss_private.merchant_can(actor, 'merchant_offers.manage', m.id))
            or (boss_private.merchant_feature(m.id, 'redemption')
              and boss_private.merchant_can(actor, 'merchant_redemptions.manage', m.id, a.location_id))
          )
      ))),
    'merchant', profile, 'locations', locations, 'deals', deals, 'drafts', drafts, 'features', features,
    'push_beta', jsonb_build_object('eligible', beta, 'enabled', false, 'starts_at', '2027-07-01')
  );
end
$$;

-- Active offers stay visible after exhaustion, with zero remaining uses.
-- Location edits are picked up directly without copying stale city data.
create view boss_private.merchant_discount_placements with (security_invoker = true) as
select p.deal_id, p.location_id, l.market_id, l.name as location_name, l.address, l.city, l.postal_code, l.timezone,
       s.state, l.phone, point.latitude, point.longitude, p.variant,
       m.name as merchant_name, m.description as business_description, g.market, f.rank as featured_rank
from boss_private.merchant_discount_locations p
join boss_private.merchant_discount_deals d on d.id = p.deal_id
join public.merchants m on m.id = p.merchant_id and m.status = 'active'
join public.merchant_locations l on l.id = p.location_id and l.status = 'active'
join boss_private.merchant_discount_states s on s.location_id = l.id
join boss_private.discounts_location_coordinates point on point.location_id = l.id
join public.merchant_markets g on g.id = l.market_id and g.status = 'active'
left join boss_private.merchant_discount_features f on f.deal_id = p.deal_id and f.market_id = g.id
where d.starts_at <= clock_timestamp() and d.ends_at > clock_timestamp()
  and boss_private.merchant_feature(m.id, 'offers') and boss_private.merchant_feature(m.id, 'redemption');

-- An edit or a different branch does not reset a member's allowance.
-- Compare local calendar dates so daylight-saving changes do not create
-- an extra day, and count each redeemed use even before clerk confirmation.
create function boss_private.deal_remaining(offer boss_private.merchant_discount_deals,
  holder uuid, at_time timestamptz) returns jsonb
language sql volatile set search_path = '' as $$
  select jsonb_build_object(
    'remaining_global', offer.usage_limit - offer.redemptions,
    'remaining_total', case when offer.total_limit is not null
      then greatest(0, offer.total_limit - count(*)) end,
    'remaining_today', case when offer.daily_limit is not null
      then greatest(0, offer.daily_limit - count(*) filter (
        where (i.redeemed_at at time zone offer.usage_timezone)::date = (at_time at time zone offer.usage_timezone)::date
      )) end
  ) from boss_private.merchant_discount_intents i where i.deal_id = offer.id and i.person_id = holder
    and (offer.total_limit is not null or offer.daily_limit is not null)
$$;

create function boss_private.deal_feed(actor uuid, area text, location uuid, offer uuid, page_start integer) returns jsonb
language sql volatile set search_path = '' as $$
  with covered as materialized (
    select id, market from public.merchant_markets g where g.status = 'active' and g.country = 'US'
      and boss_private.merchant_market_source(actor, g.id) is not null
  ), candidates as materialized (
    -- Page before fetching the logo and product photo.
    select p.*, d.starts_at
    from boss_private.merchant_discount_placements p
    join covered g on g.id = p.market_id
    join boss_private.merchant_discount_deals d on d.id = p.deal_id
    where (area is null or p.market = area) and (location is null or p.location_id = location)
      and (offer is null or p.deal_id = offer)
    order by p.featured_rank nulls last, p.merchant_name, p.location_id, d.starts_at desc, d.id
    limit 13 offset page_start
  ), page as (
    select * from candidates
    order by featured_rank nulls last, merchant_name, location_id, starts_at desc, deal_id limit 12
  )
  select jsonb_build_object(
    'markets', (select coalesce(jsonb_agg(distinct market order by market), '[]') from covered),
    'has_more', (select count(*) > 12 from candidates),
    'deals', (select coalesce(jsonb_agg((to_jsonb(d) - 'instructions')
      || (to_jsonb(p) - 'deal_id' - 'market_id' - 'variant')
      || boss_private.deal_remaining(d, actor, statement_timestamp())
      || jsonb_build_object('logo', b.logo, 'location_ids', jsonb_build_array(p.location_id),
        'variants', jsonb_strip_nulls(jsonb_build_object(p.location_id, p.variant)))
      order by p.featured_rank nulls last, p.merchant_name, p.location_id, d.starts_at desc, d.id), '[]')
      from page p
      join boss_private.merchant_discount_deals d on d.id = p.deal_id
      join boss_private.merchant_discount_profiles b on b.merchant_id = d.merchant_id)
  )
$$;

create function boss_private.deal_validate(c jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  action text := c->>'action';
  business text[] := array['name','category','market','logo','business_description'];
  store text[] := array['address','city','postal_code','timezone','state','phone','latitude','longitude'];
  terms text[] := array['description','offer_type','photo','discount_bps','maximum_minor',
    'amount_minor','minimum_minor','redemption_method','instructions','exclusions','daily_limit','total_limit'];
  allowed text[];
begin
  allowed := case action
    when 'office' then array['merchant_id']
    when 'feed' then array['market','location_id','deal_id','offset']
    when 'merchant.save' then business || array['merchant_id','version']
    when 'location.save' then store || array['merchant_id','location_id','name','market','version']
    when 'deal.save' then terms || array['merchant_id','deal_id','version','location_ids','variants','standing','starts_at','ends_at','usage_limit']
    when 'push.save' then array['merchant_id','deal_id','message']
    when 'feature' then array['merchant_id','deal_id','market','rank']
    when 'issue' then array['deal_id','location_id','version']
    when 'redeem' then array['location_id','token']
    when 'intake' then business || store || terms || array['location_name']
  end;
  if allowed is null or jsonb_typeof(c) is distinct from 'object' or octet_length(c::text) > 500000
    or c - allowed - 'action' - 'request_id' <> '{}'
    or (action not in ('office','feed') and c->>'request_id' is null)
    or exists (select 1 from jsonb_each(c) x where case
      when x.key in ('version','discount_bps','maximum_minor','amount_minor','minimum_minor','usage_limit',
                     'rank','latitude','longitude','daily_limit','total_limit')
        then jsonb_typeof(x.value) not in ('number','null')
      when x.key = 'offset' then jsonb_typeof(x.value) <> 'number' or (x.value #>> '{}')::integer not between 0 and 1000000
      when x.key = 'standing' then jsonb_typeof(x.value) <> 'boolean'
      when x.key = 'location_ids' then jsonb_typeof(x.value) <> 'array'
      when x.key = 'variants' then jsonb_typeof(x.value) <> 'object'
      when x.key in ('logo','photo') then jsonb_typeof(x.value) <> 'string'
      when x.key in ('business_description','description','instructions','exclusions','message')
        then jsonb_typeof(x.value) <> 'string' or not boss_private.deal_text_valid(x.value #>> '{}')
      else jsonb_typeof(x.value) not in ('string','null')
        or length(x.value #>> '{}') > 500 or (x.value #>> '{}') ~ '[<>[:cntrl:]]'
    end)
  then raise exception 'Invalid fields' using errcode = 'PT422'; end if;

  if action in ('merchant.save','intake') and (
    length(btrim(c->>'name')) between 1 and 120
    and exists (select 1 from public.merchant_categories where key = c->>'category' and status = 'active')
    and ((action = 'merchant.save' and c->>'merchant_id' is not null and not c ? 'logo')
      or boss_private.deal_image_valid(c->>'logo', 100000))
  ) is not true then raise exception 'Check the business name, category and logo' using errcode = 'PT422'; end if;

  if action in ('location.save','intake') and (
    length(btrim(c->>(case when action = 'intake' then 'location_name' else 'name' end))) between 1 and 120
    and length(btrim(c->>'address')) between 1 and 250 and length(btrim(c->>'city')) between 1 and 100
    and c->>'postal_code' ~ '^[0-9]{5}(-[0-9]{4})?$'
    and c->>'state' = any(string_to_array('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI', ' '))
    and c->>'phone' ~ '^\+?[0-9 ().-]{10,30}$'
    and regexp_replace(c->>'phone','[^0-9]','','g') ~ '^1?[0-9]{10}$'
    and (left(c->>'phone',1) <> '+' or regexp_replace(c->>'phone','[^0-9]','','g') ~ '^1[0-9]{10}$')
    and (c->>'latitude')::double precision between -90 and 90
    and (c->>'longitude')::double precision between -180 and 180
    and exists (select 1 from boss_private.merchant_timezones where name = c->>'timezone')
    and exists (select 1 from boss_private.deal_markets() where market = c->>'market')
  ) is not true then raise exception 'Check the location and market' using errcode = 'PT422'; end if;

  if action in ('deal.save','intake') and (
    length(btrim(c->>'description')) between 1 and 500
    and length(btrim(c->>'instructions')) between 1 and 500
    and (c->>'daily_limit' is null or (c->>'daily_limit')::integer > 0)
    and (c->>'total_limit' is null or (c->>'total_limit')::integer > 0)
    and ((c->>'daily_limit')::integer <= (c->>'total_limit')::integer) is not false
    and c->>'redemption_method' in ('app','code','barcode','qr')
    and ((action = 'deal.save' and c->>'deal_id' is not null and not c ? 'photo')
      or boss_private.deal_image_valid(c->>'photo', 250000))
    and boss_private.deal_terms_valid(c->>'offer_type', (c->>'discount_bps')::integer,
      (c->>'maximum_minor')::integer, (c->>'amount_minor')::integer, (c->>'minimum_minor')::integer)
  ) is not true then raise exception 'Check the offer terms and photo' using errcode = 'PT422'; end if;
end
$$;

create function boss_private.deal_profile_save(c jsonb, actor uuid, merchant uuid, admin boolean) returns jsonb
language plpgsql set search_path = '' as $$
declare
  area uuid;
  business public.merchants;
  branch public.merchant_locations;
  location uuid := (c->>'location_id')::uuid;
  expected integer := (c->>'version')::integer;
  phone_digits text := right(regexp_replace(c->>'phone','[^0-9]','','g'), 10);
begin
  if c->>'action' = 'merchant.save' then
    if merchant is null then
      if not admin then raise exception 'Platform access required' using errcode = 'PT403'; end if;
      area := boss_private.deal_market_id(c->>'market', admin);
      insert into public.merchants (name, category, description, primary_market_id, status, created_by)
        values (btrim(c->>'name'), c->>'category', coalesce(c->>'business_description',''), area, 'active', actor)
        returning * into business;
      insert into public.merchant_modules (merchant_id, module_id, status, configuration)
        select business.id, id, 'active', '{"portal":true,"offers":true,"redemption":true}'
        from public.modules where key = 'commerce' and status = 'active';
      if not found then raise exception 'Merchant module unavailable' using errcode = 'PT409'; end if;
    else
      perform boss_private.merchant_require(actor, 'merchants.manage', merchant);
      area := boss_private.deal_market_id(c->>'market', admin);
      update public.merchants set name = btrim(c->>'name'), category = c->>'category',
          description = coalesce(c->>'business_description', description),
          primary_market_id = area, version = version + 1, updated_at = clock_timestamp()
        where id = merchant and version = expected returning * into business;
      if not found then raise exception 'Stale merchant' using errcode = 'PT409'; end if;
    end if;
    if c ? 'logo' then
      update boss_private.merchant_discount_profiles set logo = c->>'logo' where merchant_id = business.id;
      if not found then
        -- Serialize first enrollment. Failed or rolled back applications
        -- do not consume a place in the first 500.
        perform pg_advisory_xact_lock(hashtextextended('merchant-discount-enrollment', 0));
        insert into boss_private.merchant_discount_profiles (merchant_id, logo, enrollment)
          select business.id, c->>'logo', coalesce(max(enrollment), 0) + 1
          from boss_private.merchant_discount_profiles;
      end if;
    end if;
    return jsonb_build_object('merchant_id', business.id, 'version', business.version);
  end if;

  perform boss_private.merchant_require(actor, 'merchant_locations.manage', merchant, location);
  area := boss_private.deal_market_id(c->>'market', admin);
  if location is null then
    insert into public.merchant_locations (merchant_id, market_id, name, address, city, postal_code, timezone, phone)
    values (merchant, area, btrim(c->>'name'), btrim(c->>'address'), btrim(c->>'city'), c->>'postal_code', c->>'timezone', phone_digits)
    returning * into branch;
  else
    -- The platform preserves market and time zone as part of location identity.
    update public.merchant_locations set name = btrim(c->>'name'), address = btrim(c->>'address'),
        city = btrim(c->>'city'), postal_code = c->>'postal_code', phone = phone_digits, version = version + 1
      where id = location and merchant_id = merchant and version = expected and status = 'active'
        and market_id = area and timezone = c->>'timezone' returning * into branch;
    if not found then raise exception 'Stale location or changed market' using errcode = 'PT409'; end if;
  end if;
  insert into boss_private.merchant_discount_states (location_id, state) values (branch.id, c->>'state')
    on conflict (location_id) do update set state = excluded.state;
  insert into boss_private.discounts_location_coordinates (location_id, latitude, longitude)
    values (branch.id, (c->>'latitude')::double precision, (c->>'longitude')::double precision)
    on conflict (location_id) do update set latitude = excluded.latitude, longitude = excluded.longitude;
  return jsonb_build_object('merchant_id', merchant, 'location_id', branch.id, 'version', branch.version);
end
$$;

create function boss_private.deal_save(c jsonb, actor uuid, merchant uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  original boss_private.merchant_discount_deals;
  next_deal boss_private.merchant_discount_deals;
  annual boss_private.merchant_discount_deals;
  locations uuid[];
  now_at timestamptz := clock_timestamp();
begin
  perform boss_private.merchant_require(actor, 'merchant_offers.manage', merchant);
  if not boss_private.merchant_feature(merchant, 'offers') or not boss_private.merchant_feature(merchant, 'redemption') then
    raise exception 'Merchant offers are unavailable' using errcode = 'PT403';
  end if;
  if not exists (select 1 from boss_private.merchant_discount_profiles where merchant_id = merchant)
    or jsonb_array_length(c->'location_ids') not between 1 and 100 or not c ?& array['standing','location_ids'] then
    raise exception 'Save a logo and choose locations' using errcode = 'PT422';
  end if;
  select array_agg(distinct l.id) into locations
    from jsonb_array_elements_text(c->'location_ids') x
    join public.merchant_locations l on l.id = x.value::uuid and l.merchant_id = merchant and l.status = 'active'
      and l.phone ~ '^[0-9]{10}$'
    join boss_private.merchant_discount_states s on s.location_id = l.id
    join boss_private.discounts_location_coordinates point on point.location_id = l.id
    join public.merchant_markets g on g.id = l.market_id and g.status = 'active' and g.country = 'US';
  if cardinality(locations) is distinct from jsonb_array_length(c->'location_ids') then
    raise exception 'Choose distinct active merchant locations' using errcode = 'PT422';
  end if;
  if exists (select 1 from jsonb_each(c->'variants') v where jsonb_typeof(v.value) <> 'string'
    or v.key <> all(locations::text[]) or btrim(v.value #>> '{}') = ''
    or not boss_private.deal_text_valid(v.value #>> '{}')) then
    raise exception 'Check the coupons for the selected locations' using errcode = 'PT422';
  end if;
  if c->>'deal_id' is not null then
    select * into original from boss_private.merchant_discount_deals
      where id = (c->>'deal_id')::uuid and merchant_id = merchant and version = (c->>'version')::integer for update;
    if not found then raise exception 'Stale deal' using errcode = 'PT409'; end if;
  end if;
  -- Only allowlisted keys reach this function. A card edit never replaces
  -- the stable identity or copies in a caller-supplied redemption count.
  next_deal := jsonb_populate_record(original, c);
  next_deal.id := coalesce(original.id, gen_random_uuid());
  next_deal.version := coalesce(original.version, 0) + 1;
  next_deal.redemptions := coalesce(original.redemptions, 0);
  -- A member gets one daily allowance across all branches. Keep the
  -- original first location's clock even after a merchant edits placement.
  next_deal.usage_timezone := coalesce(original.usage_timezone, (
    select timezone from public.merchant_locations where id = (c->'location_ids'->>0)::uuid
  ));
  next_deal.daily_limit := (c->>'daily_limit')::integer;
  next_deal.total_limit := (c->>'total_limit')::integer;
  next_deal.exclusions := coalesce(c->>'exclusions','');
  next_deal.usage_limit := (c->>'usage_limit')::integer;
  next_deal.discount_bps := (c->>'discount_bps')::integer;
  next_deal.amount_minor := (c->>'amount_minor')::integer;
  next_deal.minimum_minor := (c->>'minimum_minor')::integer;
  next_deal.maximum_minor := (c->>'maximum_minor')::integer;
  select * into annual from boss_private.merchant_discount_deals where merchant_id = merchant and standing;
  if original.id is not null and next_deal.standing <> original.standing then
    raise exception 'Keep the designated standing offer' using errcode = 'PT422';
  end if;
  if next_deal.standing then
    if num_nonnulls(next_deal.usage_limit, next_deal.daily_limit, next_deal.total_limit) > 0
      or c->>'starts_at' is not null or c->>'ends_at' is not null
      or (annual.id is not null and annual.id <> next_deal.id) then
      raise exception 'Keep one unlimited offer for the year' using errcode = 'PT422';
    end if;
    next_deal.starts_at := coalesce(annual.starts_at, now_at);
    next_deal.ends_at := greatest(annual.ends_at, now_at + interval '1 year');
  else
    next_deal.starts_at := greatest(annual.starts_at, coalesce((c->>'starts_at')::timestamptz, original.starts_at, now_at));
    next_deal.ends_at := coalesce((c->>'ends_at')::timestamptz, original.ends_at, annual.ends_at);
    if annual.id is null or next_deal.ends_at > annual.ends_at or next_deal.ends_at <= now_at then
      raise exception 'The standing offer must cover this special' using errcode = 'PT422';
    end if;
  end if;
  if original.id is null then
    insert into boss_private.merchant_discount_deals select next_deal.*;
  else
    update boss_private.merchant_discount_deals set
      version = next_deal.version, description = next_deal.description, offer_type = next_deal.offer_type,
      instructions = next_deal.instructions, exclusions = next_deal.exclusions,
      daily_limit = next_deal.daily_limit, total_limit = next_deal.total_limit,
      photo = next_deal.photo, redemption_method = next_deal.redemption_method,
      discount_bps = next_deal.discount_bps, maximum_minor = next_deal.maximum_minor,
      amount_minor = next_deal.amount_minor, minimum_minor = next_deal.minimum_minor,
      starts_at = next_deal.starts_at, ends_at = next_deal.ends_at, usage_limit = next_deal.usage_limit
    where id = original.id;
    delete from boss_private.merchant_discount_locations where deal_id = original.id;
    delete from boss_private.merchant_discount_features f where f.deal_id = original.id and not exists (
      select 1 from public.merchant_locations l where l.id = any(locations) and l.market_id = f.market_id
    );
  end if;
  insert into boss_private.merchant_discount_locations (merchant_id, deal_id, location_id, variant)
    select merchant, next_deal.id, place, c->'variants'->>place::text from unnest(locations) place;
  return jsonb_build_object('merchant_id', merchant, 'deal_id', next_deal.id, 'version', next_deal.version);
end
$$;

-- Serialize all uses of one merchant with its existing authority fence.
-- Check the holder's current membership at the exact branch under the locks
-- the platform uses for assignment, membership and source changes.
create function boss_private.deal_member_source(holder uuid, location uuid) returns uuid
language plpgsql set search_path = '' as $$
declare
  source public.discount_member_sources;
begin
  select * into source from public.discount_member_sources
    where id = boss_private.merchant_membership_source(holder, location);
  if not found then raise exception 'Current membership required' using errcode = 'PT403'; end if;
  perform 1 from public.discount_memberships where id = source.membership_id for update;
  perform 1 from public.discount_member_sources where membership_id = source.membership_id order by id for share;
  perform 1 from public.organization_modules where organization_id = source.organization_id order by id for share;
  perform 1 from public.household_memberships where person_id = holder and household_id in (
    select subject_id from public.discount_memberships where id = source.membership_id and subject_type = 'household'
  ) order by id for share;
  if not boss_private.rails_actor_current(holder) or not boss_private.discount_source_valid(source.id)
    or boss_private.merchant_membership_source(holder, location) is distinct from source.id
  then raise exception 'Current membership required' using errcode = 'PT403'; end if;
  return source.id;
end
$$;

create function boss_private.deal_issue(c jsonb, actor uuid, merchant uuid, request uuid, replay boolean)
returns jsonb language plpgsql set search_path = '' as $$
declare
  location uuid := (c->>'location_id')::uuid;
  offer uuid := (c->>'deal_id')::uuid;
  source uuid;
  coupon text;
  proof boss_private.merchant_discount_intents;
  deal boss_private.merchant_discount_deals;
  remaining jsonb;
  now_at timestamptz;
begin
  source := boss_private.deal_member_source(actor, location);
  select * into deal from boss_private.merchant_discount_deals where id = offer and merchant_id = merchant for update;
  if not found or (c->>'version')::integer is distinct from deal.version then
    raise exception 'Refresh this offer' using errcode = 'PT409';
  end if;
  select variant into coupon from boss_private.merchant_discount_placements
    where deal_id = offer and location_id = location;
  if not found then raise exception 'Offer unavailable' using errcode = 'PT409'; end if;
  now_at := clock_timestamp();
  if replay then
    -- The original request already spent the use. Never spend it again or
    -- disclose an expired, consumed, differently scoped or outdated code.
    select i.* into proof from boss_private.merchant_discount_intents i
    where i.person_id = actor and i.request_id = request and i.location_id = location
      and i.deal_id = offer and i.version = deal.version and i.source_id = source and i.expires_at > now_at
      and not exists (select 1 from boss_private.merchant_discount_confirmations r where r.intent_id = i.id);
    if not found then raise exception 'Code unavailable' using errcode = 'PT409'; end if;
  else
    remaining := boss_private.deal_remaining(deal, actor, now_at);
    if remaining @> '{"remaining_today":0}' or remaining @> '{"remaining_total":0}' then
      raise exception 'Use limit reached' using errcode = 'PT409';
    end if;
    update boss_private.merchant_discount_deals set redemptions = redemptions + 1
      where id = offer and (usage_limit is null or redemptions < usage_limit) and ends_at > clock_timestamp()
      returning * into deal;
    if not found then raise exception 'Deal limit reached' using errcode = 'PT409'; end if;
    insert into boss_private.merchant_discount_intents (
      person_id, request_id, source_id, deal_id, version, location_id, terms, redeemed_at, expires_at
    ) values (
      actor, request, source, offer, deal.version, location,
      (to_jsonb(deal) - 'photo' - 'redemptions') || jsonb_build_object('variant', coupon),
      now_at, least(now_at + interval '5 minutes', deal.ends_at)
    ) returning * into proof;
    perform boss_private.merchant_audit(actor, merchant, 'deal.issue', proof.id, request);
  end if;
  return jsonb_build_object(
    'token', boss_private.deal_code(proof.seed), 'expires_at', proof.expires_at,
    'redemption_method', deal.redemption_method, 'redemption_id', proof.id, 'instructions', deal.instructions
  ) || boss_private.deal_remaining(deal, actor, now_at);
end
$$;

-- The cashier verifies the use already recorded by the member. Return
-- the exact terms at the time of use, including the selected coupon.
create function boss_private.deal_confirm(c jsonb, actor uuid, merchant uuid, request uuid, replay boolean)
returns jsonb language plpgsql set search_path = '' as $$
declare
  location uuid := (c->>'location_id')::uuid;
  token text := upper(btrim(c->>'token'));
  proof boss_private.merchant_discount_intents;
begin
  if location is null or token is null or token !~ '^[0-9A-F]{12}$' then
    raise exception 'Check the redemption code' using errcode = 'PT422';
  end if;
  select * into proof from boss_private.merchant_discount_intents
    where token_digest = sha256(decode(token, 'hex')) and location_id = location for update;
  if not found or proof.person_id = actor then raise exception 'Code unavailable' using errcode = 'PT403'; end if;
  if replay then
    if not exists (select 1 from boss_private.merchant_discount_confirmations
      where clerk_id = actor and request_id = request and intent_id = proof.id)
    then raise exception 'Request already processed' using errcode = 'PT409'; end if;
  else
    if proof.expires_at <= clock_timestamp() or exists (
      select 1 from boss_private.merchant_discount_confirmations where intent_id = proof.id
    ) then raise exception 'Code expired or already confirmed' using errcode = 'PT409'; end if;
    perform boss_private.merchant_fence(proof.person_id, merchant);
    if boss_private.deal_member_source(proof.person_id, location) <> proof.source_id
      or proof.expires_at <= clock_timestamp()
    then raise exception 'Code unavailable' using errcode = 'PT409'; end if;
    perform boss_private.merchant_require(actor, 'merchant_redemptions.manage', merchant, location);
    insert into boss_private.merchant_discount_confirmations (intent_id, clerk_id, request_id)
      values (proof.id, actor, request);
    perform boss_private.merchant_audit(actor, merchant, 'deal.confirm', proof.id, request);
  end if;
  return jsonb_build_object('redemption_id', proof.id, 'merchant_id', merchant,
    'description', proof.terms->'description', 'variant', proof.terms->'variant');
end
$$;

create function boss_private.boss_merchant_discounts(command jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' set timezone = 'UTC' as $$
declare
  actor uuid;
  admin boolean;
  action text := command->>'action';
  request uuid;
  merchant uuid;
  offer uuid;
  location uuid;
  resource uuid;
  area uuid;
  result jsonb;
begin
  perform boss_private.require_live_auth();
  actor := boss_private.current_person_id();
  if actor is null or not boss_private.rails_actor_current(actor) then
    raise exception 'Sign in required' using errcode = 'PT403';
  end if;
  perform boss_private.deal_validate(command);
  merchant := (command->>'merchant_id')::uuid;
  location := (command->>'location_id')::uuid;
  offer := (command->>'deal_id')::uuid;
  request := (command->>'request_id')::uuid;

  if action = 'office' then return boss_private.deal_office(actor, merchant); end if;
  if action = 'feed' then
    return boss_private.deal_feed(actor, command->>'market', location, offer, coalesce((command->>'offset')::integer, 0));
  end if;

  if action in ('issue','redeem') then
    select merchant_id into merchant from public.merchant_locations where id = location and status = 'active';
  elsif action = 'feature' then
    select merchant_id into merchant from boss_private.merchant_discount_deals
    where id = offer and (merchant is null or merchant = merchant_id);
  end if;
  perform boss_private.merchant_fence(actor, merchant);
  admin := boss_private.merchant_platform(actor, 'merchants.manage');
  if action <> 'intake' and not (action = 'merchant.save' and merchant is null) and not exists (
    select 1 from public.merchants where id = merchant and status = 'active' for update
  ) then raise exception 'Active merchant required' using errcode = 'PT403'; end if;
  if action = 'redeem' then
    perform boss_private.merchant_require(actor, 'merchant_redemptions.manage', merchant, location);
    if not boss_private.merchant_feature(merchant, 'redemption') then
      raise exception 'Redemption unavailable' using errcode = 'PT403';
    end if;
  end if;

  insert into boss_private.merchant_discount_requests (person_id, request_id) values (actor, request)
    on conflict do nothing;
  if action = 'issue' then
    return boss_private.deal_issue(command, actor, merchant, request, not found);
  elsif action = 'redeem' then
    return boss_private.deal_confirm(command, actor, merchant, request, not found);
  elsif not found then
    raise exception 'Request already processed' using errcode = 'PT409';
  end if;

  if action = 'intake' then
    perform pg_advisory_xact_lock(hashtextextended('merchant-intake:' || actor::text, 0));
    if (select count(*) from boss_private.merchant_discount_intake
        where person_id = actor and created_at > clock_timestamp() - interval '1 day') >= 10 then
      raise exception 'Too many submissions' using errcode = 'PT429';
    end if;
    insert into boss_private.merchant_discount_intake (person_id, submission)
      values (actor, command - 'action' - 'request_id') returning id into resource;
    return jsonb_build_object('intake_id', resource);
  elsif action in ('merchant.save','location.save') then
    result := boss_private.deal_profile_save(command, actor, merchant, admin);
    merchant := (result->>'merchant_id')::uuid;
    resource := coalesce((result->>'location_id')::uuid, merchant);
  elsif action = 'deal.save' then
    result := boss_private.deal_save(command, actor, merchant);
    resource := (result->>'deal_id')::uuid;
  elsif action = 'push.save' then
    perform boss_private.merchant_require(actor, 'merchants.manage', merchant);
    if not exists (
      select 1 from boss_private.merchant_discount_deals d
      join boss_private.merchant_discount_profiles p on p.merchant_id = d.merchant_id
      where d.id = offer and d.merchant_id = merchant and p.enrollment <= 500
    ) then raise exception 'Beta draft access required' using errcode = 'PT403'; end if;
    insert into boss_private.merchant_discount_drafts (deal_id, message)
      values (offer, btrim(command->>'message'))
      on conflict (deal_id) do update set message = excluded.message;
    resource := offer;
    result := jsonb_build_object('merchant_id', merchant, 'deal_id', offer);
  elsif action = 'feature' then
    if not admin then raise exception 'Platform access required' using errcode = 'PT403'; end if;
    select g.id into area from boss_private.merchant_discount_locations p
      join public.merchant_locations l on l.id = p.location_id
      join public.merchant_markets g on g.id = l.market_id
      where p.deal_id = offer and g.market = command->>'market' order by g.id limit 1;
    if not found then raise exception 'Choose a market for this deal' using errcode = 'PT422'; end if;
    delete from boss_private.merchant_discount_features where deal_id = offer and market_id = area;
    if command->>'rank' is not null then
      insert into boss_private.merchant_discount_features (market_id, rank, deal_id)
        values (area, (command->>'rank')::integer, offer);
    end if;
    resource := offer;
    result := jsonb_build_object('merchant_id', merchant, 'deal_id', offer);
  else
    raise exception 'Invalid action' using errcode = 'PT422';
  end if;
  perform boss_private.merchant_audit(actor, merchant, 'discount.' || action, resource, request);
  return result;
exception
  when unique_violation then raise exception 'This value is already in use' using errcode = 'PT409';
  when data_exception or check_violation or not_null_violation or foreign_key_violation then
    raise exception 'Check your entries' using errcode = 'PT422';
end
$$;

create function public.boss_merchant_discounts(command jsonb) returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select boss_private.boss_merchant_discounts(command)
$$;

do $$
declare
  relation_name text;
  helper regprocedure;
begin
  foreach relation_name in array array[
    'merchant_discount_profiles', 'merchant_discount_deals', 'merchant_discount_locations',
    'merchant_discount_features', 'merchant_discount_drafts', 'merchant_discount_intake',
    'merchant_discount_requests', 'merchant_discount_intents', 'merchant_discount_confirmations',
    'merchant_discount_states'
  ] loop
    execute format('alter table boss_private.%I enable row level security', relation_name);
    execute format('revoke all on table boss_private.%I from public, anon, authenticated, service_role, boss_payment_worker, boss_discounts_push_worker', relation_name);
  end loop;
  for helper in select oid::regprocedure from pg_proc
    where pronamespace = 'boss_private'::regnamespace and proname in (
      'deal_image_valid','deal_terms_valid','deal_standing_guard','deal_location_guard','deal_markets',
      'deal_market_id','deal_office','deal_feed','deal_validate','deal_profile_save','deal_save',
      'deal_text_valid','deal_code','deal_remaining','deal_member_source','deal_issue','deal_confirm'
    )
  loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role, boss_payment_worker, boss_discounts_push_worker', helper);
  end loop;
end
$$;
revoke all on boss_private.merchant_discount_placements from public, anon, authenticated, service_role, boss_payment_worker, boss_discounts_push_worker;
revoke all on function public.boss_merchant_discounts(jsonb), boss_private.boss_merchant_discounts(jsonb)
  from public, anon, authenticated, service_role, boss_payment_worker, boss_discounts_push_worker;
grant execute on function public.boss_merchant_discounts(jsonb), boss_private.boss_merchant_discounts(jsonb)
  to authenticated;
