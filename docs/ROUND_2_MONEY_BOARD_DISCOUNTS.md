# Money Board and Bucks Discounts verification

November 29, 2026 CST. BOSS is not live and is not processing funds. Evidence uses synthetic data, a network-disabled disposable PostgreSQL 17 cluster, and a loopback Chromium walkthrough with an inert signed-session and RPC test fixture.

Candidate baseline `f9bbeef7273074f68aa9270dff1bb276a1f95a22` pointed the Money Board Deals footer at the missing `/app/discounts` route. The working replacement is `/app/boss-bucks/deals` at `fdb51d5fd462802e9aaacd7f74241622d1beb6ba`. The Round 1 SHA `7a25c583` was absent from the available candidate and branch refs, so this record verifies the replacement directly. The written-spec changes are `c1edcacd5b2185957947a6798a65d10570ff63c8` and `6a4ff77e4423333a6e748d6f22f4a67044685566`.

## Money Board mechanics

| Check | Result | Evidence |
| --- | --- | --- |
| Unique tiles and selection | PASS | The parser rejects duplicate ordinals with distinct IDs in both a board projection and a cart. Adding an existing tile again retains three rows in SQL. |
| Donate | PASS | Selecting $5, $10 and $15 produces an exact $30 cart. The rendered board exposes separate Donate and Spin controls. |
| Spin | PASS | A suggestion excludes the selected IDs and creates zero reservations and zero claims. Adding the suggestion increases the same $30 cart by exactly the suggested tile amount. |
| Checkout hold | PASS | The default group reserves the three rows for exactly 600 seconds in SQL. Contract tests accept 480, 540 and 600 seconds and reject 479 and 601. |
| Claimed after verified payment | PASS | Preparing checkout produces awaiting-payment state, zero provider operations, zero success evidence, zero claims and zero verified gross. Anonymous success ingestion is denied. A trusted synthetic success fixture then creates exactly three claims tied to one evidence row. |
| Deals route | PASS | The Money Board footer renders the signed member Deals URL. The local Chromium session opened that route and exercised each range. |

The grouped PostgreSQL run passed seven suites, including 31 core, 28 financial and 65 security assertions, and 14 observed contention races. [Core assertions](../supabase/tests/money_board_grouped_core.sql) [Application contracts](../apps/platform/tests/money-board.test.ts)

## Bucks Discounts surfaces

| Surface | Result | Evidence |
| --- | --- | --- |
| Home | PASS | Signed Chromium visit rendered the five navigation links and opened Deals. |
| Deals | PASS | Chromium selected Local, Metro, Statewide and Nationwide and showed a distinct synthetic result with an exact-location offer link for each. PostgreSQL verified the city, market, state and country boundaries. Eligible-offer access remains governed by the existing membership and location checks. |
| Near Me | PASS | Chromium reached Near Me through the Discounts tab, granted location access and received a nearby result. Synthetic coordinates `40.004, -80.002` became `40, -80` before lookup. Account navigation restored the default geolocation restriction. Anonymous access redirected to login. PostgreSQL proved exactly 30 unique merchants in distance order, one nearest location per merchant, and location-management authorization. |
| Favorites | PASS | Chromium added a merchant from Deals, saw it on Favorites and removed it. PostgreSQL proved native favorite persistence and isolation between two signed people. |
| Account | PASS | Chromium rendered signed memberships, one-time claim and physical activation. This surface links separately to the noncash Wallet and preserves existing product and inventory deep links. |

Local means an explicitly entered city within the active selected market. Metro means that configured market. Statewide and Nationwide use its state and country. Near Me requires coordinates on participating business locations. Coordinates are entered by an actor with existing location management authority. [Discovery SQL assertions](../supabase/tests/phase8a_discounts_discovery.sql) [Application contracts](../apps/platform/tests/discounts-discovery.test.ts) [Membership rendering](../apps/platform/tests/discounts.test.ts)

## Reproduction

- Application `npm run validate` passed TypeScript, lint, 722 tests and the Next.js build. The run used the existing format-only environment fixture and `umask 022` so the repository's diagnostic file-permission test could distinguish a deliberately public file.
- With the pinned PostgreSQL 17 image, `supabase/tests/run-local.sh --testgrouped` exercised the Money Board mechanics. `supabase/tests/run-local.sh --test phase8a_discounts_discovery.sql` passed 17 discovery assertions after replaying 130 migrations.
- The loopback Chromium smoke used a signed synthetic fixture and mocked network responses. It exercised all five routes through the application's normal navigation. The database tests independently exercised the actual RPCs and role checks.

## Visual comparisons awaiting approved images

No visual comparison against the approved mockups was performed. These are the pending comparisons.

| Surface | Compare against supplied image |
| --- | --- |
| Money Board | Header and brand artwork, Donate and Spin controls, tile grid and state hierarchy, cart, hold and checkout views, activity and mobile navigation. |
| Bucks Discounts Home | Header and navigation placement, introductory cards, deal discovery actions, image treatment and responsive spacing. |
| Bucks Discounts Deals | Range controls, market filters, offer and merchant cards, location details, favorite controls and empty-state layout. |
| Bucks Discounts Near Me | Location prompt and permission states, location result treatment, distance labels, list ordering presentation and empty states. |
| Bucks Discounts Favorites | Saved merchant list and card layout, favorite controls and empty state. |
| Bucks Discounts Account | Membership card and identity display, coverage and status labels, activation and claim actions, and account navigation placement. |
