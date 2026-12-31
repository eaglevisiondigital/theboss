# BOSS member TEST review

Run from `apps/platform` using the platform's Node 24 setup. No payment, checkout, email, SMS, geocoding or hosting service is required. The server binds to loopback only. Use fresh private directories for each review. Keep account codes, screenshots and database files out of git.

## Reproduce

Use the merchant draft for the full review. On a combined checkout set `BOSS_TEST_MERCHANT_SQL` to the absolute path of `supabase/migrations/20261229111340_merchant_discounts.sql`. The preview verifies the reviewed file, applies the migration once in chronological order and includes intake history and consent when present. The standalone fixture omits those three migrations so the original counter remains testable. This choice only affects fresh local fixtures. From the repository root, fetch its branch if needed and export its reviewed, unmodified migration to a temporary file. The runner checks its SHA-256 before loading it. This does not change either branch.

```sh
git fetch origin codex/merchant-discounts-backend
export BOSS_TEST_MERCHANT_SQL="$(mktemp)"
git show d2d8f63705afecbfe0d50a4170e4dded63e011fd:supabase/migrations/20261229111340_merchant_discounts.sql > "$BOSS_TEST_MERCHANT_SQL"
cd apps/platform
npm ci
export PORTAL_KEYS_DIR="$(mktemp -d)"
export PORT=3100
npm run preview:member
```

Use the temporary account codes in `$PORTAL_KEYS_DIR/accounts.json`. Open `http://127.0.0.1:3100/trial/austin` as `trial-one`. The synthetic Austin ZIP is 78701. Pick Owls Basketball. Sign out, then use `platform-admin` at `/trial-admin` to record a $25 TEST gift for that person and team. Sign out and return as `trial-one`. The shared card and fundraiser entry points are `/wallet` and `/wallet/deal/<id>`. The owning page can link to either. A signed-in account needs a trial record. Active trials can browse. Premium and current market coverage are required to redeem.

For a fresh automated walk use the same shell settings in both processes. Start the server in the background, wait for the account file, then run the walk before making any manual signups. The walk needs Playwright Core and its Chromium browser. Set `BOSS_TEST_BROWSER_EXECUTABLE` for a system Chromium and `BOSS_TEST_PLAYWRIGHT_MODULE` if Playwright Core is installed separately.

```sh
export BOSS_TEST_OUTPUT="$(mktemp -d)"
EXPECTED_PORTAL_REVISION="$(git rev-parse HEAD)" node scripts/member/walk.mjs
node --import tsx --test scripts/member/concurrency.test.ts
```

The concurrency test requires an unprivileged process and PostgreSQL 17 tools from `pg_config --bindir` or `PG_BINDIR`. It creates its own temporary cluster and Unix socket. The walk writes `checks.json` and screenshots to the output directory. To run platform validation, use the format-only environment from the repository validation workflow and run `env -u BOSS_TEST_MERCHANT_SQL npm run validate`.

## What this exercises

- The existing back-office trial registry uses the signed-in person and the campaign row read by the city page. The eight synthetic campaign examples are in `src/lib/member/cities.fixture.json`. Add another campaign and any missing ZIP or exact address under `/trial-admin`. A given home address must have a TEST reference point. Both reviews use the [registry's premium rule](../../src/lib/trials/premium.sql). To qualify, a member must make a single TEST donation of $25 or more to the chosen team or organization before the signup anniversary. Premium runs for one UTC calendar year from the first qualifying gift. Access ends at the exact anniversary, with February 29 clamped to February 28. Smaller gifts do not add up and later gifts do not extend access. Reopening an older local member preview recalculates the end from the recorded gift.
- The sample journal accepts trusted noncash TEST events. Each row balances against its clearing entry. History pages show up to 50 rows. Older activity uses the last displayed entry as an account-scoped cursor. Search narrows the eligible cards by business, location, offer, city or ZIP. Totals cover the entire ledger. A use has zero Bucks cost. The wallet does not change household grants or create gift credits.
- The merchant integration reads every page of the eligible feed and sends the displayed deal version, branch and unique request ID on Redeem. The BOSS token stays out of history. A clerk can confirm it once. The receipt stops displaying it after five minutes or sooner if the offer or premium access expires. Refresh refuses used or expired tokens. Directions and calls are device actions only.
- New eligible placements enter the existing consent-aware TEST inbox through `publishMemberDealAlerts`. The member preview checks at startup and on signed-in activity. The merchant publication process can call this function in its transaction. Only local synthetic accounts and fixtures are used. There is no external delivery job.
- With `BOSS_TEST_MERCHANT_SQL` unset, the standalone review uses the base branch's merchant revisions, native redemption and synthetic counter assignments with fixture rules for daily limits, variants and display methods. The proof displayed in that review is a receipt for an already consumed use. Use a different empty directory when switching modes. Once the merchant RPC is present, an empty feed or denied issue cannot fall back to the standalone counter.

All proposed SQL belongs to the review harness. No application migration, hosted route, production configuration, merchant editing UI, Money Board or payment provider changes are required.

## Local member navigation

With the member review enabled, open `/es/trial/niceville` and sign in with a fresh sample account. The English and Spanish signup screens share the same campaign binding, choices, consent flags and version check. The account, login and validation messages are in English. The public Spanish examples run separately and never post to this server.

An enrolled adult with dashboard access can open the wallet from that dashboard or an authorized fundraiser page. The page's featured text does not establish eligibility. The wallet always reloads offers for the signed-in member.

The signed inbox links a delivery to its exact eligible deal and location using the current feed version. The coupon view checks access again. Manual TEST notices and unavailable offers stay readable without a link. No receipt, token, phone number or email address is added to alert content. The inbox remains the only destination.
