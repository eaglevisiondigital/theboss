# BOSS Books and fundraiser review

This is a standalone synthetic review of Team funds, My Funds, fundraiser management and Boss Bucks Discounts trials. The server uses the portal's directory and verified relationship model with fictional account codes. The fundraiser simulation uses December 22, 2026. Account events use the server clock in UTC. Use sample data only. There is no production route, database migration, live identity, merchant account, card operation, payout instruction or withdrawal action.

For the local PostgreSQL 17 Money Board round, use the [missions trip and Money Board checklist](MONEY-BOARD-CHECKS.md). That review runs with `npm run preview:money-board`.

## Review locally

From `apps/platform` with the pinned Node 24 and npm 11 dependencies, run the following commands.

```sh
npm ci --ignore-scripts
npm run preview:back-office
```

Open `http://127.0.0.1:3100`. Sign in with a test account and its fresh code from `.next/back-office/accounts.json`. Set `PORTAL_KEYS_DIR` to a private directory outside Git to use another location. Never commit or post codes, sessions or private test output. Restarting resets sessions and codes. Account data, team pages, campaigns, receipts, prizes, agreements and Books persist in the private PostgreSQL directory under `boss/`. Use a fresh private directory to start a new walk. `BOSS_LOCAL_UI_ORIGIN` can point at a separate loopback platform server to open its existing Messages search with the campaign name. The handoff sends no message and transfers no identity.

| Account | Scope to review |
| --- | --- |
| coordinator | Fall drive covers Owls Basketball and Hawks Soccer. Owls clinic covers Owls only. Manage campaigns, agreements, test history and offline receipts. |
| coach | Manage the assigned campaigns, read payout calculations and open the books for either assigned team. |
| team-admin | Review Owls books and record an offline method and note. No campaign administration. |
| parent | View the same posted allocations by child, team or fundraiser. Try the Basketball season fee and check the corresponding team credit as coach. Discounts has its own membership view. |
| school-admin, org-admin, platform-admin | Separate dashboards. Organization admins can inspect the disconnected settlement and chargeback design. |
| trial-one, trial-two, trial-three | Existing synthetic adults. Follow a city link to enroll. Return to the account home at the root. Other adult portal roles can also follow a link and retain their dashboard with a link to membership. Minors and merchants are excluded. |
| kid, merchant | Account only. No back-office sections or direct read access. |

The roster accepts UTF-8 CSV with `name,team,jersey`, up to 100 rows and 48,000 bytes per file. Jersey is optional. Use exact official team names. Roster entries never establish guardianship. Share links and QR codes require preview sign-in. The participant page, earnings, leaderboard and earnings export read the same sale rows. A paused or ended campaign stops serving share links. Duplicating creates a paused copy with new links and no financial history.

## Generated fundraising pages

Open **Teams & fundraisers** to create or select a team. A coordinator can edit the team story, goal and featured deals or duplicate the page. New teams start with the creator’s scoped administration grant and an empty roster. Featured deals are fundraising page descriptions only. No merchant record, eligibility, redemption or wallet credit is created.

Coordinators and coaches can start a fundraiser for one or more of their teams. Existing official rosters seed the participant pages. Adding a name or importing CSV creates new participants and links without granting guardianship. A paused fundraiser is immediately visible to its managers under **Fundraiser page**. Resume the campaign within the review date window to open the signed-in share links. For this repeatable review the team campaign clock uses the portal fixture date. Individual missions trips use the local database clock.

**Duplicate for a group** on a fundraiser copies its page story, goal, featured deals, dates and proposed rates. Its roster comes from the destination team. Receipts, payout authorization, agreement reference, prize outcomes and family access do not transfer. The separate **Duplicate** on Overview keeps the original teams and roster, gives participants fresh page IDs and starts without an agreement.

Staff and families see the same campaign status. A resumed fundraiser shows **Upcoming** before its start date. On the start and end dates it is **Active**. After the end date it shows **Ended** and a manager can extend its dates unless it was ended permanently. Only an active campaign accepts a synthetic receipt from an operator with offline permission. Its sale date must fall between the start date and the review date, inclusive.

The operator can record a synthetic direct or card receipt. A coach can manage the roster, challenges, prizes and campaign status. Only a coordinator can save agreements or move through payout stages. Posted or approved payouts block further TEST sales. Existing share and QR tools and the scoped Messages handoff remain available. No message is sent. The parent’s **My fundraisers** tab follows existing household and team relationships. It keeps a child’s own figures and status visible while inactive share links remain closed.

The private SQL in `scripts/back-office/fundraising.sql` runs only in the isolated review engines. PostgreSQL stores team and campaign settings, roster rows, receipts and challenges. The page view derives stable paths from row identifiers. A single revision check and transaction cover each staff or Books action. Foreign keys bind each receipt to a participant, team and campaign. The application computes standings and exports from those same rows. The normal server retains its records across restarts. The optional Money Board server recreates the full local cluster on every run. No deployment migration is included.

## Sponsor tiers

Choose a fundraiser and open **Sponsors** as a coordinator or coach assigned to every team on that fundraiser. Enter a sponsor name and choose Bronze, Silver, Gold or Platinum. Use **Edit** to correct the name, change the tier or remove a sponsor. Staff can prepare sponsors before launch and while paused. Ended fundraisers keep a read-only list.

The name and tier appear together on the organization dashboard, the fundraiser and its participant pages. The organization dashboard groups sponsors by fundraiser. The same sponsor may support different campaigns at different tiers. Sponsors are listed by tier, from Platinum to Bronze, then alphabetically. Existing rules still determine who can open each page.

The private PostgreSQL campaign profile holds the assignments. The tier is a recognition label. It has no price, payment, payout or balance attached to it. Duplicating a fundraiser starts a fresh sponsor list.

Run the sponsor checks from `apps/platform` with `node --import tsx --test tests/fundraising-sponsor*.test.ts`. For the signed-in browser check, start a fresh loopback preview with a dedicated `PORTAL_KEYS_DIR`. In a second terminal use the same directory and `PORT`, set the Chromium executable and run the following commands.

```sh
export EXPECTED_PORTAL_REVISION="$(git rev-parse HEAD)"
export BOSS_TEST_OUTPUT="$(mktemp -d)"
node scripts/back-office/sponsor-walk.mjs
```

Restart that disposable preview with the same private directory. Run `node scripts/back-office/sponsor-walk.mjs --reopen` in the second terminal to verify the saved changes. The browser submits only logins and sponsor forms. It checks both screen widths, the organization dashboard, the campaign, a linked child's page, an unrelated campaign and the parent's management restriction. Keep preview login codes private.

## Account and trial review

The standalone preview uses the first six platform identity migrations with an embedded PostgreSQL runtime and local Auth stubs. The same `public.people` and `public.user_accounts` joins serve all account sign-ins. Login checks both active statuses. `public.people.trial_status` begins at `none`. The application updates that row throughout enrollment, cancellation and premium activation. It does not replace `people.status`, create another person, or copy a person into a membership table. A row in the TEST donation journal must match the chosen organization or team. The journal trigger and grant update commit together. Small donations do not add up toward the threshold.

The [account checklist](TRIAL-CHECKS.md) names the checks for the ten review items. Trial changes are isolated in the draft SQL files under `src/lib/trials` and the standalone server. No deployment migration is added. The existing public site and live payment and membership paths are untouched.

1. Open `/trial/austin` as `trial-one` or `/trial/dallas` as `trial-two`. Use synthetic information only. Example ZIPs and an optional street match are in the form. The term comes from the linked campaign and the first campaign is bound to that signed-in session.
2. From the platform administrator dashboard, open **Manage Boss Bucks trials**. Add a city campaign and its sample ZIP locations, record a TEST donation, or add a new discount. Use a fresh reference for each new event. Changes invalidate previously loaded forms.
3. View the member home at `/`. A free trial can see nearby offers. Premium unlocks their codes. Each selected channel has a separate entry in the TEST inbox. The inbox is the only destination. No third-party geocoding, email, text message, checkout or wallet operation occurs.
4. Cancellation stops trial access and turns alerts off. The first single TEST donation of $25 or more to the chosen recipient before the signup anniversary starts **one full calendar year of premium from that donation**. This can happen after cancellation or trial expiry without restoring consent. A later gift or replay does not move the end. The exclusive premium anniversary preserves the donation time in UTC, with February 29 clamped to February 28 in the following year. Expiry is checked at read time.

## Calculation and records

- The campaign stores all tier boundaries, five per-card amounts, both commissions, the tier method and per-product percent or dollar terms. Sample terms live in `src/lib/back-office/agreements.fixture.json`. The sample thresholds and non-card splits are for testing only.
- Cards use net settled volume per team and campaign. Direct support and board percentages apply after refunds, using integer basis points rounded down to cents. Fixed amounts apply per unit. A fully refunded sale earns nothing. The remainder is shown separately as platform revenue before costs. These preview conventions require confirmation before real use.
- A saved agreement and reconciled test sales are required for a calculation. All transitions and exports recheck the calculation and its inputs. Approval locks the terms. Recording an existing test receipt creates test history only. The CSV has one row per product, team and recorded stage. Stages describe the same payout and must never be added together.
- Family and team books use a separate posted allocation journal. Sales, projections, pending rows and recognition do not create wallet value. Each debit retains its original allocation. The default scope requires the same organization, household, child, team and campaign. A trusted allocation can explicitly allow a named fee for a different linked child or team within that household, organization and campaign. Sample allocations have no exceptions.
- A fee is either unpaid, covered by one internal journal transfer, or backed by an offline record with method, administrator, timestamp and note. A stale form or concurrent write is rejected. No external funds or cash balances are changed.

## Reproduce the checks

Run `npm run validate` with the platform workflow's compilation fixtures. For just this review run `node --import tsx --test tests/back-office-*.test.ts`. Start a fresh preview and run the browser walk in a second terminal.

```sh
export EXPECTED_PORTAL_REVISION="$(git rev-parse HEAD)"
export BOSS_TEST_BROWSER_EXECUTABLE=/usr/bin/chromium
node scripts/back-office/walk.mjs
node scripts/back-office/trial-walk.mjs
node --import tsx scripts/back-office/verify-accounts.ts local
```

For date and trial-copy comparisons, use the [isolated signup walkthrough](TRIAL-CHECKS.md#matching-campaign-dates-and-signup-copy). Pass `--trial-proof` to both the local server and the browser script. It uses the same UTC signup time as the database proof for all three campaign terms.

Set `BOSS_TEST_PLAYWRIGHT_MODULE` if Playwright Core is outside the module search path. Use the same `PORT` and `PORTAL_KEYS_DIR` as the local server. Use different `BOSS_TEST_OUTPUT` directories for the two browser scripts or use their separate defaults under `.next/`. The account proof uses a fresh isolated engine and prints synthetic before, during and after rows. The browser walks require an installed Playwright Core and Chromium.

For the team creation and copying proof use a fresh `PORTAL_KEYS_DIR` with `npm run preview:back-office`. In another terminal run the commands below from the same checkout, with the same directory, port and Chromium path. The second pass uses the original records with fresh login codes.

```sh
node --import tsx --test tests/fundraising-{groups,pages,staff,store}.test.ts
node scripts/back-office/fundraising-walk.mjs
# Stop and restart the review server using the same private directory.
node scripts/back-office/fundraising-walk.mjs --reopen
```

The fundraising walk checks the upcoming and expired windows before extending the fundraiser. It records direct support and card receipts, exports six payout rows across two products and three stages, and copies the fundraiser into another group. In the second pass the original keeps its TEST payout. The copy shows the proposed percentage and dollar rates with no agreement reference or payout actions. Keep the generated CSV and screenshots outside Git with the other synthetic evidence.

Only the exact platform deploy-preview context for draft PR 75 can build the review function. The adapter checks site, deployment, host and revision, uses one-way review-code verifiers and saves a disposable per-deploy snapshot with conditional writes. This PR-specific build override belongs only on the review branch. For a hosted walk use the verified review host in `CODEX_PREVIEW_HOST`, the full PR SHA in `EXPECTED_PORTAL_REVISION` and the dedicated private review-code directory in `PORTAL_KEYS_DIR`. Never send local codes to a hosted review. Hosted review and authenticated Supabase TEST acceptance are separate checks. The latter requires the protected staging site's verified deployment and access inputs in the [staging checklist](../../../../docs/staging-parity-checklist.md).
