# N2-3 Money Board PR verification

BOSS is not live and is not processing funds.

The verification below preserves the pre-merge record. David's November 30, 2026
Engage item 12 approval supersedes its dated mechanics disposition. PR #8's
merge and the current mechanics correction are recorded in the
[N6-3 landed verification](NEXT6_3_LANDED_VERIFICATION.md).

## M21 and the established PR

The [N2-1 work table][table] assigns M21, PR #8 (the Money Board PR), to N2-3. The [GitHub PR][pr] initially showed **open, draft, unmerged, mergeable**, with base `build/next-1` at `e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a` and head `build/next-3` at `2afbe4fc52ce2c8f15074c214bbd6b1df048db8c`. GitHub reported two commits. The initial combined status and pull-request workflow lists were both empty. The base, head, state and file inventory agree with [N2-1's GitHub establishment][established].

GitHub's initial file list and `git diff --name-only e2419b4...2afbe4f` agreed on these 12 paths.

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
docs/NEXT_3_DISCOUNTS_NAMING_REVIEW.md
docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md
```

The owning [N-3 record at the original PR head][prior] states these row names and closing states.

| Row | Work-table item | Closing state |
| --- | --- | --- |
| N23 | Money Board scope and surfaces in the build record | **CLOSED** |
| N24 | Money Board proceeds path to the Family Hub digital Boss Bucks account | **CLOSED** |
| N25 | Discounts app carrying no Money Board surface | **CLOSED** |
| N26 | Discounts app working-name review flag | **CLOSED** |

N-3 described the source state as follows.

> Family Hub explicitly disables participant board cards in the shared console. The generic campaign summary, participant share and QR remain accessible under their existing authority and route. The Family view within `/app/fundraising` continues to show authorized board summaries, including the public board link.

> Keep proceeds, commissions, platform revenue, refunds, recognition and Wallet value in separate balances. Verified settlement, reconciliation, contract and approval are each required for any organization payout.

N-3 ran the application suite on `f28dd17e1dc82638589ddf170e831399a93fcbac` and quoted `pass 754`, `fail 0`, `skipped 0`. Its record stated `PostgreSQL scope **NOT RUN**` for that round's documentation-only proceeds change. The empty initial GitHub check lists describe hosted CI and agree with the local-run evidence. The current PG checks below are N2-3's fresh affected runs.

## Ruling verification

| Ruling | Verified source and disposition |
| --- | --- |
| **(i) Boss Engage Fundraising placement** | `apps/platform/src/app/app/fundraising/page.tsx` mounts the board management and the fundraising family view. `apps/platform/src/app/fundraise/[path]/page.tsx` resolves the canonical campaign/fundraiser and mounts the grouped or legacy supporter board. `apps/platform/src/app/app/families/page.tsx` passes `showParticipantBoards={false}` to `apps/platform/src/components/fundraising/console.tsx`. Family Hub keeps campaign context, participant sharing and QR. `apps/platform/tests/family-hub.test.ts` checks both placements. `apps/platform/src/app/app/teams/[teamId]/engage/page.tsx` has no board renderer. The PR tree has no `previews/digital-money-board` paths. N-3's separately hosted visual design drop is historical evidence outside this PR and has no established deploy-to-Git attestation. |
| **(i) Discounts surfaces and crossover** | `apps/platform/src/app/app/boss-bucks/discounts/page.tsx` owns Home, Favorites and signed Account. `apps/platform/src/app/app/boss-bucks/deals/page.tsx` owns Deals. `apps/platform/src/app/app/boss-bucks/discounts/near-me/page.tsx` owns Near Me. `apps/platform/src/app/boss-bucks-account/page.tsx` owns public Account entry. `apps/platform/src/components/discounts/{frame,navigation}.tsx` and `apps/platform/src/lib/discounts/discovery.ts` define the five routes and shell. They contain no board tab, screen, checkout or navigation entry. `apps/platform/src/components/discounts/console.tsx` and `public-options.tsx` mention Money Board in explanatory copy about separate products. The board's Deals footer in `apps/platform/src/components/money-board/portal.tsx`, the fundraiser product panel in `public-options.tsx`, and the shared workspace link in `apps/platform/src/components/app-navigation.tsx` preserve the discounts crossover. |
| **(ii) Separate proceeds and Family Hub account records** | `docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md#n24-money-board-proceeds-path-to-the-family-hub-digital-boss-bucks-account`, `docs/DIGITAL_MONEY_BOARD_ARCHITECTURE.md` and `docs/BOSS_BUCKS_WALLET_ARCHITECTURE.md` record the Phase 2 eligibility path. Campaign proceeds, family allocations and posted family credits have distinct records, status and provenance. Pending proceeds and pending allocations add zero available family value. Posted family credit is the only compensation state. Boss Bucks here is the ecosystem's internal monetary system for families, teams and organizations, tracked as noncash value for approved expenses with separate organization settlement. Existing source support is in `supabase/migrations/20261009230004_money_board_projections.sql` for campaign totals and separate pending checkout amount, `20261010141408_global_fundraising_source_allocation.sql` for snapshots and separate provenance, `20261007035450_phase7b_wallet_projections.sql` for posted eligible availability, and `apps/platform/src/lib/family-hub/data.ts` for household Wallet scoping. The new Phase 2 allocation and posting contract is recorded, with its implementation and David's policy choices pending. |
| **(iii) Funds processing disabled** | `apps/platform/src/lib/payments/configured.ts` returns `null` for both the provider and private runtime. `apps/platform/src/app/api/payments/webhooks/[accountId]/route.ts` passes that runtime to `apps/platform/src/lib/payments/webhook-ingress.ts`, which returns `503` before provider execution when absent. `apps/platform/src/lib/money-board/contracts.ts` requires `payment_available: false`. Grouped projections and cart responses preserve that flag in `supabase/migrations/20261009230004_money_board_projections.sql` and `20261009230002_money_board_cart_commands.sql`. `apps/platform/src/components/money-board/portal.tsx` states `PAYMENTS DISABLED` and `No money is collected`. `apps/platform/src/components/fundraising/supporter.tsx` states `Payment processing is not available yet`. The tested PR diff adds no payment or settlement configuration. `docs/ROUND_2_INTEGRATED_PREVIEW.md` and `supabase/tests/global_fundraising_card_economics.sql` identify the frozen card price, volume tiers, commission defaults and the verified settlement, reconciliation, contract and approval prerequisites. The synthetic accounting suite exercises those prerequisites. |
| **(iv) Working-name review** | The original inventory and its historical quotations remain at `docs/NEXT_3_DISCOUNTS_NAMING_REVIEW.md`. Its named source positions carry the review flag. `README.md` and the current top section of `docs/CURRENT_BUILD_STATE.md` explicitly flag the working name. The four direct annotation gaps below are corrected. The carried route spellings in the Family Hub and the participant product link in `apps/platform/src/components/fundraising/console.tsx` are subject to David's pre-launch naming review. The `Boss Bucks` internal ledger references retain their financial meaning. |
| **(v) David's three decision items** | The account contract above records Money Board allocation share and campaign terms, the event or verification for posting, and the authorized reversal actor and grounds as David-owned. Those items are routed once through the standing N2-4 David package by the [M21 reference][table]. Existing fundraising source attribution, discounts rewards and Wallet issue rules keep their current behavior. The PR supplies no defaults for the Phase 2 contract. |

### Naming-review fixes and source comparisons

Commit [`bdf9fcffa6a32671be6fe57a250b21aa70b58565`][tested] records the missing direct annotations. Each working-name use listed here is subject to David's pre-launch naming review.

- The Family Hub membership heading gains a JSX source annotation in `apps/platform/src/app/app/families/page.tsx`.
- The membership architecture's consumer product description gains an inline flag in `docs/BOSS_BUCKS_MEMBERSHIP_ARCHITECTURE.md`.
- The campaign membership product reference gains an inline flag in `docs/FUNDRAISING_ARCHITECTURE.md`.
- The historical membership and geographic discounts reference gains an inline flag in `docs/MODULES.md`.

GitHub advertised `bdf9fcffa6a32671be6fe57a250b21aa70b58565` on `build/next-3` after the fast-forward. The original headings, routes, accessible labels and application output retain their existing names. The focused `git diff --exit-code` from the PR base over its signed discounts routes, public Account entry, discounts components/library, shared navigation, supporter route and portal, team Engage route, payment code, Supabase tree, workflow and Netlify config exited 0 with empty output. `git ls-tree -r --name-only HEAD -- previews/digital-money-board` emitted no paths. `git merge-base --is-ancestor e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a HEAD` exited 0. GitHub confirmed the base and the updated source head were mergeable.

## Fresh local checks

The exact tested source is [`bdf9fcffa6a32671be6fe57a250b21aa70b58565`][tested]. The evidence commit that follows it adds this record alone. `git diff --exit-code` from the tested source over `apps/platform`, `supabase` and `.github/workflows` verifies identical check inputs on the evidence commit. These build checks supersede the N2-1 base record for `build/next-3` only. All fixtures were synthetic and no hosted check was run.

The application used Node `v24.22.3`, npm `11.19.1`, `npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund`, and the workflow's nonfunctional format-only environment fixtures with telemetry disabled. The package environment preflight exited 0. Each of typecheck, lint, build, and tests ran once.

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
✓ Compiled successfully in 6.7s
  Finished TypeScript in 8.4s ...
✓ Generating static pages using 4 workers (17/17) in 219ms
  Finalizing page optimization ...
```

`npm run test` exited 0.

```text
✔ Family Hub keeps fundraising progress and sharing while the participant board stays in Fundraising (14.636189ms)
ℹ tests 754
ℹ suites 0
ℹ pass 754
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8387.212658
```

The application runner reported **754 passed, 0 failed and 0 skipped**, matching N-3’s configured 754-pass scope and exceeding the 753-pass closure configuration by its new placement test. The historical reference stays 756. The historical test inventory and dispositions remain with M1 and M18–M20. [Prior configured count and reference][prior]

### Targeted PostgreSQL

Each lane ran once from a `git archive` of the tested source in a read-only, network-disabled PostgreSQL 17.11 container with an unprivileged `postgres` user and a private temporary cluster. The repository image digest was `sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f`. The repository CLI was `bash supabase/tests/run-local.sh` with the selectors below. The four lanes exercise distinct board, allocation/economics, Wallet and family-placement checks.

`--testgrouped` exited 0. Its runner reported **157 passing assertions** in the following named files.

```text
Testing money_board_grouped_attribution.sql
 passed_assertions |                                suite
-------------------+---------------------------------------------------------------------
                 5 | Grouped organization/team attribution and actual wrong-board denial
Testing money_board_grouped_core.sql
 passed_assertions
-------------------
                31
Testing money_board_grouped_financial.sql
 passed_assertions |                          suite
-------------------+----------------------------------------------------------
                28 | Grouped pending, card/ACH success, corrections, benefits
Testing money_board_grouped_rewards.sql
 passed_assertions |               suite
-------------------+-----------------------------------
                 3 | Grouped reward and native prepare
 passed_assertions |               suite
-------------------+-----------------------------------
                 6 | Grouped reward and native prepare
 passed_assertions |               suite
-------------------+-----------------------------------
                 6 | Grouped reward and native prepare
Testing money_board_grouped_rounding.sql
 passed_assertions |                         suite
-------------------+--------------------------------------------------------
                 4 | Grouped exact integer Hamilton near-remainder boundary
Testing money_board_grouped_scale.sql
 passed_assertions |                       suite
-------------------+---------------------------------------------------
                 9 | Grouped large-board pagination, limits and timing
Testing money_board_grouped_security.sql
 passed_assertions |                        suite
-------------------+------------------------------------------------------
                65 | Grouped scope, actor, provenance and closed raw ACLs
PASS grouped core: 14 observed lock/contention races.
Focused grouped SQL/concurrency passed; full historical validation remains required.
Ephemeral PostgreSQL cluster removed.
```

`--testglobal` exited 0. Its runner reported **180 passing assertions** in the following named files.

```text
Testing global_fundraising_allocation.sql
 passed_assertions |                  suite
-------------------+------------------------------------------
                20 | Global source allocation and corrections
Testing global_fundraising_card_economics.sql
 passed_assertions |                suite
-------------------+--------------------------------------
                27 | Synthetic fundraising card economics
Testing global_fundraising_channels.sql
 passed_assertions |            suite
-------------------+------------------------------
                18 | Global Wallet channel matrix
Testing global_fundraising_fees.sql
 passed_assertions |                          suite
-------------------+---------------------------------------------------------
                 8 | Platform fixed fee/native checkout/processor separation
Testing global_fundraising_products.sql
 passed_assertions |                      suite
-------------------+-------------------------------------------------
                 8 | Global digital/physical card channel accounting
Testing global_fundraising_recovery.sql
 passed_assertions |                       suite
-------------------+----------------------------------------------------
                 9 | Independent administrator-first recovery rehearsal
Testing global_fundraising_revenue_regression.sql
 passed_assertions |               suite
-------------------+------------------------------------
                 1 | Platform revenue defect regression
Testing global_fundraising_scale.sql
 passed_assertions |                      suite
-------------------+--------------------------------------------------
                14 | 10000-tenant structural/bounded projection scale
Testing global_fundraising_scope.sql
 passed_assertions |                          suite
-------------------+---------------------------------------------------------
                12 | Global exact-scope delegation and ministry destinations
Testing global_fundraising_security.sql
 passed_assertions |                 suite
-------------------+---------------------------------------
                62 | Global financial ACL/source integrity
Testing global_fundraising_wallet_regression.sql
 passed_assertions |              suite
-------------------+----------------------------------
                 1 | Wallet channel defect regression
PASS Global fundraising concurrency: 10 real two-connection races, exact tenant locks/revision/replay/revocation/source conservation.
Global fundraising focused SQL validation passed; full historical validation remains required.
Ephemeral PostgreSQL cluster removed.
```

`--test7b` exited 0. Its runner reported **324 passing assertions** in the following named files.

```text
Testing phase7b_integrity.sql
 passed_assertions |       suite
-------------------+--------------------
                 7 | Phase 7B integrity
Testing phase7b_operations.sql
 passed_assertions |        suite
-------------------+---------------------
                13 | Phase 7B operations
Testing phase7b_performance.sql
 passed_assertions |        suite
-------------------+----------------------
                10 | Phase 7B long ledger
Testing phase7b_policy_preview.sql
 passed_assertions |          suite
-------------------+-------------------------
                18 | Phase 7B policy/preview
Testing phase7b_scopes.sql
 passed_assertions |      suite
-------------------+-----------------
                 8 | Phase 7B scopes
Testing phase7b_wallet.sql
 passed_assertions |      suite
-------------------+-----------------
               268 | Phase 7B wallet
PASS Phase 7B: 11 observed concurrency races.
Focused Phase 7B SQL/concurrency passed; full historical and concurrency validation remains required.
Ephemeral PostgreSQL cluster removed.
```

`--test phase3a_family_hub.sql` exited 0. Its runner reported **12 passing assertions** in the following named files.

```text
Testing phase3a_family_hub.sql
 passed_assertions |               suite
-------------------+------------------------------------
                12 | Family Hub placement and isolation
Focused SQL test passed: phase3a_family_hub.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

The focused run reported 673 passing assertions across the four selections and 35 additional observed concurrency races. Every lane exited zero, with no failed assertions reported. The SQL runner emits no skipped count. Three of the eight historical PostgreSQL baseline files are part of the executed scope. `money_board_grouped_core.sql` reported 31, `global_fundraising_card_economics.sql` 27 and `phase3a_family_hub.sql` 12, matching all 70 assertions those three contributed to the prior 143. The other five files and 73 baseline assertions are outside this affected scope. The 143 baseline stays as recorded. [Prior baseline evidence][pg-baseline]

## M21 closing position

**CLOSED. MERGE-READY.** Each ruling is verified above, with the new Phase 2 proceeds contract recorded and its David-owned decisions routed to N2-4. The fresh affected checks exited zero on the tested source. The PR base is an ancestor and GitHub reports no merge conflict. The open draft PR description states the placement, account contract, pending decisions, local check evidence and current branch head. The merge awaits David's word.

BOSS is not live and is not processing funds.

[table]: https://github.com/eaglevisiondigital/theboss/blob/b56d1ef2e3c0a5e016150af285133ea3c0ca1897/docs/NEXT2_1_WORK_TABLE.md
[established]: https://github.com/eaglevisiondigital/theboss/blob/b56d1ef2e3c0a5e016150af285133ea3c0ca1897/docs/NEXT2_1_ESTABLISHMENT.md#pr-8-and-the-prior-inventory
[pr]: https://github.com/eaglevisiondigital/theboss/pull/8
[prior]: https://github.com/eaglevisiondigital/theboss/blob/2afbe4fc52ce2c8f15074c214bbd6b1df048db8c/docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md
[tested]: https://github.com/eaglevisiondigital/theboss/commit/bdf9fcffa6a32671be6fe57a250b21aa70b58565
[pg-baseline]: https://github.com/eaglevisiondigital/theboss/blob/2afbe4fc52ce2c8f15074c214bbd6b1df048db8c/docs/CLOSURE_1_ESTABLISHMENT.md#final-disposable-postgresql-evidence
