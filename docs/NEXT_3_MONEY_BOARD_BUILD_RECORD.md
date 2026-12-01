# N-3 Money Board build record

BOSS is not live and is not processing funds.

N-3 owns N23–N26 of the [N-1 work table][table]. The before-state was read on
`build/next-1` at `e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a`. The application
change and its regression test were checked at `build/next-3` source
`f28dd17e1dc82638589ddf170e831399a93fcbac`. The following evidence records
David's November 30, 2026 placement and proceeds rulings in the build.

| Row | Work-table item | Closing state | Evidence |
| --- | --- | --- | --- |
| N23 | Money Board scope and surfaces in the build record | **CLOSED** | [Source inventory and placement](#n23-money-board-scope-and-surfaces-in-the-build-record), [application delta][app-delta], [affected checks](#affected-checks) |
| N24 | Money Board proceeds path to the Family Hub digital Boss Bucks account | **CLOSED** | [Current account contract and source evidence](#n24-money-board-proceeds-path-to-the-family-hub-digital-boss-bucks-account) |
| N25 | Discounts app carrying no Money Board surface | **CLOSED** | [Route and shell inventory and verification](#n25-discounts-app-carrying-no-money-board-surface) |
| N26 | Discounts app working-name review flag | **CLOSED** | [Naming-review flag inventory](NEXT_3_DISCOUNTS_NAMING_REVIEW.md) |

## N23 Money Board scope and surfaces in the build record

### Source before the ruling

| Location | Build evidence at the N-1 base |
| --- | --- |
| Public product scope | The root README listed `Boss Fundraising, Boss Engage, Boss Money Board` as peer entries. The product placement in that sentence was independent. The technical module record said, “Money Board requires its own enabled module plus a current Fundraising campaign context.” The Phase 7A architecture said, “A board belongs to exactly one canonical campaign and optionally one fundraiser or exact team.” [README][before-readme] · [Module record][before-modules] · [Board architecture][before-board] |
| Boss Engage fundraising management | `/app/fundraising` set the metadata title to `Fundraising & Digital Money Board` and mounted `FundraisingConsole`. The organization mode showed `Configure Money Board`, board generation/publish controls and links to campaign and participant public boards. The family filter on that route used the same fundraising console and showed the authorized read-only participant board. [Management route][before-admin] · [Console][before-console] |
| Fundraising supporter share | `/fundraise/[path]` loaded a canonical public fundraiser first, then selected `GroupedMoneyBoard` or the legacy `SupporterBoard` fallback. Grouped checkout used channel-scoped `/fundraise/[path]/board`, `/candidate` and `/cart` endpoints. Legacy support used `/support`, and `/qr` represented the share URL. The grouped rendering said `PAYMENTS DISABLED` and `No money is collected`. The legacy rendering named `Digital Money Board` and carried `Payment processing is not available yet`. [Fundraise page][before-share] · [Fundraise route tree][before-routes] · [Grouped portal][before-portal] · [Legacy board][before-legacy] |
| Family Hub embedding outside Boss Engage fundraising | `/app/families` mounted `<FundraisingConsole data={fundraising} family />`. The shared participant branch used `f.board ? <BoardManager … manage={!family && c.can_manage_boards} />`, which displayed title, unique tile count/range, goal, claimed count, progress, status and `Open public board` even when board management was disabled. [Family Hub][before-family] · [Console][before-console] |
| Engage outside fundraising | The team-space route mounted `TeamWorkspace` with event forecasts and a watch link. A Money Board renderer, tab and Phase 2 Engage fundraising-app screen were **ABSENT** there. Shared workspace navigation pointed to `/app/fundraising`; the actual board screen was in the fundraiser route and management described above. [Engage team route][before-engage] · [App navigation][before-nav] |
| Discounts line and public account entry | The five surface declarations were `Home`, `Deals`, `Near Me`, `Favorites` and `Account`. A board tab, route, board renderer and board checkout were **ABSENT**. The grouped board's `Deals` link led from fundraising to the separate discounts service. The campaign product panel described separate product and support records. [Navigation and source audit](#n25-discounts-app-carrying-no-money-board-surface) |
| Technical catalog and assets | Module seed `('money_board', 'Money Board')` and grouped database, routes, app contracts, presentation assets and test fixtures were existing implementation support. The underlying SQL and its states are technical capabilities. The wallet channel choice is an accounting source label. Neither is a consumer board render. [Module seed][module-seed] · [Grouped design and contract][grouped-report] · [Wallet policy view][before-wallet-console] |
| Standalone visual preview evidence | The historical standalone source is `codex/digital-money-board-preview` at `dd18a443d22f35c64efb33ed481e9ac0e6207aff`, where the README says, “Design review only. This is a separate static application.” It locates its preview source and configuration under `previews/digital-money-board/`. `git ls-tree -r --name-only e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a -- previews/digital-money-board` returned no paths. The closure record lists `boss-money-board-design-preview` deploy `6ac966a0db28a6fe94bf4eed`, `ready`, `commit_ref: null`. A deploy-to-Git SHA attestation is **ABSENT**. The independently hosted design drop and preview branch were outside this candidate and received no changes. [Isolated source][design-source] · [Static publish configuration][design-config] · [Closure hosted record][design-deploy] |

Phase 7A, grouped checkout and global fundraising records describe earlier
technical implementation and disposable validation. The October build history
recorded an “isolated synthetic visual preview.” Those records are historical
technical and visual evidence. Their separate publication records establish no
Phase 2 app build or current funds-processing authority. [Earlier build record][before-current] · [Grouped release plan][grouped-plan] · [Phase 7A record][before-board]

### Current placement

The Digital Money Board belongs exclusively to **Boss Engage Fundraising**.
The existing authenticated fundraising console and canonical supporter campaign
and participant-share pages remain fundraising-owned. The Phase 2 Boss Engage
app Money Board screens remain **build-required**. Funds processing is
**DISABLED**. The root product list now places the board under Boss Engage
Fundraising, and the current build, module and board architecture records point
to this placement. The fundraising-owned Deals crossover continues to link
eligible users to the discounts service. [Root scope](../README.md) · [Current build state](CURRENT_BUILD_STATE.md) · [Modules](MODULES.md) · [Board architecture](DIGITAL_MONEY_BOARD_ARCHITECTURE.md)

Family Hub explicitly disables participant board cards in the shared console.
The generic campaign summary, participant share and QR remain accessible under
their existing authority and route. The Family view within `/app/fundraising`
continues to show authorized board summaries, including the public board link.
[Application delta and regression test][app-delta]

## N24 Money Board proceeds path to the Family Hub digital Boss Bucks account

### Source before the ruling

| Subject | Build evidence at the N-1 base |
| --- | --- |
| Campaign proceeds and public progress | The grouped completion record identified “verified gross, corrections, net raised, permanent claim/reserved/available counts and pending checkout amount” and stated “Unpaid/pending sources raise zero.” `money_board_progress_v2` returned `verified_gross_minor`, `confirmed_corrections_minor`, `net_raised_minor` and a separate pending amount. The fundraising allocation migration captured checkout and source lineage in `fundraising_checkout_snapshots`. [Grouped completion][grouped-report] · [Progress SQL][board-progress] · [Checkout/source SQL][source-allocation] |
| Existing allocations | The release record says “Organization, exact team/unit and participant designations partition verified organization proceeds once in a noncash ledger” and that they create no “second cash payable, automatic fee payment, person payout or Wallet grant.” Existing `fundraising_credit_sources` and `fundraising_credit_entries` store these separately. The Wallet earning form uses `channels: ["direct_support", "money_board"]`, and the source snapshot can apply a distinct optional Wallet policy to the Money Board channel. The grouped record separately describes “one qualification/gift with the existing exact policy/product revisions.” These are distinct earlier ledger and membership reward flows. [Allocation completion][allocation-record] · [Existing channel and credit SQL][source-allocation] · [Wallet console][before-wallet-console] · [Grouped rewards][grouped-report] |
| Family Hub account | Family Hub retrieved `loadHouseholdWallet(family)` and displayed its Wallet separately from discounts memberships. `loadHouseholdWallet` loaded only the authorized wallet IDs from the household record. The architecture says “One canonical household owns one wallet for each currency contract” and “Each wallet account is permanently restricted to its originating organization.” The signed integer credit journal posted an issuance pair to the household account and clearing account. [Family Hub account render][before-family] · [Wallet loader][wallet-loader] · [Earlier Wallet architecture][before-wallet] · [Wallet schema][wallet-schema] |
| Pending and posted under existing rules | Existing trusted earnings honor the frozen policy and current availability constraints. The Wallet timing amendment says “ACH acceptance/pending does not” establish the trusted earning source and “Checkout reservations add no journal or spendable value.” `bucks_available` derives spendable value from current eligible issued postings in the originating organization. These historical implementation rules are for their own paths. [Wallet timing and projections][before-wallet] · [Availability SQL][wallet-available] |
| Specifically ruled Phase 2 account contract | A product record naming separate Money Board campaign proceeds, family allocations and posted credits as the family-compensation path was **ABSENT**. Existing channel attribution, participant designations and Wallet issuance are cited above. They do not supply the specific Phase 2 allocation rules, posting trigger or reversal authority. |

### Current account contract

Boss Bucks is the BOSS ecosystem's **internal monetary system for families,
teams and organizations**. The Family Hub digital Boss Bucks account is an
internal noncash ledger for approved expenses with organization restrictions.
Organization settlement stays separate. Under the Phase 2 contract, eligible
Money Board proceeds can credit the family's account. Three distinct records
retain their own status and provenance.

| Record | Purpose |
| --- | --- |
| Campaign proceeds | Records Money Board receipts and corrections under their originating campaign. Pending proceeds are kept separate from confirmed amounts and stay out of available family value. |
| Family allocations | Identifies the family entitlement from eligible campaign proceeds under the governing campaign terms. A calculated or pending family allocation contributes zero to available family value. |
| Posted family credits | Records the credit posted to the Family Hub digital Boss Bucks account. Only this state counts as family compensation. Account availability continues to follow the internal ledger's organization and eligibility restrictions. |

Keep proceeds, commissions, platform revenue, refunds, recognition and Wallet
value in separate balances. Verified settlement, reconciliation, contract and
approval are each required for any organization payout. This build change
records scope and lineage. Family allocation and posting logic, settlement,
payment and payouts remain inactive.

David approved the Boss Engage blueprint's recommended Money Board mechanics
on November 30, 2026, in item 12 of the Boss Engage app decision walk.
The sixth processing round's supplied engineer bundle transmits that approval
and the following record of the four mechanics.

| Mechanic | Approved form |
| --- | --- |
| Allocation basis | Set the rule per campaign using the eligible, verified and linked transaction trail inside that campaign. |
| Posting trigger | Use the trigger registered in the Boss Engage blueprint's approved recommended package. |
| Reversal authority | Use the reversal authority registered in that approved package. |
| Fan visibility | Use the fan visibility registered in that approved package. |

The supplied record gives the allocation basis directly and incorporates the
other three mechanics by reference. This update records the approval at that
scope. It supplies no executable values or fallback defaults.

## N25 Discounts app carrying no Money Board surface

**None present.** The five signed discounts surfaces and the public Account
entry were inspected on the N-1 base. The following route and shell code remains
byte-identical to that base.

| Surface | Existing source and quoted evidence |
| --- | --- |
| Home | `/app/boss-bucks/discounts` renders `DiscountsFrame active="home"` and `DiscountsHome` with offers and markets. [Home source][discounts-page] |
| Deals | `/app/boss-bucks/deals` renders `DiscountsFrame active="deals"` with merchant discovery controls. [Deals source][discounts-deals] |
| Near Me | `/app/boss-bucks/discounts/near-me` renders `DiscountsFrame active="near-me"` and `NearbyDiscounts`. [Near Me source][discounts-near] |
| Favorites | `/app/boss-bucks/discounts?surface=favorites` renders `DiscountsFrame active="favorites"` and saved merchant offers. [Favorites source][discounts-page] |
| Account | `/app/boss-bucks/discounts?surface=account` renders `DiscountsFrame active="account"`, the membership console and the separate Wallet link. The public `/boss-bucks-account` entry uses `Open your account` to reach Account. [Signed Account source][discounts-page] · [Public entry][discounts-public] |
| Shell and routes | `DiscountsNavigation` declares the five surfaces above. `discountsSurface` recognizes `favorites` and `account` and falls back to `home`. The frame menu contains `Boss workspace`, `Browse deals` and `Sign out`. Supporting routes handle discount mutations, delivery and discovery. [Navigation][discounts-nav] · [Shell][discounts-frame] · [Route map][discounts-map] · [Signed route tree][discounts-tree] |
| Fundraising crossover | The grouped fundraising page's footer target is `["Deals","/app/boss-bucks/deals","deals"]`. Public campaign product options and signed product information coexist with support. The campaign membership panel says, “Digital membership and physical card sales remain independent from direct support and Money Board.” [Fundraising footer][before-portal] · [Campaign product panel][discounts-console] |

The discounts mockup depicts the five tabs in this audit. The three Money Board
mockups show the black/orange/white fundraising screen, Donate/Spin and
available/claimed amount tiles. The records preserve the distinction without
redesigning either product. The six inline previews were visible, identified by
the bundle's filenames in submission order.

- `boss-money-board-mockup-1.jpg`
- `boss-money-board-mockup-2.jpg`
- `boss-money-board-mockup-3.jpg`
- `boss-bucks-discounts-mockup.jpg`
- `boss-bucks-icon.jpg`
- `boss-plus-icon.jpg`

### Discounts app decisions at the fundraising boundary

The discounts screens are design records awaiting David's individual screen
review (D02). Each merchant configures its own redemption mechanism (D03),
using its text, numeric or mixed short code, or an honor offer when it has no
code. The existing Phase 8A one-time proof checks eligibility as a separate step.

The expired-holder design (D04) shows a grayed-out view with a renew or
reactivate path. Renewal credit stays with the original selling team or
organization, including when it has no active fundraiser, under David's
ruled terms. The credited organization may withdraw from its account under
those terms. The design calls for push reminders starting about a month
before expiration and daily in the final week. The current PR's scope is the
record of these decisions. It keeps the existing inactive implementation and
payment boundaries. [Standing app decision record][n5-4]

## N26 Discounts app working-name review flag

The existing discounts app name and variants are **subject to David's pre-launch
naming review**. The inventory attaches that annotation by location, including
executable copy, immutable fixture/migration labels and earlier evidence.
The app name, route identifiers and the separate ledger name were preserved.
[Naming-review flag inventory](NEXT_3_DISCOUNTS_NAMING_REVIEW.md)

## Affected checks

The change removed an application surface. The configured application scope
and local typecheck, lint and build ran once from `apps/platform` on
`f28dd17e1dc82638589ddf170e831399a93fcbac`, using the workflow's nonfunctional
format-only environment fixtures, with telemetry disabled. This fresh build
record supersedes N-1's base record for N-3 only. Each command exited 0.

`npm run typecheck`

```text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
```

`npm run lint`

```text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0
```

`npm run test`

```text
> @boss/platform@0.1.0 test
> node --import tsx --test tests/*.test.ts

✔ Family Hub keeps fundraising progress and sharing while the participant board stays in Fundraising (35.422893ms)

ℹ tests 754
ℹ suites 0
ℹ pass 754
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9202.015801
```

The single new regression test accounts for the difference from the closure's
753-pass configured-run record. The historical reference remains 756. The
three historical identities and dispositions belong to the existing N-2 rows.
[Closure configured application run][closure-app] · [Historical references][closure-baseline]

`npm run build`

```text
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build

Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Running next.config.ts took 19ms

  Creating an optimized production build ...
✓ Compiled successfully in 6.6s
  Running TypeScript ...
  Finished TypeScript in 8.1s ...
  Collecting page data using 4 workers ...
✓ Generating static pages using 4 workers (17/17) in 229ms
  Finalizing page optimization ...
```

PostgreSQL scope **NOT RUN**. The proceeds and family-account ruling changes
documentation. Ledger operations, SQL, account projection and executable
configuration retain their base implementation. The 143-assertion PostgreSQL
reference is historical. Hosted checks **NOT RUN**. The hosted design drop,
preview designations and serving pointers were outside the source change.
[Historical references][closure-baseline]

Source-delta verification against the N-1 base returned these application paths.

```text
apps/platform/src/app/app/families/page.tsx
apps/platform/src/components/fundraising/console.tsx
apps/platform/tests/family-hub.test.ts
```

The scoped `git diff --exit-code` for Supabase, CI, Netlify configuration and
the discounts app routes, components and discovery library returned exit 0
with an empty diff. [Application delta][app-delta]

[table]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/docs/NEXT_1_WORK_TABLE.md
[app-delta]: https://github.com/eaglevisiondigital/theboss/commit/f28dd17e1dc82638589ddf170e831399a93fcbac
[before-readme]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/README.md#L7
[before-modules]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/docs/MODULES.md#L314-L321
[before-board]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/docs/DIGITAL_MONEY_BOARD_ARCHITECTURE.md
[before-admin]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/app/app/fundraising/page.tsx
[before-console]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/components/fundraising/console.tsx#L19-L32
[before-share]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/app/fundraise/%5Bpath%5D/page.tsx#L15-L18
[before-routes]: https://github.com/eaglevisiondigital/theboss/tree/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/app/fundraise/%5Bpath%5D
[before-portal]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/components/money-board/portal.tsx#L35-L50
[before-legacy]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/components/fundraising/supporter.tsx#L22-L26
[before-family]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/app/app/families/page.tsx#L56-L73
[before-engage]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/app/app/teams/%5BteamId%5D/engage/page.tsx
[before-nav]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/components/app-navigation.tsx
[module-seed]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/supabase/migrations/20260930212430_phase2a_catalog_seeds.sql#L46-L50
[grouped-report]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/docs/MONEY_BOARD_GROUPED_COMPLETION_REPORT.md#L7-L19
[grouped-plan]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/docs/MONEY_BOARD_GROUPED_RELEASE_PLAN.md
[before-wallet-console]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/components/boss-bucks/console.tsx#L33
[before-current]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/docs/CURRENT_BUILD_STATE.md#L33
[design-source]: https://github.com/eaglevisiondigital/theboss/blob/dd18a443d22f35c64efb33ed481e9ac0e6207aff/previews/digital-money-board/README.md
[design-config]: https://github.com/eaglevisiondigital/theboss/blob/dd18a443d22f35c64efb33ed481e9ac0e6207aff/previews/digital-money-board/netlify.toml
[design-deploy]: https://github.com/eaglevisiondigital/theboss/blob/23104418773d62b2cfab0b88c2ecf6bc576a56c5/docs/CLOSURE_4_HOSTED_EXECUTION.md#L18-L24
[board-progress]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/supabase/migrations/20261009230004_money_board_projections.sql#L1-L16
[source-allocation]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/supabase/migrations/20261010141408_global_fundraising_source_allocation.sql
[allocation-record]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/docs/GLOBAL_FUNDRAISING_ALLOCATION_COMPLETION_REPORT.md#L16-L24
[wallet-loader]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/lib/family-hub/data.ts#L28-L34
[before-wallet]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/docs/BOSS_BUCKS_WALLET_ARCHITECTURE.md
[wallet-schema]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/supabase/migrations/20261007035435_phase7b_wallet_core.sql#L86-L98
[wallet-available]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/supabase/migrations/20261007035450_phase7b_wallet_projections.sql#L1-L13
[discounts-page]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/app/app/boss-bucks/discounts/page.tsx#L19-L76
[discounts-deals]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/app/app/boss-bucks/deals/page.tsx#L35-L56
[discounts-near]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/app/app/boss-bucks/discounts/near-me/page.tsx
[discounts-public]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/app/boss-bucks-account/page.tsx
[discounts-nav]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/components/discounts/navigation.tsx#L4-L10
[discounts-frame]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/components/discounts/frame.tsx
[discounts-map]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/lib/discounts/discovery.ts#L3-L17
[discounts-tree]: https://github.com/eaglevisiondigital/theboss/tree/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/app/app/boss-bucks
[discounts-console]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/apps/platform/src/components/discounts/console.tsx#L51
[closure-app]: https://github.com/eaglevisiondigital/theboss/blob/5dc1ad9e68b024e9eba6d022587351b57bf34ea5/docs/CLOSURE_C2_APP_RECORD.md#one-configured-application-scope-run
[closure-baseline]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/docs/CLOSURE_1_ESTABLISHMENT.md#L167-L168
[n5-4]: https://github.com/eaglevisiondigital/theboss/blob/build/next5-4/docs/NEXT5_4_DAVID_PACKAGE.md
