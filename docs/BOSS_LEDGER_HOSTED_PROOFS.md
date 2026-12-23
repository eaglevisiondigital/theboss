# BOSS fundraising and Wallet staging proof

December 23, 2026 · Platform Synthetic · Base `codex/boss-ledger-local` at `cf4626b`

**Hosted acceptance is incomplete.** BOSS is not live and is not processing funds. The synthetic database ran the checks below. The staging website returned a site-level 404 before it served the application. The changes in this draft have only been verified locally against synthetic responses.

| Area | PASS | FAIL | Open evidence |
| --- | --- | --- | --- |
| Fundraising, provisional criteria | 16 | 6 | One permission assertion failed. Five application and design checks lack hosted evidence. |
| Wallet, noncash expense criteria | 10 | 1 | The signed Wallet and Family Hub screens remain unverified. |

PASS means the named behavior was observed on the hosted synthetic database. FAIL means an assertion failed or the required evidence was unavailable. The evidence column distinguishes the two. The number of SQL assertions differs from the number of acceptance criteria.

## Scope and references

The [Wave 1 inventory](BOSS_ECOSYSTEM_COMPLETION_WAVE_1.md#L194-L216) lists 16 broad fundraising rows and separate Wallet rows. The 22 platform walkthroughs cover several products. Only S16 and S17 concern fundraising. I could not verify a separate list of 22 fundraising items. A01 to A22 are provisional checks drawn from that inventory and the [Phase 7A scenarios](PHASE_7A_ACCEPTANCE_ADDENDUM.md#L61-L78). They cannot establish completion of the original 22 items. The Wallet criteria cover noncash records and approved expense previews. No spending or split payment was attempted.

The three Money Board images approved on November 30, 2026 apply to every fundraiser screen. The [source inventory](NEXT_3_MONEY_BOARD_BUILD_RECORD.md#L120-L132) names `boss-money-board-mockup-1.jpg`, `boss-money-board-mockup-2.jpg` and `boss-money-board-mockup-3.jpg`. None was available for this comparison. A desktop image and [earlier observations](ROUND_5_VISUAL_FIDELITY.md) cannot establish an exact match. No screen has visual approval from this run.

## A. Fundraising

The evidence names correspond to SQL files under [supabase/tests](../supabase/tests). The separate staging role check is described below.

| ID | Acceptance criterion | Result | Evidence |
| --- | --- | --- | --- |
| A01 | Publish a campaign for the right organization and goal | PASS | `phase7a_fundraising` returned an active campaign owned by the selected organization with a $100 goal. |
| A02 | Enforce team, program and organization boundaries | PASS | `phase7a_fundraising` and `phase7a_projections` limited the coach to the Falcons and denied unrelated team, program and organization reads. |
| A03 | Keep one fundraiser per enrolled participant | PASS | `phase7a_fundraising` found one fundraiser for the original participant and person. It rejected a substituted participant. |
| A04 | Limit family access to the authorized child | PASS | `phase7a_fundraising` returned Child1 for the guardian. An unrelated child request failed. Household membership alone returned no campaigns. |
| A05 | Protect the participant’s public details | PASS | `phase7a_fundraising` excluded internal IDs, birth date, household and contact fields. The minor’s page was marked non-indexable. |
| A06 | Invalidate old links after reset or loss of guardian access | PASS | `phase7a_fundraising` rejected guessed, replaced and revoked links and kept earlier contributions tied to their original share. |
| A07 | Preserve QR attribution and the server’s amount | PASS | `phase7a_fundraising` recorded the original participant and QR source for tile 25. The server stored $25 despite a one-cent input. The monthly plan had six unpaid installments and fee cover enabled. |
| A08 | Require consent before listing a participant | PASS | `phase7a_projections` returned an empty leaderboard by default. Enabling it alone exposed no participant. Guardian approval added the chosen name and revocation removed it. |
| A09 | Count only confirmed support toward progress | PASS | `phase7a_fundraising` counted $0 from reservations and unpaid intents. Two synthetic confirmations of $25 and $25.01 yielded $50.01 on the organization dashboard. |
| A10 | Separate board access from campaign and finance access | PASS | `phase7a_money_board_permissions` passed 12 checks. Finance retained campaign access without boards. The team viewer could not open sibling or organization boards. |
| A11 | Generate the configured amounts and board total | PASS | `phase7a_fundraising` verified 50 unique tiles from $1 to $50 and a public preview totaling $1,275. |
| A12 | Keep grouped selections on the right campaign and team | PASS | `money_board_grouped_attribution` kept the Falcons team on its own cart, left the organization cart without a team and rejected another board’s tile. |
| A13 | Preserve selected amounts without collecting funds | PASS | `money_board_grouped_core` kept $5, $10 and $15 at $30 after reload. Spin placed no hold. Preparing checkout made no provider call and claimed no tiles. |
| A14 | Release expired or canceled holds | PASS | `phase7a_fundraising` made expired tiles available and rejected a stale intent. `money_board_grouped_security` released every canceled line and kept the selection. |
| A15 | Restrict reports and participant removal to authorized staff | PASS | `phase7a_wave_two_report` passed 18 checks. Reports excluded private contact details and other teams. Ending one fundraiser revoked only its share and removed its name from the report. |
| A16 | Stop public access when a campaign closes | PASS | `phase7a_fundraising` denied paused and disabled campaigns. Archiving ended participation, revoked shares, released holds and retained the $50.01 synthetic history. |
| A17 | Pass the original management permission test | FAIL | `phase7a_security` stopped at the administrator-only rule. All 17 supplemental `staging_roles` checks passed. Two staging manager roles also had read and management rights. Neither had publishing or finance rights. |
| A18 | Use the hosted campaign console and download the scoped CSV | FAIL | The console and family workspace returned site-level 404s. Signed creation, board management, participant removal and CSV download remain unverified. A10 and A15 cover database permissions and report rows. |
| A19 | Open the hosted participant page as guardian and supporter | FAIL | The guardian view, supporter page and sibling denial lack hosted browser evidence. Offline Chromium showed the corrected names in 18 of 18 cases across six widths. |
| A20 | Scan campaign and participant QR codes on staging | FAIL | No hosted scan confirmed either destination or source after paging. Local `fundraising-public.test.ts` covered distinct downloads and preserved QR attribution. Both codes decoded at 180 and 240 pixels in a local test. |
| A21 | Display the approved rankings on the hosted board | FAIL | The live layout, ordering and updated $30 board total could not be inspected on staging. Local `fundraising-public.test.ts` checked the grouped view. A08 verifies database consent. |
| A22 | Compare every fundraiser screen with all three November 30 mockups | FAIL | The three approved JPEGs and current hosted captures were unavailable for comparison. `ROUND_5_VISUAL_FIDELITY.md` records earlier layout differences and unverified open panels. |

## B. Boss Wallet

| ID | Acceptance criterion | Result | Evidence |
| --- | --- | --- | --- |
| B01 | Keep one Wallet per household and currency | PASS | `phase7b_wallet.sql` lines 38 to 41 returned the same USD Wallet on repeat setup. The CAD Wallet stayed separate at CAD 0. |
| B02 | Require current guardian and Wallet access | PASS | `phase7b_wallet.sql` lines 18 to 26 and 42 to 47 denied household membership alone, administrator access alone and a repeat request after revocation. |
| B03 | Credit a verified source once | PASS | `phase7b_wallet.sql` lines 5 to 17 showed $0 from an unpaid intent. A $25.01 synthetic source earned $12.50. Repeating it left $12.50, with child attribution and no donor details. |
| B04 | Preserve balanced, immutable entries | PASS | `phase7b_integrity.sql` lines 19 to 25 rejected six invalid writes, including unmatched, unbalanced and cross-currency entries. `phase7b_wallet.sql` lines 34 to 37 blocked edits to postings and source records. |
| B05 | Restrict credit to its original organization | PASS | `phase7b_scopes.sql` lines 25 to 48 kept two children's $40 with the first organization after a transfer. The household total reached $90. Finance reports showed only the respective $40 and $50. |
| B06 | Reverse or expire credit once and preserve history | PASS | `phase7b_wallet.sql` lines 28 to 33 recorded one reversal after two requests and left $0. `phase7b_policy_preview.sql` lines 9 to 15 recorded one expiration and rebuilt the remaining $10. |
| B07 | Require separate authority for expense previews | PASS | `phase7b_policy_preview.sql` lines 37 to 40 denied the charge after payment authority ended. A fabricated charge reference also failed. |
| B08 | Preview a camp fee without posting a payment | PASS | `positiveCredit` returned $50 due, $10 eligible and $40 projected. Payment was disabled. `phase7b_policy_preview.sql` lines 32 to 36 confirmed $50 still due, $10 still available and zero allocations. |
| B09 | Keep credit available when the fee is waived | PASS | `zeroDue` returned $0 due, $10 available, $0 eligible and $0 remaining. Payment was disabled. |
| B10 | Limit the preview to the credit available and the amount due | PASS | `phase7b_preview_limits.sql` returned $500 due with $0 available and $0 eligible. With $10 available on a $5 fee, only $5 was eligible. The fee still showed $5 due, and the Wallet retained $10. |
| B11 | Verify fee previews in the hosted Wallet and Family Hub | FAIL | The staging site was inaccessible. Local rendering showed the $50 fee and the waived fee. The signed Wallet and Family Hub still need a browser check. |

## What changed and how it was checked

| Defect | Before | After local verification |
| --- | --- | --- |
| Campaign and participant sharing | The campaign lacked a QR download. Some expired campaigns still offered unusable links. | Live campaign and participant links have distinct named QR downloads. The app hides expired, paused and future links. It also hides private board links and links under an organization campaign without a public path. An authorized parent can still reset a paused or upcoming share. |
| QR attribution | Page two lost the QR source when a supporter opened more than 100 tiles. | The next link preserves `source=qr` only for a QR visit. A malformed or unavailable QR request returns 404 with no shared caching. |
| Board identity and public rankings | The phone view hid the organization and campaign. Grouped boards omitted the approved participant name and public leaderboard. | The header identifies the organization, campaign and approved participant. The ranked list follows the server response and stays hidden when empty. Checks covered 320, 390, 600, 601, 768 and 1280 pixels, including a 100-character display name. |
| Board totals | Two summaries reported $0 after a confirmed $30 grouped claim. | Both use the confirmed net amount. A correction to $0 takes precedence over the previous gross amount. Older responses retain the original fallback. |
| Wallet fee preview | A $40 projected balance could look like the amount still due. A waived fee implied that no credit was available. | The preview labels the $40 projection, states that $50 is still due and shows $10 available. A waived fee shows nothing due. Neither preview has a payment control. |

The 39 checks using the same synthetic responses improved from 16 passes on the base commit to 39 passes on this branch. They used local component rendering, offline Chromium and QR decoding. They did not exercise a hosted login, live cart or device camera. The [identity test](../apps/platform/scripts/fundraising-identity.mjs) passed 18 of 18 layout cases. In `apps/platform`, type checking, lint, all 998 tests and the optimized build passed.

## Hosted evidence and limits

- The designated Platform Synthetic preview returned Netlify's site-not-found page on six GETs at 20:01:24 to 20:01:26 UTC. The paths were `/preview-build`, `/app/fundraising`, the family Money Board view, `/app/boss-bucks`, a synthetic fundraiser path and its QR route. Those responses cannot establish application behavior. The earlier candidate preview was blocked by the network proxy and serves a different revision.
- Direct anonymous requests to the staging data API at 20:02:50 to 20:02:52 UTC returned 401 for both family fundraising and Wallet reads. A missing path and the expired campaign and participant paths each returned 404. No private content was returned. A local build pointed at the synthetic backend redirected unsigned users to login and returned 404 with private, no-store caching for both expired pages and their QR downloads.
- Hosted SQL used disposable fixture identities and transaction-local database roles. Every successful test ended with rollback. The failing permission test aborted. These fixtures simulated settlement evidence without collecting money, enabling payment processing or sending messages. No database migration, deployment or permission change was applied.
- Fundraising passed 366 assertions across `phase7a_fundraising` (226), `phase7a_projections` (9), `phase7a_wave_two_report` (18), `phase7a_money_board_permissions` (12), `money_board_grouped_core` (31), `money_board_grouped_attribution` (5) and `money_board_grouped_security` (65). The guardian default check was limited to the fixture parent to avoid existing staging records. The projection run stopped after the monthly release check, before the 100,001-tile scale exercise.
- A17 failed with SQLSTATE `P0001` at “all management potential maps only approved administrators.” Staging also grants two fixture roles limited management access. A separate 17-assertion check verified the expected administrators and those two specific roles, including their exact permissions. The board manager has view and manage rights. The campaign manager has create, manage and view rights. Neither role has publish or finance access. The original test and staging permissions remain unchanged.
- Wallet passed 306 assertions across `phase7b_wallet` (268), `phase7b_policy_preview` (18), `phase7b_integrity` (7), `phase7b_scopes` (8) and [phase7b_preview_limits](../supabase/tests/phase7b_preview_limits.sql) (5). Supplementary response captures and repeated checks are excluded from both totals.
- The selected counts matched before and after the run at 19:52:03 and 20:05:02 UTC. Three campaigns, three fundraisers, one share, four boards and 36 tiles remained. Intents, success records, reservations, Wallets, postings, grants and payment allocations all remained at zero. The migration version was unchanged.
- The partial-funding branch at `bfa85bc` changed 21 paths. This draft touches none of them.

## What would close the remaining checks

Match A01 to A22 to the original ledger IDs. Load this branch on the protected staging site, verify its served commit and use the assigned synthetic staff and guardian sign-ins. Recheck A18 to A21 and B11 with dated captures. Compare the campaign console, participant pages, QR views, leaderboards and every board state against all three original JPEGs at the supplied sizes. Record any differences and recheck each fix. Resolve the scope of the administrator-only assertion with the staging role owner before closing A17.
