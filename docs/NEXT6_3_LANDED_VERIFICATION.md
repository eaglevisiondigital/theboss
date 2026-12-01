# N6-3 merged Money Board verification

BOSS is not live and is not processing funds.

## W16 / V21 / U21 / T21 / M21

**CLOSED. LANDED WITH NAMED DEFECTS.** N6-3 completed the landed verification and prepared the record correction identified below. The correction stands on `build/next6-3` as a post-merge fix candidate awaiting David's word. Its change remains outside the landed `build/next-1` record. [N6-1 work table][work-table] · [Correction commit][fix]

## The merged state

GitHub identifies [PR #8][pr8] as closed and merged with 16 changed files. `git ls-remote --exit-code origin refs/heads/build/next-1 refs/pull/8/head` returned exit 0 and the following refs.

```text
ffe67fecaf60156867a2a64abd4e5cdff76d8d45 refs/heads/build/next-1
5cf2469011e0d1e2c845f0a9dbf589fb08812ef9 refs/pull/8/head
```

The merged head's ordered parents are `e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a` and `5cf2469011e0d1e2c845f0a9dbf589fb08812ef9`. Git recorded `2026-11-30T15:52:51-06:00`. GitHub recorded the merge at 3:52:52 p.m. CST. The merge and the second parent have the same tree, `9ff88a9bb6b36ef8b66dd9483b2f787c89fed50e`. N6-1 established David's November 30, 2026, 3:49 p.m. CST approval from the supplied bundle: “I say merge. Yes, I approve the merge. Let's do it.” DT's binding follow-up was recorded as verified at 3:51:35 p.m. CST. The original task surface returned HTTP 403 to N6-1. The GitHub event and boss-next5 committed closing record establish execution. [Merge commit][merged] · [N6-1 establishment][establishment] · [N5-5 closing record][n55]

N5-5's merge record states:

> GitHub readback showed `build/next-1` advance from `e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a` to `ffe67fecaf60156867a2a64abd4e5cdff76d8d45`. The merge’s ordered parents are that previous base and `5cf2469011e0d1e2c845f0a9dbf589fb08812ef9`. Both the verified source and merge have tree `9ff88a9bb6b36ef8b66dd9483b2f787c89fed50e`.

`git diff --name-status ffe67fec^1 ffe67fec` returned the 16 paths below. The current GitHub refs, ordered parents, tree and file count agree with the established record. The body of PR #8 still describes the pre-merge draft hold and mechanics disposition. GitHub's closed, merged state and the committed execution record govern. [N5-3 historical check record][n53] · [N6-1 establishment][establishment]

```text
M	README.md
M	apps/platform/src/app/app/families/page.tsx
M	apps/platform/src/components/fundraising/console.tsx
M	apps/platform/tests/family-hub.test.ts
M	docs/BOSS_BUCKS_MEMBERSHIP_ARCHITECTURE.md
M	docs/BOSS_BUCKS_WALLET_ARCHITECTURE.md
M	docs/CURRENT_BUILD_STATE.md
M	docs/DIGITAL_MONEY_BOARD_ARCHITECTURE.md
M	docs/FUNDRAISING_ARCHITECTURE.md
M	docs/MODULES.md
A	docs/NEXT2_3_PR8_RECORD.md
A	docs/NEXT3_3_PR8_RECORD.md
A	docs/NEXT4_3_PR8_RECORD.md
A	docs/NEXT5_3_PR8_RECORD.md
A	docs/NEXT_3_DISCOUNTS_NAMING_REVIEW.md
A	docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md
```

## Rulings on the landed head

| Ruling | Landed evidence and disposition |
| --- | --- |
| (i) Engage fundraising placement | Verified. The authenticated fundraising route mounts the fundraising console. The canonical fundraiser share route renders the grouped board or the legacy fundraising supporter board. Family Hub passes `showParticipantBoards={false}` and retains its sharing and campaign context. The team Engage route mounts `TeamWorkspace`. The five discounts tabs and public Account entry resolve through the discounts frame, navigation and routes with no board. The fundraising share still links to Deals and retains campaign membership choices. The full focused diff quoted below is empty. [Fundraising route][fundraising] · [Share][share] · [Family Hub][family] · [Render guard][guard] · [Team Engage][engage] · [Discounts routes][discounts] · [Tabs][tabs] · [Account entry][account] · [Deals crossover][crossover] |
| (ii) Separate proceeds and family compensation | Verified as the build record's Phase 2 account contract. Eligible campaign proceeds, family allocations and posted family credits have separate records and provenance. Pending proceeds and pending allocations contribute zero to available family value. Only posted credits count as family compensation. The digital Boss Bucks account is an internal noncash ledger for approved, organization-restricted value, and settlement stays separate. Existing source evidence distinguishes pending checkout value, lines of campaign and checkout provenance, issued eligible value and household Wallet scope. [Account contract][landed-contract] · [Wallet architecture][wallet] · [Pending checkout][pending] · [Campaign source][campaign] · [Eligible available value][available] · [Wallet scope][household] |
| (iii) Disabled funds processing and frozen economics | Verified. The provider and private runtime resolve to `null`. Webhook ingress with no runtime returns 503. Money Board contract, projections and cart carry `payment_available: false`. The PR changed no payment, SQL or workflow input. The $25 card, $10/$12/$14/$16/$18 payouts, campaign-specific tier method and $1.00/$0.50 default commissions stand as recorded. Verified settlement, reconciliation, contract and approval are each prerequisites to payout. The merge activated no funds processing, settlement or payout. [Provider/runtime][payments] · [Webhook guard][webhook] · [App contracts][money-contract] · [Cart SQL][cart] · [Economics][economics] · [Payout boundary][landed-contract] |
| (iv) Discounts working-name review | Verified. The working discounts app name remains subject to David's pre-launch naming review. `README.md:8–9`, Family Hub lines 73–74, the membership architecture at lines 1–11, current build state at lines 14–15, fundraising architecture at lines 242–243 and module record at lines 284–286, 344 and 359 carry inline flags. The scoped inventory covers the trial/gift label now at `console.tsx:29`, its crossover route at line 32 and the grouped portal labels. Other Boss Bucks occurrences refer to the internal ledger or technical module. [Naming inventory][naming] · [Landed console][guard] |
| (v) Discounts D01 and D02 | D01 platform sign-in and coverage scope apply where touched. The PR preserves the existing member route, product coverage and team context. D02 requires David's review of each screen and records the screens as awaiting review. The merged record makes no screen acceptance claim. [Signed entry][signed-entry] · [Coverage record][coverage] · [D02–D04 record][d02-d04] |
| (v) Discounts D03 and D04 | D03 records each merchant's text, numeric or mixed code or no-code honor offer. The existing Phase 8A one-time eligibility proof is a separate step. D04 records the grayed-out renew or reactivate view, selling-organization credit even without an active fundraiser and push reminders. The inactive member card already uses `discount-card-inactive`. Renewal design is recorded with funds processing disabled. [D02–D04 record][d02-d04] · [Phase 8A][phase8a] · [Inactive styling][inactive] |
| (v) Discounts D05–D10 | D05's physical-card tie-in on renewal/replacement remains the walk's recorded remainder. D06 web workspaces, D07 shared account deletion, D08 list-first brand discovery and D10 launch/reviewer catalog have no implementation changes in this PR. D09 is the exclusive placement confirmed in (i). The changed fundraising scope, Family Hub board suppression and disclosures establish no conflicting discounts behavior. [PR changed paths][pr8] · [N5-3 ruling inventory][n53] · [Issued discounts decisions][n54] |
| (vi) Allocation basis | **Defect on landed record.** The operative record and N5-3 evidence state an awaiting-ruling status. Approved form is a rule set per campaign using the eligible, verified and linked transaction trail inside that campaign. N6-3 corrected the record on its branch. [Landed wording][landed-mechanics] · [N5-3 wording][n53-mechanics] · [Correction][fix] |
| (vi) Posting trigger | **Defect on landed record.** The same locations state an awaiting-ruling status. The Boss Engage blueprint's approved recommended package supplies the posting trigger. The engineer bundle incorporates that point by reference. N6-3 corrected the decision status and cites the package at the supplied level of specificity. [Landed wording][landed-mechanics] · [N5-3 wording][n53-mechanics] · [Correction][fix] |
| (vi) Reversal authority | **Defect on landed record.** The same locations state an awaiting-ruling status. The Boss Engage blueprint's approved recommended package supplies the reversal authority. The bundle incorporates that point by reference. N6-3 corrected the decision status and cites the package at the supplied level of specificity. [Landed wording][landed-mechanics] · [N5-3 wording][n53-mechanics] · [Correction][fix] |
| (vi) Fan visibility | **Defect on landed record.** The same locations state an awaiting-ruling status. The Boss Engage blueprint's approved recommended package supplies the fan visibility. The bundle incorporates that point by reference. N6-3 corrected the decision status and cites the package at the supplied level of specificity. The earlier board's public aggregate and supporter recognition remain separate. [Landed wording][landed-mechanics] · [N5-3 wording][n53-mechanics] · [Earlier board][crossover] · [Correction][fix] |

The following read-only comparisons exited 0 with empty output. The first isolates the discounts app and crossover. The second checks payment, SQL and deployment inputs. The final inventory checks for a standalone board preview in the merged tree.

```text
git diff --exit-code e2419b4 ffe67fec -- apps/platform/src/app/app/boss-bucks apps/platform/src/app/boss-bucks-account apps/platform/src/components/discounts apps/platform/src/lib/discounts apps/platform/src/components/app-navigation.tsx apps/platform/src/components/money-board/portal.tsx
git diff --exit-code e2419b4 ffe67fec -- apps/platform/src/lib/payments apps/platform/src/app/api/payments supabase .github netlify.toml netlify
git ls-tree -r --name-only ffe67fec -- previews/digital-money-board
```

## Correction and remaining landed position

The four named defects share the same cause and owner. The landed operative build record presents approved mechanics as awaiting a ruling, and the landed N5-3 evidence repeats that disposition. N6-3 owns the documentation correction. Commit `e61a8792642130f6599a9e2840717f6776835198` updates the operative Phase 2 record. The dated N2-3 through N5-3 predecessor records are annotated as historical and superseded while retaining their original wording as evidence. PR #8's body retains its historical pre-merge state. GitHub's merged status controls it. [Correction commit][fix] · [Landed record][merged]

The approval citation is the engineer bundle’s “The Money Board Mechanics” section and Engage item 12, which records David's November 30 approval of the Boss Engage blueprint's recommended package. The bundle gives the allocation basis directly and incorporates posting trigger, reversal authority and fan visibility by reference. The original package's more detailed wording was unavailable in the retrieved sources. No exact trigger, actor, visibility defaults, executable behavior, or disclosures were inferred. The corrections record all four at the supplied level, with the original package remaining the authority for the three incorporated mechanics.

The engineer closure action is complete on `build/next6-3`. The remaining action for the landed record is David's review of this distinct post-merge correction candidate. The named defects remain on `build/next-1` at `ffe67fec`. David's original merge word was given November 30, 2026 at 3:49 p.m. CST and executed in boss-next5 on that merge commit. [N6-1 merge establishment][establishment] · [Merge commit][merged] · [Correction][fix]

## Ordered build and test attribution

Node `v24.22.3` and npm `11.19.1` were used from `apps/platform`. Lockfile install `npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund` exited 0 with `added 201 packages in 5s`. The two ordered local runs used the checked-in validation workflow’s format-only compilation fixture and placeholder origin with telemetry disabled. N6-1 found no fresh landed-head build from boss-next5, so this is the first recorded run on the merged commit. The second run follows the correction on N6-3 and supersedes the base build record for this handoff's corrected branch. [Fixture workflow][workflow] · [N6-1 build record][round-build]

### Landed source `ffe67fecaf60156867a2a64abd4e5cdff76d8d45`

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
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build
Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Compiled successfully in 5.0s
  Finished TypeScript in 7.8s ...
✓ Generating static pages using 4 workers (17/17) in 181ms
  Finalizing page optimization ...
```

### Corrected source `e61a8792642130f6599a9e2840717f6776835198`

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
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build
Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Compiled successfully in 268ms
  Finished TypeScript in 1216ms ...
✓ Generating static pages using 4 workers (17/17) in 182ms
  Finalizing page optimization ...
```

### Scope attribution

The fix changes documentation only. Two input comparisons exited 0 with empty output.

```text
git diff --exit-code bdf9fcffa6a32671be6fe57a250b21aa70b58565 ffe67fec -- apps/platform supabase .github netlify.toml netlify
git diff --exit-code ffe67fec e61a879 -- apps/platform supabase .github netlify.toml netlify
```

Application, PostgreSQL and hosted checks were **NOT RUN** in N6-3. The correction changes no surface, navigation, SQL, ledger implementation or account projection inputs. The exact N2-3 tested source `bdf9fcffa6a32671be6fe57a250b21aa70b58565` supports the following by-record counts. [N2-3 quoted runs][n23] · [N4-3 overlap][n43] · [N5-3 attribution][n53]

| Scope | N2-3 recorded output |
| --- | --- |
| Configured app suite | `tests 754`, `pass 754`, `fail 0`, `skipped 0`. The historical app baseline is 756. |
| Grouped Money Board `--testgrouped` | 157 assertions, 14 observed races, exit 0. |
| Global fundraising `--testglobal` | 180 assertions, 10 observed races, exit 0. |
| Wallet `--test7b` | 324 assertions, 11 observed races, exit 0. |
| Family Hub `--test phase3a_family_hub.sql` | 12 assertions, exit 0. |

Those four PostgreSQL selections total 673 passing assertions and 35 observed races. They overlap 70 assertions of the separate 143-assertion historical baseline. The remaining 73 baseline assertions are outside the selection. The PostgreSQL runner emits no skipped count. [N2-3 scope][n23] · [N4-3 comparison][n43]

[pr8]: https://github.com/eaglevisiondigital/theboss/pull/8
[merged]: https://github.com/eaglevisiondigital/theboss/commit/ffe67fecaf60156867a2a64abd4e5cdff76d8d45
[fix]: https://github.com/eaglevisiondigital/theboss/commit/e61a8792642130f6599a9e2840717f6776835198
[work-table]: https://github.com/eaglevisiondigital/theboss/blob/1a26057e0708d6cbf2359ce0c966a105d6fa81a5/docs/NEXT6_1_WORK_TABLE.md
[establishment]: https://github.com/eaglevisiondigital/theboss/blob/1a26057e0708d6cbf2359ce0c966a105d6fa81a5/docs/NEXT6_1_ESTABLISHMENT.md#v21--u21--t21--m21-the-merged-pr-8-record
[round-build]: https://github.com/eaglevisiondigital/theboss/blob/1a26057e0708d6cbf2359ce0c966a105d6fa81a5/docs/NEXT6_1_BUILD_RECORD.md
[n55]: https://github.com/eaglevisiondigital/theboss/blob/2ec23c7906f998dfaf59fca873b368f349f2e25f/docs/NEXT5_5_CLOSING_STATEMENT.md
[n54]: https://github.com/eaglevisiondigital/theboss/blob/3bd3ab87ca99b4f1990a250a09e0dbdbe6d41687/docs/NEXT5_4_DAVID_PACKAGE.md
[n53]: https://github.com/eaglevisiondigital/theboss/blob/5cf2469011e0d1e2c845f0a9dbf589fb08812ef9/docs/NEXT5_3_PR8_RECORD.md
[n53-mechanics]: https://github.com/eaglevisiondigital/theboss/blob/5cf2469011e0d1e2c845f0a9dbf589fb08812ef9/docs/NEXT5_3_PR8_RECORD.md#L42
[n43]: https://github.com/eaglevisiondigital/theboss/blob/0b6d6eee6be110a9d5bf4fcbeed4e34f8f56c406/docs/NEXT4_3_PR8_RECORD.md
[n23]: https://github.com/eaglevisiondigital/theboss/blob/b03650a1f1bbd8a0d0a5e640790e4015be46a010/docs/NEXT2_3_PR8_RECORD.md
[fundraising]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/app/app/fundraising/page.tsx#L10
[share]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/app/fundraise/%5Bpath%5D/page.tsx#L15-L18
[family]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/app/app/families/page.tsx#L73-L74
[guard]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/components/fundraising/console.tsx#L27-L37
[engage]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/app/app/teams/%5BteamId%5D/engage/page.tsx#L37
[discounts]: https://github.com/eaglevisiondigital/theboss/tree/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/app/app/boss-bucks
[tabs]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/components/discounts/navigation.tsx
[account]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/app/boss-bucks-account/page.tsx
[crossover]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/components/money-board/portal.tsx#L35-L48
[landed-contract]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md#L68-L91
[landed-mechanics]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md#L89-L91
[wallet]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/docs/BOSS_BUCKS_WALLET_ARCHITECTURE.md#L3-L11
[pending]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/supabase/migrations/20261009230004_money_board_projections.sql#L15
[campaign]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/supabase/migrations/20261010141408_global_fundraising_source_allocation.sql#L51
[available]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/supabase/migrations/20261007035450_phase7b_wallet_projections.sql#L9-L13
[household]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/lib/family-hub/data.ts#L28-L34
[payments]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/lib/payments/configured.ts#L4-L7
[webhook]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/lib/payments/webhook-ingress.ts#L6
[money-contract]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/lib/money-board/contracts.ts#L4-L6
[cart]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/supabase/migrations/20261009230002_money_board_cart_commands.sql#L50
[economics]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/supabase/tests/global_fundraising_card_economics.sql
[naming]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/docs/NEXT_3_DISCOUNTS_NAMING_REVIEW.md#L23-L72
[signed-entry]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/app/app/boss-bucks/discounts/page.tsx#L22-L76
[coverage]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/docs/BOSS_BUCKS_MEMBERSHIP_ARCHITECTURE.md#L26-L67
[d02-d04]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md#L122-L138
[phase8a]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/docs/MERCHANT_OFFERS_REDEMPTION_ARCHITECTURE.md#L22-L32
[inactive]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/apps/platform/src/components/discounts/console.tsx#L50
[workflow]: https://github.com/eaglevisiondigital/theboss/blob/ffe67fecaf60156867a2a64abd4e5cdff76d8d45/.github/workflows/platform-validation.yml
