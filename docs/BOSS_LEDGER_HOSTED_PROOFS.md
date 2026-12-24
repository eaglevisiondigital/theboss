# BOSS fundraising and Wallet staging proof

December 24, 2026 · Draft PR 70 · Platform Synthetic

**Hosted acceptance is incomplete.** The original A17 assertion still fails. A18 to A22 and B11 lack a deployed browser result. Netlify lists zero deploys for the designated Platform preview project. All eight GETs returned its site-not-found page. The protected build passed on loopback against the synthetic backend. No public site, access control or payment setting changed. BOSS is not live and is not processing funds.

| Area | PASS | FAIL | Open evidence |
| --- | --- | --- | --- |
| Fundraising, provisional criteria | 16 | 6 | One permission assertion failed. Five application and design checks lack hosted evidence. |
| Wallet, noncash expense criteria | 10 | 1 | The signed Wallet and Family Hub screens remain unverified. |

PASS means the named behavior was observed on the hosted synthetic database. FAIL means an assertion failed or the required evidence was unavailable. The evidence column distinguishes the two. The number of SQL assertions differs from the number of acceptance criteria.

## Scope and references

The [Wave 1 inventory](BOSS_ECOSYSTEM_COMPLETION_WAVE_1.md#L194-L216) lists 16 broad fundraising rows and separate Wallet rows. The 22 platform walkthroughs cover several products. Only S16 and S17 concern fundraising. I could not verify a separate list of 22 fundraising items. A01 to A22 are provisional checks drawn from that inventory and the [Phase 7A scenarios](PHASE_7A_ACCEPTANCE_ADDENDUM.md#L61-L78). They cannot establish completion of the original 22 items. The Wallet criteria cover noncash records and approved expense previews. No spending or split payment was attempted.

The original source is the December 16 private commitment reconciliation workbook, expected as a task attachment from the owner’s personal Library. It is absent from this checkout. No source establishes a separate 22-row worksheet. The private report identifies the exact filename and custody record.

DT supplied all three November 30, 2026 Money Board references in the follow-up. They govern every fundraiser screen. The [image inventory](NEXT_3_MONEY_BOARD_BUILD_RECORD.md#L120-L132) identifies them in order. No reference image or private handoff was added to this repository.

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
| A17 | Pass the original management permission test | FAIL | The original administrator-only assertion failed with SQLSTATE `P0001`. Three management grants on two Round 4 roles conflict with it. The complete staging inventory matches 42 canonical plus 6 fixture mappings. No grants were changed. |
| A18 | Use the hosted campaign console and download the scoped CSV | FAIL | The synthetic manager generated eight amounts from $2.50 to $11.25. A report reader received one participant and no board access. Staff export was denied. Local CSV output matched the $30 synthetic claim. The staging console and download returned a site-level 404. |
| A19 | Open the hosted participant page as guardian and supporter | FAIL | The hosted guardian read returned one child. Sibling access was denied. Household membership alone returned no campaigns. The supporter link stopped working when participation ended. The signed guardian and supporter screens still need a hosted build. |
| A20 | Scan campaign and participant QR codes on staging | FAIL | Both QR codes decoded locally at 180 and 240 pixels with distinct destinations and the QR source marker. The hosted database rejected the rotated link and accepted its replacement. The site could not serve either QR download for a device scan. |
| A21 | Display the approved rankings on the hosted board | FAIL | The hosted projections ranked the approved participant and team at $30 each after one $30 synthetic claim. Opting out removed the participant and retained the team. The updated ranking list rendered locally. The hosted screen remains unverified. |
| A22 | Compare every fundraiser screen with all three November 30 mockups | FAIL | All three approved images were compared to the local phone render. The design changes and differences are recorded below. No hosted comparison was possible. |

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
| B11 | Verify fee previews in the hosted Wallet and Family Hub | FAIL | The two hosted reads returned the same four expense previews with payments disabled. Local renders of Wallet and Family Hub showed $50 due, $10 available and $40 projected, plus the waived fee. Both hosted pages returned a site-level 404. |

## December 24 recheck

The permission query read the complete fundraising and Money Board permission set. The two fixture managers have five grants in total. The board manager has view and manage. The campaign manager has view, create and manage. The separate report reader has view only. The administrator-only test counts every mapping in the database. Neither the manager roles nor that test were removed or exempted. At 13:35 UTC a second diagnostic recorded the same permission failure and continued through the suite. The 15 other assertions passed, including the anonymous access, self-service and role revocation checks. Approval of the fixture policy remains unresolved.

At 13:23 UTC a rollback-only hosted scenario passed 45 assertions. It exercised the distinct manager, report reader, staff, guardian and anonymous roles with synthetic database fixtures. The manager could manage the board and campaign without publishing the campaign. One grouped $5, $10 and $15 claim produced $30, three claimed tiles, one contribution and two $30 ranking entries for the same support. Reset, opt-out and participant termination were checked in that order. The application CSV formatter produced one summary and one participant row from the hosted response.

The [expense test](../supabase/tests/phase7b_preview_limits.sql) passed six checks at 13:25 UTC. It covered a $500 charge with no credit, $50 and $5 fees with $10 available, and a waived fee. The selected household returned the same previews as the direct Wallet read. A separate paired test checked both reads for the $50 fee and waiver. Payments and allocations stayed at zero. These tests used transaction-local roles. They do not establish a signed web session.

At 13:27 UTC the hosted data API rejected unsigned family, report and Wallet reads with 401. The expired campaign and participant paths returned 404. Before and after counts matched at 13:20 and 13:35 UTC. Three campaigns, three fundraisers, one share, four boards and 36 tiles remained. No campaign was public within its date window. There were zero Wallets, postings, grants, intents, success records, reservations, payments and allocations. Each fixture transaction rolled back.

## Comparison with all three approved images

The three images depict the same phone view. The larger and smaller exports agree on the title, progress strip, action pair, tile order and bottom navigation. Local Chromium checks covered 320, 390, 600, 601, 768 and 1280 pixels.

| Area | Reference and change | Remaining difference |
| --- | --- | --- |
| Header and title | Restored the orange B mark, white and orange wordmark, condensed title, approved tagline and dark angled background. | The app includes the approved participant or campaign name and a disabled payment notice. The phone status bar and hardware frame belong to the device. |
| Progress | The private comparison used $8,425 raised toward $15,000 and showed 56% funded in the compact horizontal strip. | The application reads confirmed net support and configured goals. The synthetic claim showed $30 toward $50 and 60% funded. |
| Donate and Spin | Restored the paired buttons, icons and instructions above the grid. Search and range controls remain available below the grid. | The open Spin panel, cart and hold dialog are absent from the supplied views. |
| Amounts | Three columns, six rows, light available tiles, gray claimed tiles with a check and attribution, then More amounts below. Keyboard activation reaches tile 19. | Only the private layout fixture uses the irregular 18 amounts and three attributions in the references. Real boards retain the configured starting amount and increment. |
| Navigation and other screens | Five navigation items with Money Board highlighted. The public ranking list follows the board. | The manager, report, QR, guardian, board list and standalone supporter views use dark panels, orange accents and condensed headings. The ranking list uses the board colors. No image depicts their complete layouts. Exact fidelity remains open. |

## Local checks and next hosted run

Type checking, lint, all 998 platform tests and the clean protected build passed. The build served its exact application commit and identified its deployment as local. Without the local preview credential it returned 401. Once admitted, the health and login pages returned 200. Five protected routes redirected to login and preserved their paths. Four expired page and QR reads returned private 404s. All 95 local rendering and behavior checks using fresh staging responses passed. They included the report reader, manager, family and standalone supporter views at 320, 390, 768 and 1280 pixels. The [phone layout checks](../apps/platform/scripts/fundraising-identity.mjs) also passed.

The previous run fixed missing campaign QR downloads, expired links, private board links, QR attribution across pages, board totals after corrections and Wallet fee labels. The [December 23 report](https://github.com/eaglevisiondigital/theboss/blob/4aab6b92b78182321fe06641dc95ae538f9ffb4f/docs/BOSS_LEDGER_HOSTED_PROOFS.md) records the original evidence. No path overlaps the partial-funding branch at `bfa85bc`.

A protected staging deploy must serve this branch and identify its commit and deploy ID at `/preview-build`. Use the designated synthetic manager, report reader, guardian, sibling and unrelated controls, a current test campaign and the four noncash fee fixtures. Repeat A18 to A22 and B11 in the signed browser with dated captures, a CSV download and real QR scans. Resolve the test fixture policy behind A17 separately. Keep payment processing disabled.
