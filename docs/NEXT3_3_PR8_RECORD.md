# N3-3 Money Board draft verification

BOSS is not live and is not processing funds.

The verification below preserves the pre-merge record. David's November 30, 2026
Engage item 12 approval supersedes its dated mechanics disposition. PR #8's
merge and the current mechanics correction are recorded in the
[N6-3 landed verification](NEXT6_3_LANDED_VERIFICATION.md).

## T21 / M21 and the established PR

GitHub showed [PR #8][pr8] open, draft, unmerged and mergeable, from
`build/next-3` at `b03650a1f1bbd8a0d0a5e640790e4015be46a010` into `build/next-1`
at `e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a`. That matches the N3-1
establishment and the N2-3 closing position. The branch and PR head refs
agreed and there were no intervening commits. [N3-1][n31] · [Work table][rows]

GitHub listed these 13 paths at establishment. Local
`git diff --name-only origin/build/next-1...HEAD` returned the same paths.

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
docs/NEXT_3_DISCOUNTS_NAMING_REVIEW.md
docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md
```

The N2-3 M21 closing record states:

> **CLOSED. MERGE-READY.** Each ruling is verified above, with the new Phase 2 proceeds contract recorded and its David-owned decisions routed to N2-4. The fresh affected checks exited zero on the tested source. The PR base is an ancestor and GitHub reports no merge conflict. The open draft PR description states the placement, account contract, pending decisions, local check evidence and current branch head. The merge awaits David's word.

[Prior ruling verification, source fix and quoted checks][n23]

## Rulings re-verified on the established head

| Ruling item | Verification and locations |
| --- | --- |
| (i) Money Board in Boss Engage Fundraising only | `apps/platform/src/app/app/fundraising/page.tsx` renders the fundraising console. The canonical campaign/fundraiser share route `apps/platform/src/app/fundraise/[path]/page.tsx` renders the grouped or legacy supporter board. `apps/platform/src/app/app/families/page.tsx` passes `showParticipantBoards={false}` to `apps/platform/src/components/fundraising/console.tsx`, preserving progress, share and QR while omitting board cards. `apps/platform/tests/family-hub.test.ts` covers both placements. The team Engage route `apps/platform/src/app/app/teams/[teamId]/engage/page.tsx` has no board renderer. `git ls-tree -r --name-only HEAD -- previews/digital-money-board` returned no paths. The separate historical visual drop remains outside this PR. |
| (i) Five discounts surfaces and crossover | `apps/platform/src/app/app/boss-bucks/discounts/page.tsx` provides Home, Favorites and signed Account. `apps/platform/src/app/app/boss-bucks/deals/page.tsx`, `apps/platform/src/app/app/boss-bucks/discounts/near-me/page.tsx` and `apps/platform/src/app/boss-bucks-account/page.tsx` provide Deals, Near Me and the public Account entry. `apps/platform/src/components/discounts/{frame,navigation}.tsx` and `apps/platform/src/lib/discounts/discovery.ts` define the shell and five routes. Source searches found no board screen, tab or navigation entry. The mentions in `apps/platform/src/components/discounts/{console,public-options}.tsx` describe separate products. The participant-product link in `apps/platform/src/components/fundraising/console.tsx`, the membership panel in `apps/platform/src/components/discounts/public-options.tsx`, the board's Deals footer in `apps/platform/src/components/money-board/portal.tsx` and the shared workspace link in `apps/platform/src/components/app-navigation.tsx` preserve discounts crossover. The focused base-to-PR diff over the signed/public discounts routes, discounts components/library, shared navigation and portal exited 0 with empty output. |
| (ii) Proceeds and family compensation | `docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md#n24-money-board-proceeds-path-to-the-family-hub-digital-boss-bucks-account`, `docs/DIGITAL_MONEY_BOARD_ARCHITECTURE.md` and `docs/BOSS_BUCKS_WALLET_ARCHITECTURE.md` record the Phase 2 path. Campaign proceeds, family allocations and posted family credits retain distinct records, status and provenance. Pending proceeds and allocations add zero available value. Only posted credit counts as family compensation. Boss Bucks is the internal monetary system for families, teams and organizations in this path, with noncash, organization-restricted value for approved expenses and separate organization settlement. Existing support comprises `supabase/migrations/20261009230004_money_board_projections.sql` for progress and pending amounts, `supabase/migrations/20261010141408_global_fundraising_source_allocation.sql` for checkout snapshots and provenance, `supabase/migrations/20261007035450_phase7b_wallet_projections.sql` for posted and available ledger projections, and `apps/platform/src/lib/family-hub/data.ts` for authorized household Wallet scoping. The new Phase 2 allocation and posting contract remains a build record pending the governing choices. |
| (iii) Funds disabled and economics preserved | `apps/platform/src/lib/payments/configured.ts` returns `null` for provider and private runtime. `apps/platform/src/app/api/payments/webhooks/[accountId]/route.ts` passes it to `apps/platform/src/lib/payments/webhook-ingress.ts`, which returns `503` before provider execution. `apps/platform/src/lib/money-board/contracts.ts`, `supabase/migrations/20261009230004_money_board_projections.sql` and `supabase/migrations/20261009230002_money_board_cart_commands.sql` preserve `payment_available: false`. The pre-launch message is rendered by `apps/platform/src/components/money-board/portal.tsx` and `apps/platform/src/components/fundraising/supporter.tsx`. The focused base-to-PR diff over payment code, SQL and workflow/hosting configuration exited 0 with empty output. `docs/ROUND_2_INTEGRATED_PREVIEW.md` and `supabase/tests/global_fundraising_card_economics.sql` record the frozen $25 card, volume tiers, commission defaults, balance separation and the verified settlement, reconciliation, contract and approval requirements for payout. |
| (iv) Working name under review | The flags appear in `README.md`, the current `docs/CURRENT_BUILD_STATE.md`, `apps/platform/src/app/app/families/page.tsx` and the affected membership, fundraising and module architecture text. `docs/NEXT_3_DISCOUNTS_NAMING_REVIEW.md` flags the catalog and route spellings, source labels and historical quotations by location. The fundraiser product route and the Family Hub route spelling have additional coverage in `docs/NEXT2_3_PR8_RECORD.md`. Review of the full 13-file contents and changed lines found every use of Boss Bucks Discounts, subject to David's pre-launch naming review, and its discounts-app variants covered by the inline flags or by the location inventory. Internal-ledger uses identify the separately documented account. |
| (v) Three policy items | The Phase 2 build record cited in (ii) leaves allocation rules, posting triggers and reversal authority with David and specifies no defaults. The standing states carry through T21 / M21 to N3-4 by reference. Existing unrelated attribution, membership rewards and Wallet issuing rules retain their prior behavior. |

## Check evidence and PR description

No build, application or PostgreSQL suite was re-run. GitHub's head matched
the prior verification head, and re-verification found no source defect.
The only new branch content is this evidence record. The app, SQL, workflow
and hosting inputs match the exact tested source
`bdf9fcffa6a32671be6fe57a250b21aa70b58565`. A comparison of that source
with the established head exited 0 with empty output. The committed
evidence successor is verified with the same input comparison and a
one-file diff against the established head. The local base ancestry command
`git merge-base --is-ancestor origin/build/next-1 HEAD` exited 0.

N2-3 records these check results for this source scope. [Quoted build and app runs][app] · [Quoted PostgreSQL runs][pg]

| Check | Recorded output |
| --- | --- |
| Typecheck | `✓ Types generated successfully` and exit 0 |
| Lint | `eslint . --max-warnings=0` and exit 0 |
| Build | `✓ Generating static pages using 4 workers (17/17) in 219ms` and exit 0 |
| Application | `tests 754`, `pass 754`, `fail 0`, `skipped 0`. The configured N-3 scope is 754 and the historical reference is 756. The historical name reconciliation is in T1 / M1 and T18–T20 / M18–M20. |
| PostgreSQL, grouped board | `--testgrouped`, 157 assertions and 14 observed races, exit 0 |
| PostgreSQL, global fundraising | `--testglobal`, 180 assertions and 10 observed races, exit 0 |
| PostgreSQL, Wallet | `--test7b`, 324 assertions and 11 observed races, exit 0 |
| PostgreSQL, Family Hub | `--test phase3a_family_hub.sql`, 12 assertions, exit 0 |

The four focused PostgreSQL selections total 673 passing assertions and
35 observed concurrency races. No failed assertions were reported and the
runner emits no skipped count. Three of the eight files from the historical
143-assertion baseline are present in those selections. The 70 overlapping
assertions comprise 31 in `money_board_grouped_core.sql`, 27 in
`global_fundraising_card_economics.sql` and 12 in `phase3a_family_hub.sql`.
The remaining five historical files and 73 assertions are outside this
focused scope. [Suite inventory and baseline overlap][pg]

The PR description is reconciled to the evidence-only successor, the
by-record disposition and the N2-3 provenance. Its build scope and review
position carry through in the description. [Current draft description][pr8]

## T21 / M21 closing position

**CLOSED. MERGE-READY.** All five ruling items are verified on the GitHub
source head. It has identical check inputs to the cited green N2-3 source.
The PR remains an open, mergeable draft. Its merge awaits David's word,
which is outstanding. [Current draft][pr8]

BOSS is not live and is not processing funds.

[pr8]: https://github.com/eaglevisiondigital/theboss/pull/8
[n31]: https://github.com/eaglevisiondigital/theboss/blob/93902e203e28b1b0c655af6dbf55736f846b643d/docs/NEXT3_1_ESTABLISHMENT.md#pr-8-and-n2-3s-merge-ready-verification
[rows]: https://github.com/eaglevisiondigital/theboss/blob/93902e203e28b1b0c655af6dbf55736f846b643d/docs/NEXT3_1_WORK_TABLE.md
[n23]: https://github.com/eaglevisiondigital/theboss/blob/b03650a1f1bbd8a0d0a5e640790e4015be46a010/docs/NEXT2_3_PR8_RECORD.md
[app]: https://github.com/eaglevisiondigital/theboss/blob/b03650a1f1bbd8a0d0a5e640790e4015be46a010/docs/NEXT2_3_PR8_RECORD.md#fresh-local-checks
[pg]: https://github.com/eaglevisiondigital/theboss/blob/b03650a1f1bbd8a0d0a5e640790e4015be46a010/docs/NEXT2_3_PR8_RECORD.md#targeted-postgresql
