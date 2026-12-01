# N5-3 Money Board draft hold

BOSS is not live and is not processing funds.

The verification below preserves the pre-merge record. David's November 30, 2026
Engage item 12 approval supersedes its dated mechanics disposition. PR #8's
merge and the current mechanics correction are recorded in the
[N6-3 landed verification](NEXT6_3_LANDED_VERIFICATION.md).

## V21 / U21 / T21 / M21 and the established draft

At intake GitHub reported [PR #8][pr8] open, draft, unmerged and mergeable. Its head was `build/next-3` at `0b6d6eee6be110a9d5bf4fcbeed4e34f8f56c406`, into `build/next-1` at `e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a`. `git ls-remote` returned matching branch, base and `refs/pull/8/head` values. The 15 filenames reported by the GitHub changed-files endpoint matched the local three-dot diff below. These facts agree with N5-1's establishment and the N4-3 record. [N5-1][n51] · [N4-3][n43]

```text
README.md
apps/platform/src/app/app/families/page.tsx
apps/platform/src/components/fundraising/console.tsx
apps/platform/tests/family-hub.test.ts
docs/BOSS_BUCKS_MEMBERSHIP_ARCHITECTURE.md
docs/BOSS_BUCKS_WALLET_ARCHITECTURE.md
docs/CURRENT_BUILD_STATE.md
docs/DIGITAL_MONEY_BOARD_ARCHITECTURE.md
docs/FUNDRAISING_ARCHITECTURE.md
docs/MODULES.md
docs/NEXT2_3_PR8_RECORD.md
docs/NEXT3_3_PR8_RECORD.md
docs/NEXT4_3_PR8_RECORD.md
docs/NEXT_3_DISCOUNTS_NAMING_REVIEW.md
docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md
```

N4-3's closing position:

> **CLOSED. MERGE-READY.** The five ruling items are verified on the GitHub head. The build commands exited 0 on the naming-fix commit, and the cited application and PostgreSQL input comparisons carry the green N2-3 evidence to this head. David's merge word is outstanding. The PR remains on its separate draft branch.

GitHub's intake head was exactly the established N4-3 head. Its move from `9383efc05f6976334be4e98919cb6341775d0af7` consisted of `ae17dc305c4fc5983b6fbcc3bd12bc745290a1c5` (`Flag the discounts membership name in the payments module record [skip ci] [skip netlify]`) and `0b6d6eee6be110a9d5bf4fcbeed4e34f8f56c406` (`Record the fourth processing Money Board draft verification [skip ci] [skip netlify]`). N4-3 ran its build on the first commit and added its evidence on the second. [N4-3 closing evidence][n43]

## Ruling verification

| Item | Evidence and disposition |
| --- | --- |
| (i) Placement and crossover | `apps/platform/src/app/app/fundraising/page.tsx:10` mounts the authorized fundraising console and `apps/platform/src/app/fundraise/[path]/page.tsx:15–18` renders the grouped or legacy board within the share flow. `apps/platform/src/app/app/families/page.tsx:74` renders fundraising context with `showParticipantBoards={false}`. `apps/platform/src/components/fundraising/console.tsx:32–37` gates the display and `apps/platform/tests/family-hub.test.ts:56–74` verifies that boundary. `apps/platform/src/app/app/teams/[teamId]/engage/page.tsx:37` mounts `TeamWorkspace` without a board. `git ls-tree -r --name-only HEAD -- previews/digital-money-board` returned no paths. The discounts navigation, frame and discovery map in `apps/platform/src/{components/discounts,lib/discounts}` contain Home, Deals, Near Me, Favorites and Account with no board renderer or destination. The focused diff against `e2419b4` for discounts routes, components and library, shared navigation and the grouped portal exited 0 with empty output. The fundraising console at line 32 and the public options in `apps/platform/src/components/discounts/public-options.tsx:33` carry the separate discounts crossover. The portal's Deals link preserves the same destination. |
| (ii) Proceeds path | `docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md:68–91` records eligible proceeds into the Family Hub digital Boss Bucks account using separate linked campaign proceeds, family allocations and posted credits. Pending proceeds and pending allocations add zero to available value. A posted credit alone counts as family compensation in the internal noncash monetary system for families, teams and organizations. `docs/BOSS_BUCKS_WALLET_ARCHITECTURE.md:3–11` records the boundary alongside organization settlement. Source evidence includes a separate pending amount in `supabase/migrations/20261009230004_money_board_projections.sql:15`, checkout/source lineage in `supabase/migrations/20261010141408_global_fundraising_source_allocation.sql:51,139–142`, spendable posted-value logic in `supabase/migrations/20261007035450_phase7b_wallet_projections.sql:9–13`, and authorized account scoping in `apps/platform/src/lib/family-hub/data.ts:28–34`. |
| (iii) Funds disabled | `apps/platform/src/lib/payments/configured.ts:4,7` returns `null` for provider and private runtime. `apps/platform/src/app/api/payments/webhooks/[accountId]/route.ts` passes this runtime to `apps/platform/src/lib/payments/webhook-ingress.ts`, where missing runtime yields `503`. Money Board contracts and the cart/projection SQL (`apps/platform/src/lib/money-board/contracts.ts:4,6`, `supabase/migrations/20261009230002_money_board_cart_commands.sql:50` and `supabase/migrations/20261009230004_money_board_projections.sql:31`) hold `payment_available: false`. Payment, SQL, workflow and hosting config diffs against the PR base were empty. The frozen rates and campaign-specific tier method stand in `docs/ROUND_2_INTEGRATED_PREVIEW.md:22` and `supabase/tests/global_fundraising_card_economics.sql`. The proceeds contract retains the requirement for verified settlement, reconciliation, contract and approval before any organization payout. |
| (iv) Naming review | The working discounts app name remains subject to David's pre-launch naming review. Inline flags appear in `README.md:8–9`, `apps/platform/src/app/app/families/page.tsx:73–74`, `docs/BOSS_BUCKS_MEMBERSHIP_ARCHITECTURE.md:1–11`, `docs/CURRENT_BUILD_STATE.md:14–15`, `docs/FUNDRAISING_ARCHITECTURE.md:242–243` and `docs/MODULES.md:284–286,344,359`. The location inventory in `docs/NEXT_3_DISCOUNTS_NAMING_REVIEW.md:23–72` and N2-3 at `docs/NEXT2_3_PR8_RECORD.md:51` cover historical variants, literals and routes, including the preserved fundraising crossover. The occurrences in this PR that name the internal account are ledger references. |
| (v) Discounts app rulings | D01 follows signed platform entry and product coverage in `apps/platform/src/app/app/boss-bucks/discounts/page.tsx:22–76` and `docs/BOSS_BUCKS_MEMBERSHIP_ARCHITECTURE.md:26–38,59–67`. Team tags and toggling are outside the PR change. The prior content omitted the current D02 screen review, D03 redemption and D04 inactive-holder decision records. The correction records individual screen review, per-merchant code or honor configuration, and the grayed renewal or reactivation path, retained selling-organization credit and reminder schedule, in `docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md:122–138`. The older bound Phase 8A eligibility proof is a separate step at `docs/MERCHANT_OFFERS_REDEMPTION_ARCHITECTURE.md:22–32`. Existing inactive card styling is at `apps/platform/src/components/discounts/console.tsx:50` and `apps/platform/src/app/globals.css:1020`. D05's physical-card tie-in remainder, D06 web workspaces, D07 shared deletion, D08 list-first nearby discovery and D10 launch catalog received no changed implementation. D09 is verified in (i). [Standing record][n54] |
| (vi) Mechanics | `docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md:84–91` formerly routed three policies to N-4 and lacked the fan visibility entry. Allocation basis, posting trigger, reversal authority and Phase 2 fan visibility for campaign proceeds and family allocations now each stand as **awaiting David's ruling in the app decision walk**. Existing public fundraising aggregate and supporter recognition evidence in `docs/DIGITAL_MONEY_BOARD_ARCHITECTURE.md:35–36,51–55` and `apps/platform/src/components/money-board/portal.tsx:38,43,47–48` belongs to the earlier board. The account path introduces zero executable mechanics defaults. [Standing record][n54] |

The correction is `e50c19232ead5d3ac0214d4b735643ef442fa377`, `Clarify Money Board and discounts decision records [skip ci] [skip netlify]`. Its sole changed path is `docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md`. This evidence adds one more changed path to the original 15. The PR base is an ancestor of the corrected source. No unresolved behavior conflict was found. [Source correction][correction]

## Fresh ordered build on the corrected source

Node `v24.22.3` and npm `11.19.1` ran from `apps/platform` on `e50c19232ead5d3ac0214d4b735643ef442fa377`. `npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund` exited 0 with `added 201 packages in 5s`. Telemetry was disabled. The build used the platform workflow's format-only fixture. [Workflow](../.github/workflows/platform-validation.yml)

`npm run typecheck` exited 0.

```text
> next typegen && tsc --noEmit
Generating route types...
✓ Types generated successfully
```

`npm run lint` exited 0.

```text
> eslint . --max-warnings=0
```

The initial build invocation stopped at environment validation with exit 1, before compilation.

```text
Platform configuration is invalid: NEXT_PUBLIC_SUPABASE_URL must identify the canonical Boss project.
```

The local harness had supplied a generic synthetic URL, which the checked-in validator does not accept in the standard build mode. Using the workflow's exact URL shape and nonfunctional key allowed the one compilation. `npm run build` then exited 0.

```text
Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Compiled successfully in 5.4s
  Finished TypeScript in 8.2s ...
✓ Generating static pages using 4 workers (17/17) in 205ms
  Finalizing page optimization ...
```

This is the branch build record. The evidence follow-up is Markdown only. `git diff --exit-code bdf9fcffa6a32671be6fe57a250b21aa70b58565 HEAD -- apps/platform supabase .github netlify.toml netlify` returns exit 0 and empty output for the executable, check and deployment paths. Application and PostgreSQL suites were **NOT RUN** in N5-3 because their inputs are identical to the N2-3 tested source. The cited N4-3 and N2-3 records carry these exact outputs. [N4-3 input evidence][n43] · [N2-3 runs][n23]

| Scope | Recorded output |
| --- | --- |
| Configured application tests | `tests 754`, `pass 754`, `fail 0`, `skipped 0`. The separate historical baseline was 756. |
| Grouped Money Board `--testgrouped` | `157 assertions`, `14 observed races`, exit 0. |
| Global fundraising `--testglobal` | `180 assertions`, `10 observed races`, exit 0. |
| Wallet `--test7b` | `324 assertions`, `11 observed races`, exit 0. |
| Family Hub `--test phase3a_family_hub.sql` | `12 assertions`, exit 0. |

The PostgreSQL runner reports no skipped count. The four selected PostgreSQL checks reported 673 passing assertions, zero failures and 35 observed races. This selection overlaps 70 assertions from the separate 143-assertion historical PostgreSQL baseline. Five files and 73 baseline assertions lay outside this selection. [N4-3 scope and counts][n43]

## V21 closing position

**CLOSED. MERGE-READY.** The six ruling items are verified. The corrected source passed local typecheck, lint and build, and the record comparison carries N2-3's app and PostgreSQL evidence. The PR description records the current head, the docs correction, the four mechanics, the ordered build and the two suite records. The merge word remains David's and is outstanding. [PR #8][pr8] · [N5-4 standing record][n54]

BOSS is not live and is not processing funds.

[pr8]: https://github.com/eaglevisiondigital/theboss/pull/8
[n51]: https://github.com/eaglevisiondigital/theboss/blob/1ebd4f1da9c3309b2ac3304479240a92c4e54d77/docs/NEXT5_1_ESTABLISHMENT.md#pr-8-and-n4-3-verification
[n43]: https://github.com/eaglevisiondigital/theboss/blob/0b6d6eee6be110a9d5bf4fcbeed4e34f8f56c406/docs/NEXT4_3_PR8_RECORD.md
[correction]: https://github.com/eaglevisiondigital/theboss/commit/e50c19232ead5d3ac0214d4b735643ef442fa377
[n54]: https://github.com/eaglevisiondigital/theboss/blob/build/next5-4/docs/NEXT5_4_DAVID_PACKAGE.md
[n23]: https://github.com/eaglevisiondigital/theboss/blob/b03650a1f1bbd8a0d0a5e640790e4015be46a010/docs/NEXT2_3_PR8_RECORD.md
