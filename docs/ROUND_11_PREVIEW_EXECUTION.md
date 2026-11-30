# Round 11 preview execution and designation remainders

BOSS is not live and is not processing funds.

R11-4 branched from GitHub-verified `build/r11-1` at
`773f621ddaf2454183cb405266134b39d31ef238`. The R11-1 build record applies
to the consolidated application. R11-4's fresh checks ran at
`b65528e7b43b6e145834f7dca459d816089cd15d`, which adds only an opt-in
PostgreSQL fixture check and seed validation. The applications, scripts, and
platform configuration were byte-identical between the R10-4 source and
the R11-1 base. The specialized loopback builds test the pinned preview
modes and exact SHA recording for this branch only.
[Round 11 build record](ROUND_11_BUILD_RECORD.md)

## Round 10 evidence established

The verified GitHub head of `build/r10-4` was
`2e77b4894f2dd1dad610abd351636c9bb5e855af`. The three records at that
commit establish the following scope. [Execution record](ROUND_10_PREVIEW_EXECUTION.md)
[Platform package](ROUND_10_PLATFORM_PREVIEW_DESIGNATION.md)
[Bossplus package](ROUND_10_BOSSPLUS_PREVIEW_DESIGNATION.md)

- The eight R10-4 access checks were fresh harness-local checks, four
  per surface. The execution record quotes each result, including missing
  owner credential, incorrect owner credential, authorized owner on the
  configured host, and fail-closed results for missing configuration and
  wrong host. It also quotes the isolated-issuer and embedded-selector
  controls. The four historical guard slots each closed **NOT RUN** at
  test discovery. The original suite, cases and runner were unlocated.
- The six known Account and Discounts requests each ran in canonical,
  platform and bossplus loopback configurations. See the per-item route
  table below. The Account route returned 200 with link and heading,
  superseding R8-3's pre-fix 404 after the public page was added at
  `a2e54dfc13abae59ec38a04e5de96edfdbeafbe0`. The historical route manifest
  and home-redirect trace were missing. The hosted form of the known
  route checks was **NOT RUN** for both surfaces.
- Round 10 ran zero of the nine historical signed hosted assertions.
  The record named two access behavior descriptions and one economics
  behavior description. Six entries lacked their precise description,
  role, expectation, fixture and runner. The row-by-row remainders
  below preserve those dispositions.
- For the platform preview, R10-4 cited the R9-4 joined Netlify pointer and
  deploy metadata for the related platform and design projects. The
  candidate had no protected platform designation or served-build proof.
  For bossplus, R10-4 cited the existing source `2956a394` and existing
  primary pointer, with the distinct protected candidate host pending.

The Round 10 exact asks, from the two package documents at the owning
branch and SHA above, were as follows.

> Designate boss-round10-platform-preview.netlify.app as the owner-only platform preview, bind the dedicated Round 10 Platform Synthetic Supabase project and its Auth issuer, and require the candidate SHA and Netlify deploy ID to be recorded and read back.

> Designate boss-round10-bossplus-preview.netlify.app as the separate owner-only bossplus preview, build the exact candidate with the nested platform pipeline and its isolated synthetic configuration, and retain the existing bossplus pointer.

## Current hosted surfaces

Netlify Get Projects joined to the exact deploy record for each project.
The project search for `boss` returned neither proposed preview project in
the connected team. This establishes the connector's project list, without
asserting global hostname availability. No hosted application request was
issued in this round.

| Surface | Pointer and source from read-only Netlify project and deploy values | Candidate verification target |
| --- | --- | --- |
| Platform preview | Related `thebossplatform` current deploy `6acb788162318600085314a2`: `state=ready`, `context=production`, `build_id=6acb788162318600085314a0`, `branch=build/boss-platform-v1`, `commit_ref=4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b`. Separate design preview `6ac966a0db28a6fe94bf4eed`: `state=ready`, `deploy_source=drop`, `build_id=null`, `commit_ref=null`. No owner-only platform designation was supplied. | The exact Round 11 candidate on the dedicated private platform preview, with isolated Auth and owner-only build read-back. [Related platform deploy](https://app.netlify.com/projects/thebossplatform/deploys/6acb788162318600085314a2) [Existing design preview](https://app.netlify.com/projects/boss-money-board-design-preview/deploys/6ac966a0db28a6fe94bf4eed) |
| Bossplus | Existing `bossplus` current deploy `6ac65a86ff66630008c4f254`: `state=ready`, `context=deploy-preview`, `build_id=6ac65a86ff66630008c4f252`, `branch=build/approved-homepage`, `commit_ref=2956a394c6025009560ce969d75fea8e5d5f4f03`. | A separate protected bossplus preview serves the exact candidate through `apps/platform`. The existing pointer keeps its current source pending separate authorization from David. [Current bossplus deploy](https://app.netlify.com/projects/bossplus/deploys/6ac65a86ff66630008c4f254) |

Round 10's pointers and the Round 11 read-only observations agree. The API
response does not include current branch deployment policy. The earlier
Netlify configuration record reports that opening a draft PR targeting
main automatically made a bossplus Deploy Preview. The documented Netlify
transport controls are `[skip netlify]` in the newest pushed commit and in
the PR title for an eligible draft PR. [Prior Netlify observation](PHASE_1A_NETLIFY.md)
[Netlify skip behavior](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/#skip-a-deploy)

## Fresh local execution

The app tests below use format-only public values and separate ephemeral test
owner credentials. The only HTTP listeners were on loopback. No functioning
Supabase project credentials or Auth sessions were used. Each prior owning
result is in the branch and commit cited in Round 10 evidence above, and the
new runs cover the consolidated candidate with exact build read-back.

### Access gates and local build proof

`node --import tsx scripts/verify-preview-local.ts` returned these eight
gates and the isolated issuer handling control. The final line comes
from starting the built bossplus bundle without its runtime preview selector
or owner token and verifying HTTP 503 on `/boss-bucks-account`.

```text
PASS platform missing owner credential yields private 401
PASS platform incorrect owner credential yields 401
PASS platform owner credential admits configured host
PASS platform missing configuration and incorrect host fail closed
PASS bossplus missing owner credential yields private 401
PASS bossplus incorrect owner credential yields 401
PASS bossplus owner credential admits configured host
PASS bossplus missing configuration and incorrect host fail closed
PASS preview configuration and application identity require the separately pinned synthetic issuer
PASS embedded bossplus selector with absent runtime selector and owner secret returned HTTP 503
```

The protected build wrapper ran against both preview selectors, and the
route pack matched the compiled SHA and local deploy marker for each
loopback build. `bash -n` passed for the build wrapper and database runner.
Python `tomllib` returned
`PASS nested Netlify TOML parsed with protected preview selection, publish path and robots header`
after checking selector and canonical build fallback, publish directory,
and robots header.

```text
Building platform preview from b65528e7b43b6e145834f7dca459d816089cd15d
✓ Compiled successfully in 15.7s
  Finished TypeScript in 12.2s ...
✓ Generating static pages using 4 workers (17/17) in 288ms
├ ƒ /preview-build
PASS platform build record owner challenge HTTP 401
PASS platform invalid app owner credential HTTP 401
PASS platform b65528e7b43b6e145834f7dca459d816089cd15d deploy local served with Cache-Control: no-store

Building bossplus preview from b65528e7b43b6e145834f7dca459d816089cd15d
✓ Compiled successfully in 1272ms
  Finished TypeScript in 2.1s ...
✓ Generating static pages using 4 workers (17/17) in 289ms
├ ƒ /preview-build
PASS bossplus build record owner challenge HTTP 401
PASS bossplus invalid app owner credential HTTP 401
PASS bossplus b65528e7b43b6e145834f7dca459d816089cd15d deploy local served with Cache-Control: no-store
```

### Six known routes

The following lines are the application assertions in R10-4 and the new
two protected loopback runs. Both preview loops returned these same
per-item outputs. The historical route set appears only as an unresolved
source gap. The current six cases follow the committed route pack.

```text
PASS /boss-bucks-account HTTP 200, Location absent, Account heading and account link rendered
PASS /app/boss-bucks/discounts HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts
PASS /app/boss-bucks/deals HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdeals
PASS /app/boss-bucks/discounts/near-me HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%2Fnear-me
PASS /app/boss-bucks/discounts?surface=favorites HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Dfavorites
PASS /app/boss-bucks/discounts?surface=account HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Daccount
PASS 6/6 current anonymous application route checks
```

### Disposable synthetic access and financial fixture verification

R10-4 recorded a three-assertion run from `phase3a_preview_fixture.sql`.
That driver was missing from its committed tree. R11-4 adds a reproducible
opt-in verifier outside the full runner's default glob. The seed guard
now requires the nine expected personas to be confirmed and active. The
verification used the committed driver and the isolated PostgreSQL image
pinned in the platform CI workflow, with no network, credentials or
remote database. These are local SQL shim results, without managed Auth
or a signed browser request. [Disposable fixture verifier](../supabase/tests/preview/verify-round10-access-fixture.sql)

```text
Testing verify-round10-access-fixture.sql

 passed_assertions
-------------------
                 6
(1 row)

                     passed_behavior
----------------------------------------------------------
 Org A can select its own row and cannot select Org B
 both synthetic organizations and their memberships exist
 confirmed Auth personas map to nine active people
 guardian sees the synthetic family rows
 merchant has no access to the synthetic family rows
 synthetic guardian, youth and participant are linked
(6 rows)

Focused SQL test passed: preview/verify-round10-access-fixture.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

The same pinned PostgreSQL image ran the source-backed synthetic card
economics suite separately. It uses rollback-only local fixtures and
checks the known proceeds, commissions, platform revenue, refunds,
recognition and Wallet behavior. This supplies a reproducible local test
of the known accounting behavior while the exact signed hosted runner
and its applicable fixture remain unavailable. [Financial SQL suite](../supabase/tests/global_fundraising_card_economics.sql)

```text
Testing global_fundraising_card_economics.sql

 passed_assertions |                suite
-------------------+--------------------------------------
                27 | Synthetic fundraising card economics
(1 row)

 {"approved": false, "reconciled": true, "tier_method": "progressive", "captured_cards": 2, "card_price_minor": 2500, "contract_recorded": true, "settled_net_cards": 1, "recognition_issued": false, "team_proceeds_minor": 1000, "verified_settlement": true, "confirmed_refunds_minor": 2500, "wallet_value_issued_minor": 0, "eligible_for_payout_review": false, "sales_rep_commission_minor": 100, "regional_manager_commission_minor": 50, "platform_revenue_before_costs_minor": 1350}
(1 row)

Focused SQL test passed: global_fundraising_card_economics.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

## Per-set closing counts

| Set | Executed / total | Result and remaining count |
| --- | --- | --- |
| Fresh app gates, platform | 4/4 | 4 passed locally. |
| Fresh app gates, bossplus | 4/4 | 4 passed locally. |
| Additional local compiler and issuer controls | 2/2 | Isolated issuer handling and absent runtime configuration passed. |
| Current anonymous routes, platform | 6/6 | 6 passed on loopback. The hosted form is separately 0/6. |
| Current anonymous routes, bossplus | 6/6 | 6 passed on loopback. The hosted form is separately 0/6. |
| Current build challenge, invalid credential and SHA read-back | 6/6 | 3 passed per surface on loopback. Hosted perimeter evidence is separately below. |
| Disposable synthetic access fixture | 6/6 | 6 passed under the local SQL shim. |
| Focused local financial SQL | 27/27 | 27 passed in the separate focused local suite. |
| Original Round 3 historical guard suite | 0/4 | 4 missing case identities/runner. Any eventual hosted replay also requires the platform designation. |
| Current hosted perimeter/read-back checks, platform and bossplus | 0/4 per surface | 4 per surface need their respective designated Netlify project, owner visitor session and candidate deploy. |
| Current hosted route checks, platform and bossplus | 0/6 per surface | 6 per surface need their respective designated protected candidate build. |
| Original historical route suite | NOT RUN | Original manifest and home redirect trace are source gaps. |
| Fresh signed access pack | 0/2 | 2 need the designated platform project and its seeded issuer. |
| Original signed hosted assertions | 0/9 | 9 need original runner or qualified successor evidence and the designated platform host/issuer. Six cases also lack an exact definition. |

## Itemized historical and hosted remainders

GitHub fresh lookups for `8bb1ec9` and `07705e5` both returned HTTP 422
`No commit found for SHA`. Current fetched history and the owning R7
through R10 records provide no exact four guard definitions or six
unidentified signed cases. Unknown slots have no asserted test order.
The R7-3 discovery log is explicit that the origin of each slot cannot
be assigned before recovering the source. The bundle calls for a hosted
run of the set, so that hosted phase waits on the designated platform
surface. [R7-3 guard record](ROUND_7_PREVIEW_GUARDS.md)
[R7-4 signed record](ROUND_7_SIGNED_HOSTED_ASSERTIONS.md)
[R9-4 source inventory](ROUND_9_PREVIEW_HOSTED_RECORD.md)

| Historical item | R10-4 and R11-4 status | Source needed and required designation property |
| --- | --- | --- |
| Guard slot 1 of 4 | NOT RUN, 0/1 | Callable case, expected output and runner. PLATFORM PREVIEW access-gated host for eventual hosted replay. |
| Guard slot 2 of 4 | NOT RUN, 0/1 | Callable case, expected output and runner. PLATFORM PREVIEW access-gated host for eventual hosted replay. |
| Guard slot 3 of 4 | NOT RUN, 0/1 | Callable case, expected output and runner. PLATFORM PREVIEW access-gated host for eventual hosted replay. |
| Guard slot 4 of 4 | NOT RUN, 0/1 | Callable case, expected output and runner. PLATFORM PREVIEW access-gated host for eventual hosted replay. |
| Org A denial of Org B | NOT RUN, 0/1 | Original runner and signed case. The fresh SQL control ran locally. A fresh hosted check is in the platform signed pack and needs the PLATFORM PREVIEW isolated issuer and Org A/B fixture. |
| Merchant denial of guardian, household and youth rows | NOT RUN, 0/1 | Original runner and signed case. The fresh SQL control ran locally. A fresh hosted check is in the platform signed pack and needs the PLATFORM PREVIEW issuer and confirmed merchant/guardian fixture. |
| Separate proceeds, commissions, platform revenue, refunds, recognition and Wallet value | NOT RUN, 0/1 | Original signed workflow and financial fixture. The committed local SQL suite runs a rollback-only financial fixture. Hosted execution needs the PLATFORM PREVIEW isolated candidate and compatible issuer plus a reviewed synthetic hosted campaign and Wallet seed. |
| Signed inventory entry 1 of 6 | NOT RUN, 0/1 | Exact case, role, expectation, fixtures and runner. PLATFORM PREVIEW compatible issuer and signed synthetic session for eventual replay. |
| Signed inventory entry 2 of 6 | NOT RUN, 0/1 | Exact case, role, expectation, fixtures and runner. PLATFORM PREVIEW compatible issuer and signed synthetic session for eventual replay. |
| Signed inventory entry 3 of 6 | NOT RUN, 0/1 | Exact case, role, expectation, fixtures and runner. PLATFORM PREVIEW compatible issuer and signed synthetic session for eventual replay. |
| Signed inventory entry 4 of 6 | NOT RUN, 0/1 | Exact case, role, expectation, fixtures and runner. PLATFORM PREVIEW compatible issuer and signed synthetic session for eventual replay. |
| Signed inventory entry 5 of 6 | NOT RUN, 0/1 | Exact case, role, expectation, fixtures and runner. PLATFORM PREVIEW compatible issuer and signed synthetic session for eventual replay. |
| Signed inventory entry 6 of 6 | NOT RUN, 0/1 | Exact case, role, expectation, fixtures and runner. PLATFORM PREVIEW compatible issuer and signed synthetic session for eventual replay. |

The original cases are engineer-owned source remainders. The packs below
are callable for the current cases. A historical pack can be executed when
its original inventory, runner, expectations and inputs are supplied. The
verified fresh SQL behaviors and route cases establish present coverage in
their own scope.

| Hosted item | Platform preview property | Bossplus preview property |
| --- | --- | --- |
| Anonymous hosting perimeter denial | PLATFORM PREVIEW private Netlify visitor gate for the platform host | BOSSPLUS PREVIEW private Netlify visitor gate for the distinct website host |
| App missing-owner-token denial | PLATFORM PREVIEW owner visitor session and exact platform origin | BOSSPLUS PREVIEW owner visitor session and its exact origin |
| App incorrect-owner-token denial | PLATFORM PREVIEW owner visitor session and configured platform app owner gate | BOSSPLUS PREVIEW owner visitor session and separately scoped app owner gate |
| Authorized no-store build read-back | PLATFORM PREVIEW owner token and Netlify metadata for its exact candidate deploy | BOSSPLUS PREVIEW distinct owner token and Netlify metadata for its exact candidate deploy |
| `/boss-bucks-account` | PLATFORM PREVIEW private candidate host and owner visitor access | BOSSPLUS PREVIEW separate private host and owner's deployment |
| `/app/boss-bucks/discounts` | PLATFORM PREVIEW private app host, anonymous app request | BOSSPLUS PREVIEW separate private app host, anonymous app request |
| `/app/boss-bucks/deals` | PLATFORM PREVIEW private app host, anonymous app request | BOSSPLUS PREVIEW separate private app host, anonymous app request |
| `/app/boss-bucks/discounts/near-me` | PLATFORM PREVIEW private app host, anonymous app request | BOSSPLUS PREVIEW separate private app host, anonymous app request |
| `/app/boss-bucks/discounts?surface=favorites` | PLATFORM PREVIEW private app host, anonymous app request | BOSSPLUS PREVIEW separate private app host, anonymous app request |
| `/app/boss-bucks/discounts?surface=account` | PLATFORM PREVIEW private app host, anonymous app request | BOSSPLUS PREVIEW separate private app host, anonymous app request |
| Fresh signed Org A own-row and Org B denial | PLATFORM PREVIEW pinned synthetic Auth issuer and Org A/B rows | Outside the bossplus pack |
| Fresh signed merchant denial with guardian controls | PLATFORM PREVIEW pinned synthetic Auth issuer and confirmed guardian/merchant rows | Outside the bossplus pack |

## One-pass run packs

Both packs assume the relevant owner-only designation is exercised and
the authorized candidate is already published on that exact private
target. From `apps/platform`, provide `BOSS_PREVIEW_OWNER_TOKEN`,
`BOSS_PREVIEW_VISITOR_COOKIE`, `BOSS_PREVIEW_EXPECTED_COMMIT` and
`BOSS_PREVIEW_EXPECTED_DEPLOY` for the selected project via its supported
private environment. Read the expected deploy ID and commit from Netlify
and reconcile the candidate SHA with GitHub. Load only the matching
surface's credentials. Stop the ordered pack if the perimeter, app gate
or build read-back check fails. No form request is made.

Platform hosted perimeter, build read-back and known six routes.

```sh
BOSS_PREVIEW_CHECK_SURFACE=platform \
BOSS_PREVIEW_CHECK_ORIGIN=https://boss-round10-platform-preview.netlify.app \
node --import tsx scripts/verify-preview-routes.ts
```

Platform fresh signed synthetic pack, after successful platform route run.
Bind the same platform selector, Supabase URL, project ref and publishable
key listed in the platform package. Provide
`BOSS_PREVIEW_ORG_A_PASSWORD`, `BOSS_PREVIEW_GUARDIAN_PASSWORD` and
`BOSS_PREVIEW_MERCHANT_PASSWORD` for the confirmed synthetic personas.
The pack uses the committed fixture SQL's persona values and reads
only the designated backend with the Supabase SDK. [Platform designation](ROUND_11_PLATFORM_PREVIEW_DESIGNATION.md)

```sh
node --import tsx scripts/verify-preview-signed-access.ts
```

Bossplus hosted perimeter, build read-back and known six routes.

```sh
BOSS_PREVIEW_CHECK_SURFACE=bossplus \
BOSS_PREVIEW_CHECK_ORIGIN=https://boss-round10-bossplus-preview.netlify.app \
node --import tsx scripts/verify-preview-routes.ts
```

The protected bossplus preview uses a distinct owner visitor session and
token and no app Auth identities. [Bossplus designation](ROUND_11_BOSSPLUS_PREVIEW_DESIGNATION.md)

The local database commands for the two focused suites use the same pinned
offline runner invocation as the platform workflow with the focused path
added as an argument.

```sh
supabase/tests/run-local.sh --test preview/verify-round10-access-fixture.sql
supabase/tests/run-local.sh --test global_fundraising_card_economics.sql
```
