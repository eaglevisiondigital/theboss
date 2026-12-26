# Fundraising pages from one intake

**Hosted browser acceptance remains open.** On December 26, 2026 UTC, the protected Platform preview project listed no deploys. Its `/preview-build`, `/login` and `/app/fundraising/intake` returned site-level HTTP 404. The automatic Bossplus website PR preview does not serve the Platform app. No production release, merge or funds processing occurred.

## Using the pages

In Fundraising, open **Create and manage pages**. Choose an approved organization. Select school team, church, nonprofit or individual fundraiser. Enter the goal, why, purpose, end date and optional photo and YouTube videos. Enter one public display name per line or import a UTF-8 CSV with a single `name` or `display_name` header. Review the names before creating pages. Only use synthetic or cleared public names and artwork. This form does not verify guardian consent, enroll people or look up private roster records.

The form accepts 1 to 200 entries, including duplicate display names. Each entry gets a separate page ID. The board starts at $10. The coordinator can set the number of tiles and increase per tile, or hide the board. Direct support amounts are whole dollars. The four sponsor prices and thank-you line are shared constants. Amounts can be selected for preview only. Selections create no reservations, payment intents or wallet credits.

One transaction creates the intake, participant rows, a request receipt and a short audit entry. A repeated request with the same ID and contents returns the original result. A changed retry or stale version is rejected. Each set appears in the coordinator's organization list. Its first eight ID characters distinguish copies.

| View | Route |
| --- | --- |
| Coordinator list and intake | `/app/fundraising/intake` |
| Coordinator detail | `/app/fundraising/intake?set=<set-id>` |
| Organization or team | `/give/<set-id>` |
| Participant | `/give/<set-id>/<participant-page-id>` |

Creation makes all links available inside the preview. Pause hides the set until resumed. Extend changes the closing date for every page. Dates are inclusive through the end of the UTC day, at most 365 days ahead. End closes the set permanently. Duplicate starts an independent, active copy with new links, ending on the later of the original end date or 30 days from today. The payout route is stored as designated purpose or parent Boss Bucks followed by payment to the organization. The model forbids personal cash. It does not implement transfers.

## Access and verification

The [migration](../supabase/migrations/20261225190000_fundraiser_intake.sql) opts in no organizations. It requires an active organization with active fundraising and Money Board modules and an operator-set `intake_approved` boolean of true on the fundraising configuration. The coordinator needs a live session plus organization-level fundraising create, publish and manage permissions and Money Board management. Removing approval takes down public reads and prevents coordinator writes. All three tables stay private. The new RPCs provide a separate preview of generated pages. They do not write to payment or existing fundraising checkout tables.

- The full disposable PostgreSQL suite passed. The [41 intake checks](../supabase/tests/phase7a_intake.sql) also passed in one transaction on Platform Synthetic with transaction-local synthetic identities. The migration and fixtures rolled back. User, session, organization, person and migration counts matched afterward. No intake schema, records, test users or payment intents remained from the run.
- The protected local build at `c57245f` passed a Chromium walkthrough of Cedar Ridge Track. Two CSV rows and one manual entry produced three distinct links. A separate supporter context received HTTP 200 for all four pages and a login redirect for the office. All four pages returned 404 while paused. Resume and extension restored all four with the new date. Ending the copy hid all four copied URLs and kept the original available. The local test used simulated Auth and PostgREST transports with real PostgreSQL. The test checked all three amount groups, the benefit sentence and three mobile columns. The approved logo and Money Board artwork informed the design. A separate YWAM reference was unavailable for comparison.
- [1,000-team results and limits](INTAKE_LOAD.md) cover local HTTP and disposable database tests.

## Run the browser check

The [browser script](../apps/platform/scripts/verify-intake.mjs) needs a protected build and signed Org A test access. The [fixture](../supabase/tests/preview/intake-coordinator.sql) is for a fresh disposable Round 10 fixture only. The current shared staging database contains other data. Do not reseed it or run the disposable fixture there. Use a separately approved test organization and coordinator for any shared staging run.

From `apps/platform`, use the existing [staging checks](staging-parity-checklist.md) to confirm the hosting perimeter, exact source commit, site and backend. Supply the matching private runner inputs through the environment.

| Input | Purpose |
| --- | --- |
| `BOSS_PREVIEW_CHECK_ORIGIN`, `BOSS_PREVIEW_EXPECTED_COMMIT` | Exact Platform preview origin or loopback, plus the served Git SHA |
| `BOSS_PREVIEW_EXPECTED_DEPLOY`, `BOSS_PREVIEW_VISITOR_COOKIE` | Hosted deploy ID and Netlify visitor session only |
| `BOSS_PREVIEW_OWNER_TOKEN`, `BOSS_PREVIEW_ORG_A_PASSWORD` | Separate preview gate and synthetic coordinator sign-in |
| `BOSS_TEST_OUTPUT` | Private directory for screenshots outside Git |
| `BOSS_TEST_PLAYWRIGHT_MODULE`, `BOSS_TEST_BROWSER_EXECUTABLE` | Installed Playwright module and Chromium executable if outside default locations |
| `BOSS_TEST_TEAM_PHOTO` | Optional cleared test artwork. The default is the checked-in Boss Plus mark. |

Run `node --import tsx scripts/verify-intake.mjs`. The script checks the protected build before sign-in. It creates an active original and an ended copy, records the observed URLs and saves screenshots. Keep the output private.
