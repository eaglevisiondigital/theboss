-- Decision 32 selects Emerald Coast for the Discounts reviewer and launch
-- catalog. Provision the market anchor without publishing a catalog. The
-- approved city list, merchant locations, and offer terms are owner inputs.
insert into public.merchant_markets (country, region, market, status)
values ('US', 'FL', 'Emerald Coast', 'inactive')
on conflict (country, region, market) do nothing;
