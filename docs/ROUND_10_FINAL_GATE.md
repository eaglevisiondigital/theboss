# Round 10 final gate

**GATE FAIL.** BOSS is not live and is not processing funds. Engineer-owned
historical and preview preparation gaps prevent acceptance independently of
David's pending decisions.

## Candidate and source integrity

GitHub advertised the tested consolidated candidate as
`967053f3dfc0121487c50592c0173f53787319fc` on `build/r10-6` at gate
statement preparation. The evidence-only successor on the same branch
adds this record and leaves the tested source intact. The integration
commit `5f55ffa57d5b1b03a636e8db41aa88d8cc898d00` incorporated all five
verified handoff heads without conflicts or exclusions from Round 10.

| Handoff | GitHub branch and verified SHA | Committed evidence |
| --- | --- | --- |
| R10-1 | `build/r10-1` `34efe40392ccb3cd3d4b19fc90c8c802437c6ef5` | [Round 9 verbatim gate and per-item findings](ROUND_10_R9_ESTABLISHMENT.md) and [initial build record](ROUND_10_BUILD_RECORD.md) |
| R10-2 | `build/r10-2` `f8baa509b0b174792692584e7ad11a6f54203994` | [Full app run and three unnamed historical baseline entries](ROUND_10_APP_TEST_SCOPE.md) |
| R10-3 | `build/r10-3` `2ebe721ce997678967b9f053d1683cde578ab836` | [Replay runs and original input gap](ROUND_10_SQL_REPLAY.md) and [projector decision](ROUND_10_PROJECTOR_DECISION.md) |
| R10-4 | `build/r10-4` `2e77b4894f2dd1dad610abd351636c9bb5e855af` | [Preview evidence](ROUND_10_PREVIEW_EXECUTION.md), [platform decision](ROUND_10_PLATFORM_PREVIEW_DESIGNATION.md) and [bossplus decision](ROUND_10_BOSSPLUS_PREVIEW_DESIGNATION.md) |
| R10-5 | `build/r10-5` `35e4b71f01cc7211017a1ff0a22244faca721015` | [Per-item verification and exact remainders](ROUND_10_GAP_RECONCILIATION.md) |

Git establishes all five heads as ancestors of the candidate. The initial
candidate already contained all verified Round 9 heads. Round 10 adds no
migration. R3-5's draft migration remains excluded. R3-8's website package
remains held. All newly pushed commits carry the Netlify skip marker.
GitHub advertised main at `47eb2f94a86737bae0a0dc5ecb0a083dac9a0aa4` and
PR #4's head at `bbd620f4d197cc66040d37e0eb880a02408990d7`.

## Final gate against the Round 3 record

| Check | Round 3 baseline or comparison | Round 10 result |
| --- | --- | --- |
| Typecheck | PASS | PASS, exit 0 on the final tested candidate. |
| Lint | PASS | PASS, exit 0 with zero warnings allowed. |
| Build | PASS | PASS, exit 0 and 17/17 static pages. |
| Full application suite | 756 passed | Current run 753 passed, 0 failed, 0 skipped. Historical equivalence OPEN with three unnamed entries. |
| Targeted PostgreSQL | 143 passed | PASS, 143/143. |
| Supplemental #67 | 35 passed | PASS, 35/35. |
| Current full SQL replay | 175 ordered SQL files and follow-on gates, total assertion denominator unestablished | **NOT RUN, BY DAVID DECISION PENDING** for end-to-end acceptance. The unmodified pre-decision reproduction stopped at file 9, `phase3a_security.sql:29`, after 12,882 reported passes in eight files. The original predicate emitted `FAIL unexpected public projector`. The remaining 166 files and follow-on checks await the [projector decision](ROUND_10_PROJECTOR_DECISION.md). Separate widget diagnostic 7/7. [R10-3 run](ROUND_10_SQL_REPLAY.md) |
| Historical database replay | 754 passed | **NOT RUN** at suite selection. Original manifest, runner and fixtures unavailable. No historical mismatch measured. [R10-3 run](ROUND_10_SQL_REPLAY.md) |
| Historical preview guards | 4 passed | **NOT RUN**, 0/4. Each original callable case, expectation and runner/configuration is missing. Separate new local checks PASS 8/8, plus issuer isolation. [R10-4 inventory](ROUND_10_PREVIEW_EXECUTION.md) |
| Preview route set | Six current routes in Round 8, historical manifest unavailable | PASS 6/6 fresh canonical loopback. R10-4 also passed 6/6 in each local gated mode. Historical equivalence **NOT RUN**, original manifest and home-redirect trace missing. Current hosted routes **NOT RUN, BY DAVID DECISION PENDING**, 0/6 per surface. [R10-4 routes](ROUND_10_PREVIEW_EXECUTION.md) |
| Signed hosted assertions | 9 executed and passed | **NOT RUN**, 0/9. The original runner, compatible issuer and six exact definitions are unavailable. The finance/Wallet case still needs hosted synthetic fixtures and a signed workflow. The two newly prepared checks are **NOT RUN, BY DAVID DECISION PENDING** under the [platform designation](ROUND_10_PLATFORM_PREVIEW_DESIGNATION.md) and require provisioning on that dedicated synthetic project. [R10-4 inventory](ROUND_10_PREVIEW_EXECUTION.md) |
| Hosted served-build read-back | Separate proof needed for platform and bossplus | **NOT RUN, BY DAVID DECISION PENDING**, 0/2, under the [platform designation](ROUND_10_PLATFORM_PREVIEW_DESIGNATION.md) and [bossplus designation](ROUND_10_BOSSPLUS_PREVIEW_DESIGNATION.md). R10-4 demonstrated 2/2 SHA read-backs on local protected builds. |

## Final candidate build and application evidence

The following build record supersedes R10-1's build record for the final
tested SHA. The app and canonical loopback routes ran again because R10-4
changed application configuration, authentication and proxy code relative to
R10-2 and the original R10-1 base. The final application, Supabase and
workflow trees match R10-4. The protected-preview mode results and synthetic
fixture validation therefore use R10-4's cited runs. Historical checks
without runnable source remain unexecuted.

Node `v24.22.3` and npm `11.19.1`. The build used the workflow's
format-only values, a loopback app origin and disabled telemetry. The locked
`npm ci --ignore-scripts --no-audit --no-fund` exited 0 with
`added 201 packages in 7s`.

`npm run typecheck`, `npm run lint`, then `npm run build` each exited 0.

```text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
```

```text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0

```

```text
Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Compiled successfully in 7.0s
  Finished TypeScript in 11.7s ...
✓ Generating static pages using 4 workers (17/17) in 272ms
├ ○ /boss-bucks-account
├ ƒ /preview-build
```

The unfiltered `npm test` exited 0.

```text
> @boss/platform@0.1.0 test
> node --import tsx --test tests/*.test.ts
ℹ tests 753
ℹ suites 0
ℹ pass 753
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9196.461053
```

`node --import tsx scripts/verify-preview-local.ts` exited 0.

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
```

`node --import tsx scripts/verify-preview-routes.ts` against the canonical loopback build exited 0.

```text
PASS /boss-bucks-account HTTP 200, Location absent, Account heading and account link rendered
PASS /app/boss-bucks/discounts HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts
PASS /app/boss-bucks/deals HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdeals
PASS /app/boss-bucks/discounts/near-me HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%2Fnear-me
PASS /app/boss-bucks/discounts?surface=favorites HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Dfavorites
PASS /app/boss-bucks/discounts?surface=account HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Daccount
PASS 6/6 current anonymous application route checks
```

## Final candidate PostgreSQL evidence

The targeted baseline and supplemental suites ran fresh on the final
candidate. A disposable copy of the repository CI runner selected the eight
baseline suites and supplemental #67 from the final candidate archive and
exited after those suites. The runner's synthetic bootstrap, migrations,
contract probes and assertion bodies were unchanged. The repository runner
was unchanged in Git. The isolated container used PostgreSQL 17.11 image
digest `sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f`,
a read-only source archive, no network and the unprivileged Postgres user.
The invocation exited 0. Selected runner output follows.

```text
Testing phase4b_engage_parity.sql
 passed_assertions
-------------------
                18
Testing phase4b_engage_video.sql
 passed_assertions
-------------------
                20
Testing phase5a_engage_pack_two.sql
 passed_assertions
-------------------
                11
Testing phase6b_engage_widgets.sql
 passed_assertions
-------------------
                 7
Testing phase3a_family_hub.sql
 passed_assertions |               suite
-------------------+------------------------------------
                12 | Family Hub placement and isolation
Testing phase8a_discounts_discovery.sql
 passed_assertions
-------------------
                17
Testing global_fundraising_card_economics.sql
 passed_assertions |                suite
-------------------+--------------------------------------
                27 | Synthetic fundraising card economics
Testing money_board_grouped_core.sql
 passed_assertions
-------------------
                31
Testing decision_67_quarantine.sql
 passed_assertions
-------------------
                35
Targeted PostgreSQL and Decision #67 suites completed.
Ephemeral PostgreSQL cluster removed.
```

The eight baseline rows sum to 143. Decision #67 reported 35 separately.
The sole Supabase change relative to the R10-3 tested source is the opt-in
`supabase/tests/preview/round10_access_fixtures.sql`. The unmodified current
runner has no reference to the nested fixture and discovers its SQL tests
at the top level. Its migrations, runner, type-probe files and referenced
fundraising diagnostic source compare equal. The fresh R10-3 stopping
point therefore applies to the final candidate. The targeted selection
above is a separate check and has no bearing on full-replay acceptance.

## Round closing statement

| Round 9 failure or remainder | Disposition and next requirement |
| --- | --- |
| Gate and candidate attribution | **CLOSED**. R10-1 records the verbatim R9-6 gate, verifies the six Round 9 heads, reconciles the evidence by owner and records the consolidated build. R10-5 independently verifies the Round 8 candidate explanation. This final gate names the verified tested SHA and its owning evidence. |
| Projector inventory and full current SQL replay | **OPEN, DAVID**. Decide the [exact projector inventory and coverage](ROUND_10_PROJECTOR_DECISION.md). The engineer then makes the approved assertion or schema change and runs the unmodified full workflow through its last gate. R10-3 confirms the pre-decision stopping point and one-pass invocation readiness. |
| Protected platform preview and served SHA | **OPEN, DAVID**. Decide the [separate platform preview](ROUND_10_PLATFORM_PREVIEW_DESIGNATION.md), its owner-only access, isolated Auth backend and build identity. The engineer can then provision the synthetic fixture and, when authorized, run hosted perimeter, route and served-build checks and the two prepared signed cases. |
| Protected bossplus preview and served SHA | **OPEN, DAVID**. Decide the [separate bossplus preview](ROUND_10_BOSSPLUS_PREVIEW_DESIGNATION.md). The engineer can then run the hosted perimeter, route and served-build checks on an authorized candidate deployment. |
| Three application baseline entries | **OPEN, ENGINEER**, `build/r10-2`. Obtain the Round 3 named inventory and selection, or the original named output with selection, and reconcile each of the three entries. The current run produced zero individual failures to diagnose. The attributed 90-test run also needs its original selection or command, named results and the attributed failure outputs. |
| Historical 754 database replay | **OPEN, ENGINEER**, `build/r10-3`. Obtain the original selected assertions, runnable harness and fixtures. Run the original selection on a disposable synthetic database and identify and classify any measured mismatch. |
| Four historical guards | **OPEN, ENGINEER**, `build/r10-4`. Obtain each original callable case, expected outcome and compatible runner/configuration. The current local checks have separate evidence. |
| Historical six-route equivalence | **OPEN, ENGINEER**, `build/r10-4`. Obtain the original route manifest, expected outcomes and home-redirect trace. The current route set has local evidence. |
| Nine signed hosted assertions | **OPEN, ENGINEER AND DAVID**, `build/r10-4`. Recover the original runner, compatible issuer, six missing case definitions and historical fixtures. Prepare the synthetic financial campaign and Wallet seed and signed sequence. David owns the separate platform designation and engineer execution requires the authorized synthetic target. |
| Round 9 carry verification | **OPEN**, `build/r10-5`. [R10-5](ROUND_10_GAP_RECONCILIATION.md) verifies two closed and eight open rows. Closure depends on the named input recovery, reruns and hosted decisions above. |

### Per-surface hosted state

- **Platform preview.** The last established R9-4 inspection found no
  independently protected candidate preview. The related platform pointer
  reported source `4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b`. The separate
  design-preview drop had no build or source ref. No fresh hosted pointer
  measurement was recorded in R10-4.
- **Bossplus.** The last established R9-4 pointer reported deploy
  `6ac65a86ff66630008c4f254`, build `6ac65a86ff66630008c4f252` and source
  `2956a394c6025009560ce969d75fea8e5d5f4f03` for the existing surface.
  The separate candidate preview remains unestablished. No fresh hosted
  pointer measurement was recorded in R10-4.
- No deployment, payment activation or bossplus form submission occurred
  in this round. [R10-4 hosted state](ROUND_10_PREVIEW_EXECUTION.md)

### Draft PRs

- [Draft PR #5](https://github.com/eaglevisiondigital/theboss/pull/5)
  covers the closed R10-1 evidence scope at
  `34efe40392ccb3cd3d4b19fc90c8c802437c6ef5` against `build/r9-6`.
  GitHub shows it as draft, open and unmerged. The review diff contains
  only the two R10-1 records. The title includes `[skip netlify]`.
- No cumulative candidate PR was opened because the final gate failed.
  R10-2 has three unresolved baseline entries. R10-3 has two open
  replays. R10-4 has hosted and original-source preparation remainders.
  R10-5 verifies the open rows. Those four scopes remain open and have
  no draft PRs.

The [Round 10 David record](ROUND_10_DAVID_INPUT.md), committed in
`967053f3dfc0121487c50592c0173f53787319fc`, carries the exact projector and
two preview asks and the verbatim Round 9 supply-gap record for #68–#72.
The source establishes no four-entry list or individual no-source or
no-evidence distinctions. [Round 9 David-input source](ROUND_9_DAVID_INPUT.md)
