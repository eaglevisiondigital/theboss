# Merchant discounts in TEST

The draft extends the BOSS merchant directory and discount memberships. Only the Platform Synthetic preview can open the new screens. The existing preview gate, verified session, current account, merchant roles and membership coverage all still apply. BOSS is not live and does not process funds here.

## Review routes

| Route | Access and behavior |
| --- | --- |
| `/app/merchants/discounts` | Open a business to edit it, its locations and its offers. Only a platform administrator can create the listing. The existing reviewed merchant access process assigns its owners. A clerk can check a recorded redemption only at an assigned location. |
| `/app/merchants/discounts/intake` | Signed-in intake for the landing page. Submissions stay pending. The marked authorization slot collects no consent and grants no merchant rights. |
| `/app/merchants/discounts/offers` | A TEST view of eligible cards. An optional market filter narrows the member's existing coverage. The wallet and fundraiser pages have separate owners. |

Set `BOSS_PLATFORM_ORIGIN` to the exact origin, including the port on localhost, for same-origin form submissions. Use the existing protected platform preview configuration with the designated synthetic project. The rollback proof leaves no installed schema or hosted app.

## Data contract

Call `public.boss_merchant_discounts(command jsonb)` with the signed user's Supabase client. The only reads are `office` and `feed`. Each write has a fresh UUID `request_id`. Use the same ID and identical inputs to retry a lost checkout response.

- `office` lists accessible businesses. Supply `merchant_id` to get the authorized profile, locations, offers, featured positions and saved drafts. The response includes the actions allowed for this user.
- `merchant.save`, `location.save` and `deal.save` take the resource ID and current `version` for edits. Existing locations keep their original market and time zone. Complete older locations with a state, phone and coordinates before adding them to a deal.
- `deal.save` takes `location_ids` and an optional `variants` object keyed by those IDs. A variant replaces the coupon wording at that branch. The offer's structured amounts, limits and method remain shared. Percentages use basis points and dollar amounts use cents. Logo and photo uploads are resized WebP images. The saved data immediately supplies the card art, offer text, terms and placements. Merchant samples cannot be spent.
- One designated unlimited offer covers the year. Saving it keeps its original start and extends coverage through at least one year from the save. All specials must fit that window. An edit keeps the same deal ID and use history. A merchant can renew an expired standing offer before adding more specials.
- `feature` sets or clears a unique rank from 1 to 18 per market. Only an administrator can assign it. `push.save` saves text for the selected deal's areas. The first 500 discount profiles qualify by enrollment order. Q3 2027 is planned. Sending is disabled and no delivery job is created.
- `intake` stores the initial business, location, offer, media and checkout instructions together for later review. The landing page can submit the same fields as the intake form. It cannot sign an agreement or publish a listing.

## Member handoff

Use the same feed and redemption request for every member entry point. The RPC checks current BOSS membership sources for the market. It does not grant access based on a referral city or edit the separate trial registry.

1. Call `feed` with optional `market`, `deal_id`, `location_id` and zero-based `offset`. Fetch the next 12 placements while `has_more` is true. Group by deal ID. For detail, filter by that ID and collect all pages before ordering by distance. Each placement carries one eligible branch's name, address, city, state, ZIP, phone, coordinates, time zone and coupon wording. Use `variants[location_id]` when present, otherwise use `description`. The feed includes the merchant description and exclusions. It contains no redemption code or checkout instructions.
2. Viewing a coupon is read-only. On the member's explicit **Redeem** tap call `issue` with `deal_id`, `location_id`, the displayed `version` and `request_id`. That transaction records one use. Keep its `redemption_id` as the reference for the member ledger. Do not submit another use for the same tap.
3. Show the returned instructions and the selected `app`, `code`, `barcode` or `qr` instrument. A BOSS-held random seed supplies the one-time code. Code 128 and QR draw that value locally. No external URL handles a redemption. A code lasts at most five minutes and ends sooner if the deal expires. An exact retry can recover an active unconfirmed code.
4. A clerk submits `redeem` with `location_id`, `token` and a separate request ID. A keyboard scanner works like manual entry. Confirmation returns the original use ID and branch terms. It never increments usage. Repeating that exact clerk request recovers the same confirmation.
5. `remaining_today`, `remaining_total` and `remaining_global` are separate counters. Null means unlimited. Zero means exhausted. Daily and total member limits span branches. Midnight uses the first submitted location's time zone, fixed when the deal is created. Global caps are 100, 1,000 or 10,000 across all members and branches. Exhausted offers remain visible through the end of the offer.

## Reproduce the checks

Run these in a disposable checkout with PostgreSQL 17 and the platform's standard Node setup.

```sh
bash supabase/tests/run-local.sh --test phase8a_merchant_discounts.sql
bash supabase/tests/run-local.sh --test8a
bash supabase/tests/run-local.sh
cd apps/platform
npm ci
node --import tsx --test tests/merchant-discount*.test.ts
npm run validate
```

The local suite covers all six offer shapes, placement, exclusions, access boundaries, version conflicts, expiry, beta eligibility at 500 and 501, and all four redemption modes. The merchant concurrency suite fills 99 slots through the RPC, then coordinates two members redeeming at different branches. It checks both the aggregate and the use records.

For a rollback-only SQL review, inspect the migration and [synthetic SQL proof](../supabase/tests/preview/merchant-discounts-rollback.sql) together. Use a fresh synthetic transaction with short timeouts and the transaction-local marker `boss.preview_environment = 'merchant-discounts-rollback'`. The proof rolls back its own sample rows. The outer transaction must roll back the migration as well. Keep local bootstrap scripts off hosted databases.

The Platform Synthetic run covered pending intake, an owner edit, location creation, the standing rule, a draft, scoped card data, limits, QR issuance and confirmation. The expanded four-mode SQL proof and the browser checks ran locally. The browser checks used synthetic request context and local database transport. They do not establish hosted browser acceptance or physical POS compatibility.

## Local intake receipt check

The additional migration exposes the current submitter's ten most recent summaries through `boss_my_discount_submissions()`. A pending receipt does not create a business or grant authorization. No submitted images, phone numbers or addresses are returned. The intake screen keeps the form available and warns if history cannot load.

Run `psql -X -v ON_ERROR_STOP=1 -f supabase/tests/merchant_intake_history.sql` only in a fresh disposable local database with role creation permission. This isolated test stubs the identity boundary and rolls back. It does not exercise the hosted authentication service or the complete migration chain.

## Optional consent after submission

The separate TEST consent step starts empty. The intake form still cannot collect consent, authorize a merchant, create ownership or publish a listing. A signed submitter can review configured text on a pending receipt and explicitly record or withdraw their own acknowledgement. The database retains the actor, receipt, original wording, revision and timestamp of each decision. Older accepted receipts remain accessible after newer submissions and after form retirement. The approval and ownership processes are independent.

Only a trusted operator can add a reviewed version to the private form registry. A new null body retires the form. This draft supplies no approval wording, delivery job, public configuration operation or legal signature. The only example wording lives inside the rollback test. The migration and new functions were exercised on a private PostgreSQL 17 socket with synthetic fixtures.

The Phase 8A merchant discounts SQL test covers absent, active, retired and superseded forms. Application tests in `tests/discount-consent.test.ts` cover missing confirmation, malformed and ambiguous records, and binding withdrawal to the prior event.
