# N4-3 Money Board draft verification

BOSS is not live and is not processing funds.

The verification below preserves the pre-merge record. David's November 30, 2026
Engage item 12 approval supersedes its dated mechanics disposition. PR #8's
merge and the current mechanics correction are recorded in the
[N6-3 landed verification](NEXT6_3_LANDED_VERIFICATION.md).

## U21 / T21 / M21 and the established draft

GitHub showed [PR #8][pr8] open, draft, unmerged and mergeable. Its base was `build/next-1` at `e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a`, and its head was `build/next-3` at `9383efc05f6976334be4e98919cb6341775d0af7`. Both matched the [N4-1 establishment][n41] at `build/next4-1` `3b37424d3037273f70cc1edd3d339f8d3691e358`. The branch and PR head refs agreed. The earlier head move consisted of one commit, `9383efc05f6976334be4e98919cb6341775d0af7`, `Record Money Board draft re-verification [skip ci] [skip netlify]`, adding the N3-3 record to `b03650a1f1bbd8a0d0a5e640790e4015be46a010`.

Both the GitHub changed-files response and `git diff --name-only origin/build/next-1...9383efc` listed these 14 paths.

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
docs/NEXT_3_DISCOUNTS_NAMING_REVIEW.md
docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md
```

The [N3-3 closing record][n33] on `build/next-3` states:

> **CLOSED. MERGE-READY.** All five ruling items are verified on the GitHub
> source head. It has identical check inputs to the cited green N2-3 source.
> The PR remains an open, mergeable draft. Its merge awaits David's word,
> which is outstanding.

At intake, the live base, head, draft state and file list matched the established record. N4-3 found one discounts working-name reference in the PR's full module record that N3-3's review had missed. The ruling verification below records the finding and fix.

## Ruling verification

| Ruling item | Evidence and disposition |
| --- | --- |
| (i) Placement | `apps/platform/src/app/app/fundraising/page.tsx:10` mounts `FundraisingConsole`. The canonical supporter share route, `apps/platform/src/app/fundraise/[path]/page.tsx:17–18`, renders the grouped or legacy board in its fundraising campaign context. `apps/platform/src/app/app/families/page.tsx:74` sets `showParticipantBoards={false}` at the Family Hub mount. `apps/platform/src/components/fundraising/console.tsx:33` gates its board cards and `apps/platform/tests/family-hub.test.ts:69–74` verifies the Family Hub’s progress and QR controls and the board on the fundraising route. `apps/platform/src/app/app/teams/[teamId]/engage/page.tsx:37` mounts `TeamWorkspace` without a Money Board renderer. `git ls-tree -r --name-only HEAD -- previews/digital-money-board` returned no paths. |
| (i) Discounts surfaces and Engage crossover | `apps/platform/src/components/discounts/navigation.tsx:4–10`, `apps/platform/src/components/discounts/frame.tsx` and `apps/platform/src/lib/discounts/discovery.ts:3–17` define Home, Deals, Near Me, Favorites and Account. Their route sources are `apps/platform/src/app/app/boss-bucks/discounts/page.tsx`, `apps/platform/src/app/app/boss-bucks/deals/page.tsx`, `apps/platform/src/app/app/boss-bucks/discounts/near-me/page.tsx` and the public Account entry `apps/platform/src/app/boss-bucks-account/page.tsx`. None renders or links a Money Board surface. The product descriptions in `apps/platform/src/components/discounts/{console,public-options}.tsx` explain the separated products. The participant product link in `apps/platform/src/components/fundraising/console.tsx`, the public campaign product panel in `apps/platform/src/components/discounts/public-options.tsx:33`, the Deals footer in `apps/platform/src/components/money-board/portal.tsx:50` and the workspace links in `apps/platform/src/components/app-navigation.tsx` preserve the crossover. The focused base-to-head comparison of the discounts routes, components and library, workspace navigation and board portal exited 0 with no diff. |
| (ii) Proceeds path | `docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md:68–87`, `docs/DIGITAL_MONEY_BOARD_ARCHITECTURE.md` and `docs/BOSS_BUCKS_WALLET_ARCHITECTURE.md` establish the Phase 2 path for eligible proceeds into the family's digital Boss Bucks account. Campaign proceeds, family allocations and posted family credits have separate records, statuses and provenance. Pending proceeds and allocations add zero available value. Posted credits alone count as family compensation. The family account records internal noncash value for approved, organization-restricted expenses. The record identifies Boss Bucks here as the ecosystem's internal monetary system for families, teams and organizations and separates it from organization settlement. Existing support includes distinct pending amounts in `supabase/migrations/20261009230004_money_board_projections.sql:15`, checkout snapshots and provenance in `supabase/migrations/20261010141408_global_fundraising_source_allocation.sql`, eligible posted availability in `supabase/migrations/20261007035450_phase7b_wallet_projections.sql:9–13` and authorized Wallet scoping in `apps/platform/src/lib/family-hub/data.ts`. |
| (iii) Funds disabled and economics preserved | `apps/platform/src/lib/payments/configured.ts:4,7` returns `null` for both configured payment provider and private runtime. `apps/platform/src/app/api/payments/webhooks/[accountId]/route.ts` passes that runtime to `apps/platform/src/lib/payments/webhook-ingress.ts:6`, which returns `503` before provider execution. `apps/platform/src/lib/money-board/contracts.ts`, `supabase/migrations/20261009230004_money_board_projections.sql` and `supabase/migrations/20261009230002_money_board_cart_commands.sql` preserve `payment_available: false`. `apps/platform/src/components/money-board/portal.tsx:35` and `apps/platform/src/components/fundraising/supporter.tsx:22–25` state the pre-launch payment condition. The frozen $25 card price, $10/$12/$14/$16/$18 tier rates, campaign-specific tier method, $1.00 and $0.50 default commissions, separate balances and verified settlement, reconciliation, contract and approval prerequisites are recorded in `docs/ROUND_2_INTEGRATED_PREVIEW.md` and `supabase/tests/global_fundraising_card_economics.sql`. Payment, SQL, workflow and hosting configuration comparisons from the PR base exited 0 with no diff. |
| (iv) Naming review | The review covered the full 14-file contents and the inline or location-based flags in `README.md`, `docs/CURRENT_BUILD_STATE.md`, `apps/platform/src/app/app/families/page.tsx`, the architecture documents, `docs/NEXT_3_DISCOUNTS_NAMING_REVIEW.md` and `docs/NEXT2_3_PR8_RECORD.md`. The Phase 7D paragraph at `docs/MODULES.md:344` lacked a flag for its physical/digital membership working-name variant. [The fix][fix] adds the pre-launch naming review flag at that use. Other uses retain their flags. The paragraph's canonical flows reference describes ledger/payment flows. The discounts working name and routes retain their spelling. |
| (v) Allocation, posting and reversal | `docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md:77–87` records all three policy choices as David's, with no defaults for this Phase 2 path. The U21 references go to N4-4's standing package. Existing contribution attribution, discounts rewards and Wallet issue rules have their separately recorded scope. |

The source correction is [ae17dc305c4fc5983b6fbcc3bd12bc745290a1c5][fix], `Flag the discounts membership name in the payments module record [skip ci] [skip netlify]`. Its sole path is `docs/MODULES.md`. GitHub advertised that exact source on `build/next-3` after a fast-forward. The evidence commit adds this file to the PR's changed-files list.

## Fresh build on the corrected source

The documentation defect changed the branch head. Typecheck, lint and build each ran once, in that order, on `ae17dc305c4fc5983b6fbcc3bd12bc745290a1c5`. The commands used Node `v24.22.3`, npm `11.19.1`, an ignore-scripts dependency install, the workflow's format-only environment fixtures and telemetry disabled. This record supersedes the round-base build record for `build/next-3` only.

`npm run typecheck` exited 0.

```text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
```

`npm run lint` exited 0.

```text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0
```

`npm run build` exited 0.

```text
Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Compiled successfully in 5.1s
  Finished TypeScript in 7.7s ...
✓ Generating static pages using 4 workers (17/17) in 197ms
  Finalizing page optimization ...
```

## Application and PostgreSQL check evidence

No new application or PostgreSQL suite ran. The naming annotation changes documentation only. Application, navigation, ledger, account, workflow and hosting inputs match [N2-3's exact tested source][n23source], `bdf9fcffa6a32671be6fe57a250b21aa70b58565`. `git diff --exit-code` over `apps/platform`, `supabase`, `.github`, `netlify.toml` and `netlify` returned exit 0 with empty output. The final evidence commit retains those inputs and the preceding tested source's code. The PR base passes `git merge-base --is-ancestor`; no unresolved behavior-changing conflict was found.

The [N2-3 committed check output][n23] on `build/next-3` at `b03650a1f1bbd8a0d0a5e640790e4015be46a010` records the previous affected checks on `bdf9fcf`:

| Check | Quoted result retained by record |
| --- | --- |
| Configured application scope | `tests 754`, `pass 754`, `fail 0`, `skipped 0`. The separate historical reference is 756 app tests. The 754 configured scope carries the regression test for placement and the earlier records retain the historical name reconciliation. |
| PostgreSQL grouped Money Board `--testgrouped` | `157 assertions`, `14 observed races`, exit 0. |
| PostgreSQL global fundraising `--testglobal` | `180 assertions`, `10 observed races`, exit 0. |
| PostgreSQL Wallet `--test7b` | `324 assertions`, `11 observed races`, exit 0. |
| PostgreSQL Family Hub `--test phase3a_family_hub.sql` | `12 assertions`, exit 0. |

These four selected PostgreSQL runs recorded 673 passing assertions, zero failures and 35 observed concurrency races. The runner supplies no skipped count. The run scopes cover 70 of the separate 143 historical baseline assertions from `money_board_grouped_core.sql` (31), `global_fundraising_card_economics.sql` (27) and `phase3a_family_hub.sql` (12). The other five historical files and 73 assertions are outside these four runs. [Exact suite output and inventory][n23pg]

## PR description and U21 / T21 / M21 closing position

The draft description is updated for the new head, the naming annotation, the fresh local build evidence and the unchanged by-record application and PostgreSQL evidence. It records all three policy references with N4-4. GitHub continues to show the PR open, draft, unmerged and mergeable.

**CLOSED. MERGE-READY.** The five ruling items are verified on the GitHub head. The build commands exited 0 on the naming-fix commit, and the cited application and PostgreSQL input comparisons carry the green N2-3 evidence to this head. David's merge word is outstanding. The PR remains on its separate draft branch. [Current draft][pr8]

BOSS is not live and is not processing funds.

[pr8]: https://github.com/eaglevisiondigital/theboss/pull/8
[n41]: https://github.com/eaglevisiondigital/theboss/blob/3b37424d3037273f70cc1edd3d339f8d3691e358/docs/NEXT4_1_ESTABLISHMENT.md#pr-8-and-the-n3-3-current-head-record
[n33]: https://github.com/eaglevisiondigital/theboss/blob/9383efc05f6976334be4e98919cb6341775d0af7/docs/NEXT3_3_PR8_RECORD.md#t21--m21-closing-position
[fix]: https://github.com/eaglevisiondigital/theboss/commit/ae17dc305c4fc5983b6fbcc3bd12bc745290a1c5
[n23source]: https://github.com/eaglevisiondigital/theboss/commit/bdf9fcffa6a32671be6fe57a250b21aa70b58565
[n23]: https://github.com/eaglevisiondigital/theboss/blob/b03650a1f1bbd8a0d0a5e640790e4015be46a010/docs/NEXT2_3_PR8_RECORD.md#fresh-local-checks
[n23pg]: https://github.com/eaglevisiondigital/theboss/blob/b03650a1f1bbd8a0d0a5e640790e4015be46a010/docs/NEXT2_3_PR8_RECORD.md#targeted-postgresql
