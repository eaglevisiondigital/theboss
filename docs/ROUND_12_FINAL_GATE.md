# Round 12 final gate

BOSS is not live and is not processing funds.

**GATE FAIL**

Six engineer-owned historical evidence gaps prevent Round 3 equivalence. The separate projector and preview decisions remain with David. The evidence table and round closing statement itemize these outcomes.

## Tested consolidation

GitHub advertised `3a3b4a16ec8053644f93969543bc139b5a795bd1` as `refs/heads/build/r12-6` when this statement was prepared. The fresh commands below ran on that commit. The subsequent evidence commit adds this gate and the David record under `docs/`. The application, migrations, tests and workflow inputs are identical. [Tested GitHub commit][tested]

The octopus merge incorporated all five verified handoff heads without conflicts. Git verified each branch head as an ancestor of the tested commit.

| Handoff | Verified GitHub head | Owning evidence |
| --- | --- | --- |
| `build/r12-1` | `196ecd92ce57acc1cb2388f95dca3337bcb1ae28` | [Round 11 gate and item evidence][r12-establish] · [Decisions #68–#72][r12-decisions] · [Build record][r12-build] |
| `build/r12-2` | `d2990f4a60c6f6eca0973115ae94ffdcd4a25ece` | [Full application run and historical accounting][r12-app] |
| `build/r12-3` | `084cdaae788219cfbe8014a24ec2d7ffb62bc22e` | [SQL replay, preparations, index verification and historical DB source search][r12-sql] · [Widget decision package][widget] |
| `build/r12-4` | `dcfc75474454c60a38b1d41ab42bf1ac2939fe28` | [Per-item preview runs and hosted metadata][r12-preview] · [Platform designation][platform] · [Bossplus designation][bossplus] |
| `build/r12-5` | `41ac3e6c90e336c848330dfbba0c1c3fcae3e6bd` | [Independent closing table and PR inventory][r12-gaps] |

Git separately verified both Round 11 preparations outside the consolidation ancestry. The historical focused results were 40/40 on `build/r11-3-approval-lands` at `042308b9b98a87955ce5cac63c171dee57c87c10` and 4/4 on `build/r11-3-approval-denied-or-absent` at `05c297aef5693a8cc41da894711adc50753de383`. The preparations remain pending David's decision. The R3-5 draft migration `4b26194` is excluded and R3-8 website package `60095ba` stays held. [Approval preparation][approve] · [Withdrawal preparation][withdraw] · [R12-1 lineage][r12-establish]

## Round 3 comparison

| Check | Round 3 baseline or current target | Round 12 result |
| --- | --- | --- |
| Typecheck, lint and build | All passed | Pass. All three commands exited 0 and the build generated 17/17 static pages. [Final build](#final-build-evidence) |
| Full application scope | 756 historical passes | 753 passed, 0 failed and 0 skipped across 70 files. The named pass sets match the R11 inventory. Each of the three historical entries still needs an identity and disposition. The baseline stays 756. [Full run and inventory comparison][r12-app] |
| Targeted baseline PostgreSQL | 143 | 143/143 on the final integrated source. [Final run](#final-disposable-postgresql-evidence) |
| Supplemental Decision #67 | 35 | 35/35 on the final integrated source. [Final run](#final-disposable-postgresql-evidence) |
| Focused Engage widgets | 7 current targeted assertions | 7/7 within the targeted baseline suite. [Final run](#final-disposable-postgresql-evidence) |
| Current full SQL replay | 175 files and subsequent checks. The aggregate assertion denominator is unestablished. | 139 migrations applied and 12,882 reported passes in eight files. The ninth file stopped at `phase3a_security.sql:29` on `FAIL unexpected public projector`, the calendar-only inventory assertion encountering `boss_calendar_public.engage_widget_public(uuid)`. Later 166 files and subsequent checks **NOT RUN, BY DAVID DECISION PENDING** under the standing projector package. [R12-3 exact output][r12-sql] · [Projector package][projector] |
| Historical database replay | 754 | **NOT RUN** at suite selection. Original selection or equivalent manifest, runnable invocation and synthetic fixture set remain missing. No historical mismatch was measured. [R12-3 source audit][r12-db] |
| Historical preview guards | 4 | **NOT RUN**, 0/4. Original callable cases, expected results and compatible runner/configuration are missing. Eventual hosted replay also needs the designated platform preview. [Owning table][r12-preview] · [Platform package][platform] |
| Current local preview application gates | 4 per surface | 8/8 across the two surfaces, plus 2/2 local isolation controls. R12-4 verified carried runs on the unchanged app. [Execution evidence][r12-preview] |
| Current local build challenge and read-back | 3 per surface | 3/3 per surface, including verified local read-back of the final tested SHA. [Final loopback](#final-protected-loopback-evidence) |
| Preview route set | Six current routes per surface. Original historical manifest unestablished. | 6/6 per surface in the final protected loopback run. The Account route returned 200 and the five protected app routes returned their expected 307 sign-in redirects. Historical equivalence **NOT RUN** pending the original manifest, expected responses and home-redirect trace with listener identity. [Owning source audit][r12-preview] |
| Local synthetic access and financial verification | 6 and 27 focused assertions | 6/6 in the separate access-fixture run and 27/27 in the targeted suite's financial checks. [Final disposable runs](#final-disposable-postgresql-evidence) |
| Historical signed hosted assertions | 9 | **NOT RUN**, 0/9. The original signed runner and fixture set, six exact case definitions, and exact signed financial workflow and synthetic campaign/Wallet seed remain missing. Eventual replay still needs a designated platform host and compatible issuer. [Owning table][r12-preview] · [Platform package][platform] |
| Current hosted perimeter and exact served build | 4 per surface | **NOT RUN, BY DAVID DECISION PENDING**, 0/4 each. Each designated private host supplies its own owner visitor session and exact candidate deploy record. [Platform package][platform] · [Bossplus package][bossplus] |
| Current hosted routes | 6 per surface | **NOT RUN, BY DAVID DECISION PENDING**, 0/6 each. The protected candidate must be served on each designated host. [Owning table][r12-preview] |
| Current signed platform checks | 2 | **NOT RUN, BY DAVID DECISION PENDING**, 0/2. Need the dedicated platform issuer and seeded synthetic access fixture. [Owning table][r12-preview] · [Platform package][platform] |
| Widget signatures and RPC wrappers | Approved change and subsequent verification | **NOT RUN, BY DAVID DECISION PENDING** under the separately itemized widget package. [Widget decision package][widget] |

## Final build evidence

These final build results supersede the [R12-1 build record][r12-build] for the integrated candidate. The commands ran in `apps/platform` with Node `v24.22.3`, npm `11.19.1`, umask 022, disabled telemetry and the validation workflow's format-only environment. The initial fresh-cache install stalled before producing package output. The offline retry used the populated workspace cache, exited 0 and reported the following.

```text
added 201 packages in 7s
```

`npm ci --offline --ignore-scripts --no-audit --no-fund` was the successful invocation.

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
✓ Running next.config.ts took 27ms

✓ Compiled successfully in 9.6s
  Finished TypeScript in 13.1s ...
✓ Generating static pages using 4 workers (17/17) in 285ms
  Finalizing page optimization ...
ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

## Final disposable PostgreSQL evidence

The final merge adds the R12-3 foreign-key index migration over the shared R12-1 base. The targeted suites and synthetic access fixture ran fresh because their database inputs include the migration tree. Both commands used a read-only archive of the final source, PostgreSQL 17.11 pinned at `sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f`, disabled container networking, an unprivileged database user and a private temporary cluster.

The targeted command, `bash supabase/tests/run-round12-targeted.sh`, ran a disposable copy of the current runner. The selector uses the eight historical baseline SQL files listed below and `decision_67_quarantine.sql` in the same order as the Round 11 targeted suite and exits after the selected files. The bootstrap, migration and type-contract steps and each assertion body ran without changes. The first Docker invocation returned exit 126 because the scratch archive inherited owner-only file permissions. The retry corrected the scratch archive modes and exited 0. The separate preview invocation used the unmodified runner with `--test preview/verify-round10-access-fixture.sql` in a new cluster and exited 0. [Prior targeted selection][r11-gate] · [Committed runner][runner]

### Targeted baseline and Decision #67

The run emitted 139 migration lines. The final migration and suite summaries follow.

```text
Applying 20261130032100_round12_foreign_key_indexes.sql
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

### Synthetic access fixture

The separate run also emitted 139 migration lines.

```text
Applying 20261130032100_round12_foreign_key_indexes.sql
Testing verify-round10-access-fixture.sql
 passed_assertions
-------------------
                 6
Focused SQL test passed: preview/verify-round10-access-fixture.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

The final application and validation-workflow tree compares equal to the R12-2 run. The application, Supabase and workflow tree also compares equal to R12-3's tested source `133104fe5bad1393566214b5854ad17b09ecf706`. The unfiltered application and full current SQL replay results therefore carry from those runs. R12-3 independently closed the 11 missing foreign-key index findings, with a catalog change from 11 to zero and 74/45 focused assertions using disposable overlays of the existing security suite for the prepared approval and denial outcomes. [Application output][r12-app] · [Full replay and index evidence][r12-sql]

## Final protected loopback evidence

The protected preview wrapper embeds `COMMIT_REF`, so both protected builds were exercised again on a detached checkout of the verified final source. `scripts/build-protected-preview.sh` built the two surfaces and `node --import tsx scripts/verify-preview-routes.ts` validated their responses on `127.0.0.1`, ports 39106 and 39107, with separate synthetic configuration and locally generated owner credentials. Both runs exited 0. A default-cache install attempt returned `ENOENT`. The successful retry used a writable workspace cache. The current application perimeter gate definitions and two local isolation controls carry by unchanged application inputs. [R12-4 verification][r12-preview]

### Platform

```text
Building platform preview from 3a3b4a16ec8053644f93969543bc139b5a795bd1
✓ Generating static pages using 4 workers (17/17) in 283ms
PASS platform build record owner challenge HTTP 401
PASS platform invalid app owner credential HTTP 401
PASS platform 3a3b4a16ec8053644f93969543bc139b5a795bd1 deploy local served with Cache-Control: no-store
PASS /boss-bucks-account HTTP 200, Location absent, Account heading and account link rendered
PASS /app/boss-bucks/discounts HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts
PASS /app/boss-bucks/deals HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdeals
PASS /app/boss-bucks/discounts/near-me HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%2Fnear-me
PASS /app/boss-bucks/discounts?surface=favorites HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Dfavorites
PASS /app/boss-bucks/discounts?surface=account HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Daccount
PASS 6/6 current anonymous application route checks
```

### Bossplus

```text
Building bossplus preview from 3a3b4a16ec8053644f93969543bc139b5a795bd1
✓ Generating static pages using 4 workers (17/17) in 345ms
PASS bossplus build record owner challenge HTTP 401
PASS bossplus invalid app owner credential HTTP 401
PASS bossplus 3a3b4a16ec8053644f93969543bc139b5a795bd1 deploy local served with Cache-Control: no-store
PASS /boss-bucks-account HTTP 200, Location absent, Account heading and account link rendered
PASS /app/boss-bucks/discounts HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts
PASS /app/boss-bucks/deals HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdeals
PASS /app/boss-bucks/discounts/near-me HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%2Fnear-me
PASS /app/boss-bucks/discounts?surface=favorites HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Dfavorites
PASS /app/boss-bucks/discounts?surface=account HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Daccount
PASS 6/6 current anonymous application route checks
```

## Round closing statement

| Incoming Round 11 finding | Round 12 disposition and exact next evidence |
| --- | --- |
| Gate record integrity | **CLOSED**. R12-1 reproduced the committed Round 11 gate verbatim, verified each item against its owning record and established the tested SHA and evidence tip. The standalone historical task record remains a disclosed supply gap. [Establishment and absences][r12-establish] |
| Decisions #68–#72 | **CLOSED** for the five per-entry source dispositions, each PROVEN ABSENT in the named records. **OPEN, DAVID** for exact text and for the historic four-number attribution, entry-specific causes and fifth disposition. The committed David record preserves all five supply items. [R12-1 source audit][r12-decisions] · [David record](ROUND_12_DAVID_INPUT.md) |
| Projector, SQL and historical DB replay | **CLOSED** for diagnosed candidate stop, both preparation verifications, two decision packages and the independent index finding. **OPEN, DAVID** for projector and widget decisions and the post-decision current replay. **OPEN, ENGINEER**, `build/r12-3`, for historical DB replay. Recover the exact 754-assertion selection or equivalent manifest, runnable invocation and synthetic fixtures, run the replay and classify any measured mismatch. [R12-3 replay][r12-sql] · [Projector package][projector] · [Widget package][widget] |
| Preview and signed execution | **CLOSED** for the current local guards, routes and refreshed designation packages. **OPEN, ENGINEER**, `build/r12-4`, for the four original callable guards, exact expectations and runner/configuration, the original route manifest, expectations and home-redirect trace with listener identity, and the nine original signed cases' original runner or qualified successor evidence, six unidentified roles/expectations/fixtures, and exact signed financial workflow and synthetic seed. **OPEN, DAVID** for both independent owner-only designations providing hosted perimeter and exact served SHA, and for the platform's isolated compatible issuer. [Per-item run packs][r12-preview] · [Platform package][platform] · [Bossplus package][bossplus] |
| Application scope | **CLOSED** for configured collection and current outcomes. **OPEN, ENGINEER**, `build/r12-2`, for named historical equivalence. Recover the original named selection and inventory or named results to match and classify the three arithmetic entries. [App scope][r12-app] |
| Other remainders | **CLOSED** for the prior build record, Round 8 head attribution and draft PR #5 inventory, plus the independent FK coverage finding. **OPEN, ENGINEER**, `build/r12-5`, for the exact original 90-test command or selection and both attributed failures' identities and named results. The other open rows follow their owners above. [Independent three-closed, eight-open table][r12-gaps] |

The engineer-owned gaps above determine the verdict. The post-decision current SQL replay and the two designated hosted verification packs are named pending items with committed packages. [Complete David record](ROUND_12_DAVID_INPUT.md)

### Hosted surface read-back

| Surface | Verified read-only metadata | Pending verification |
| --- | --- | --- |
| Platform | Related deploy `6acb788162318600085314a2` records source `4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b`. The separate design drop `6ac966a0db28a6fe94bf4eed` has no source SHA. | Protected candidate on the designated platform host, with isolated synthetic Auth and exact candidate SHA/deploy ID read-back. [Platform package][platform] |
| Bossplus | Existing pointer `6ac65a86ff66630008c4f254` records source `2956a394c6025009560ce969d75fea8e5d5f4f03`. | Protected candidate on the separate designated bossplus preview through the nested pipeline. The existing pointer serves the recorded SHA. [Bossplus package][bossplus] |

Both proposed owner-only preview projects were absent from the connected Netlify project list. [R12-4 metadata evidence][r12-preview]

### Draft PR disposition

No candidate draft PR under GATE FAIL. The R12-1 records scope meets its owning acceptance with both committed records, five allowed decision dispositions, confirmed per-item evidence and named discrepancies and absences. Its historical standalone task and attribution supply gaps remain in the record.

| Scope | Disposition |
| --- | --- |
| `build/r12-1` | Verified [draft PR #6](https://github.com/eaglevisiondigital/theboss/pull/6), open and unmerged against `build/r11-6` at `ebd6ae41512972e51f7f6fc175786a36e4e314f5`. The two changed files are `docs/ROUND_12_BUILD_RECORD.md` and `docs/ROUND_12_R11_ESTABLISHMENT.md`. [Owning record][r12-establish] |
| `build/r12-2` | No scope draft. Historical app entry identities and selection remain open. [Scope][r12-app] |
| `build/r12-3` | No scope draft. The historical 754-assertion replay lacks its original machinery. [Replay][r12-sql] |
| Both excluded R11-3 preparations | No scope draft. Both await David's decision. [Approval][approve] · [Withdrawal][withdraw] |
| `build/r12-4` | No scope draft. Original preview guard, route and signed-hosted inputs remain open. [Preview evidence][r12-preview] |
| `build/r12-5` | No scope draft. Original 90-test attribution and other verified owner remainders remain open. [Per-item table][r12-gaps] |
| `build/r12-6` | No candidate draft. This branch carries the integrated source and Round 12 gate and David records. [Tested commit][tested] |

GitHub independently confirmed [draft PR #5](https://github.com/eaglevisiondigital/theboss/pull/5) remains open and unmerged at `34efe40392ccb3cd3d4b19fc90c8c802437c6ef5`, with the two R10-1 records. Main and PR #4 resolve to `47eb2f94a86737bae0a0dc5ecb0a083dac9a0aa4` and `bbd620f4d197cc66040d37e0eb880a02408990d7`.

[tested]: https://github.com/eaglevisiondigital/theboss/commit/3a3b4a16ec8053644f93969543bc139b5a795bd1
[runner]: https://github.com/eaglevisiondigital/theboss/blob/3a3b4a16ec8053644f93969543bc139b5a795bd1/supabase/tests/run-local.sh
[r11-gate]: https://github.com/eaglevisiondigital/theboss/blob/ebd6ae41512972e51f7f6fc175786a36e4e314f5/docs/ROUND_11_FINAL_GATE.md#final-targeted-postgresql-and-decision-67-evidence
[r12-establish]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_R11_ESTABLISHMENT.md
[r12-decisions]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_R11_ESTABLISHMENT.md#decisions-6872
[r12-build]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_BUILD_RECORD.md
[r12-app]: https://github.com/eaglevisiondigital/theboss/blob/d2990f4a60c6f6eca0973115ae94ffdcd4a25ece/docs/ROUND_12_APP_TEST_SCOPE.md
[r12-sql]: https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_SQL_REPLAY.md
[r12-db]: https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_SQL_REPLAY.md#historical-754-assertion-db-replay
[r12-preview]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PREVIEW_EXECUTION.md
[r12-gaps]: https://github.com/eaglevisiondigital/theboss/blob/41ac3e6c90e336c848330dfbba0c1c3fcae3e6bd/docs/ROUND_12_GAP_RECONCILIATION.md#closing-table
[projector]: https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_PROJECTOR_DECISION.md
[widget]: https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_WIDGET_SIGNATURES_DECISION.md
[platform]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PLATFORM_PREVIEW_DESIGNATION.md
[bossplus]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_BOSSPLUS_PREVIEW_DESIGNATION.md
[approve]: https://github.com/eaglevisiondigital/theboss/blob/042308b9b98a87955ce5cac63c171dee57c87c10/docs/ROUND_11_PROJECTOR_APPROVAL_PREPARATION.md
[withdraw]: https://github.com/eaglevisiondigital/theboss/blob/05c297aef5693a8cc41da894711adc50753de383/docs/ROUND_11_PROJECTOR_WITHDRAWAL_PREPARATION.md
