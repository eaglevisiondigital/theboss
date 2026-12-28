# BOSS Books and fundraiser review

This is a standalone synthetic review of Team funds, My Funds and fundraiser management. The server uses the portal's directory and verified relationship model with fictional account codes. Its catalog, directory and campaign clock are fixed at the portal fixture date, December 22, 2026. Use sample data only. There is no production route, database migration, live identity, merchant account, card operation, payout instruction or withdrawal action.

## Review locally

From `apps/platform` with the pinned Node 24 and npm 11 dependencies, run the following commands.

```sh
npm ci --ignore-scripts
npm run preview:back-office
```

Open `http://127.0.0.1:3100`. Sign in with a test account and its fresh code from `.next/back-office/accounts.json`. Set `PORTAL_KEYS_DIR` to a private directory outside Git to use another location. Never commit or post codes, sessions or private test output. Restarting the preview resets its in-memory records and codes. `BOSS_LOCAL_UI_ORIGIN` can point at a separate loopback platform server to open its existing Messages search with the campaign name. The handoff sends no message and transfers no identity.

| Account | Scope to review |
| --- | --- |
| coordinator | Fall drive covers Owls Basketball and Hawks Soccer. Owls clinic covers Owls only. Manage campaigns, agreements, test history and offline receipts. |
| coach | Manage the assigned campaigns, read payout calculations and open the books for either assigned team. |
| team-admin | Review Owls books and record an offline method and note. No campaign administration. |
| parent | View the same posted allocations by child, team or fundraiser. Try the Basketball season fee and check the corresponding team credit as coach. Discounts has its own membership view. |
| school-admin, org-admin, platform-admin | Separate dashboards. Organization admins can inspect the disconnected settlement and chargeback design. |
| kid, merchant | Account only. No back-office sections or direct read access. |

The roster accepts UTF-8 CSV with `name,team,jersey`, up to 100 rows and 48,000 bytes per file. Jersey is optional. Use exact official team names. Roster entries never establish guardianship. Share links and QR codes require preview sign-in. The participant page, earnings, leaderboard and earnings export read the same sale rows. A paused or ended campaign stops serving share links. Duplicating creates a paused copy with new links and no financial history.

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
```

Set `BOSS_TEST_PLAYWRIGHT_MODULE` if Playwright Core is outside the module search path. Use the same `PORT` and `PORTAL_KEYS_DIR` as the local server. Screenshots and `checks.json` go to `BOSS_TEST_OUTPUT` or `.next/back-office-walk`.

Only the exact platform deploy-preview context for draft PR 75 can build the review function. The adapter checks site, deployment, host and revision, uses one-way review-code verifiers and saves a disposable per-deploy snapshot with conditional writes. This PR-specific build override belongs only on the review branch. For a hosted walk use the verified review host in `CODEX_PREVIEW_HOST`, the full PR SHA in `EXPECTED_PORTAL_REVISION` and the dedicated private review-code directory in `PORTAL_KEYS_DIR`. Never send local codes to a hosted review. Hosted review and authenticated Supabase TEST acceptance are separate checks. The latter requires the protected staging site's verified deployment and access inputs in the [staging checklist](../../../../docs/staging-parity-checklist.md).
