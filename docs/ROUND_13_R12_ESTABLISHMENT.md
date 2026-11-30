# Round 13 establishment of the Round 12 gate

BOSS is not live and is not processing funds.

## GitHub source and consolidation

GitHub advertised these six refs before branching. Each of the first five
heads returned exit 0 from `git merge-base --is-ancestor` against
`c4dabf65a2d00c369108c2d422bce9c85c655153`. The gate identifies its tested
consolidation as `3a3b4a16ec8053644f93969543bc139b5a795bd1`, the direct parent
of the advertised evidence tip. The tip's diff adds exactly the Round 12
gate and David record. The application, Supabase and workflow trees returned
an empty diff between the two commits. The Round 13 consolidated source is
the Round 12 tip, with all five Round 12 heads already present.
[Round 12 gate][gate] · [Round 13 build evidence](ROUND_13_BUILD_RECORD.md)

| Verified GitHub branch | Exact head | Owning evidence |
| --- | --- | --- |
| `build/r12-1` | `196ecd92ce57acc1cb2388f95dca3337bcb1ae28` | [Round 11 and decisions establishment][establish] · [Single build record][prior-build] |
| `build/r12-2` | `d2990f4a60c6f6eca0973115ae94ffdcd4a25ece` | [Application scope][app] |
| `build/r12-3` | `084cdaae788219cfbe8014a24ec2d7ffb62bc22e` | [Projector and replay][sql] · [Widget package][widget] |
| `build/r12-4` | `dcfc75474454c60a38b1d41ab42bf1ac2939fe28` | [Preview execution][preview] · [Platform package][platform] · [Bossplus package][bossplus] |
| `build/r12-5` | `41ac3e6c90e336c848330dfbba0c1c3fcae3e6bd` | [Per-item closing table][gaps] |
| `build/r12-6` | `c4dabf65a2d00c369108c2d422bce9c85c655153` | [Final gate][gate] · [Issued David list][david] |

The two preparation tips listed below are outside the ancestry, verified
by exit 1 from `git merge-base --is-ancestor` for each.
The history and tree received no changes for the excluded R3-5 draft
migration `4b26194` or the held R3-8 package `60095ba`.
Neither object was present in the fetched advertised history. The Round 12
gate confirms their dispositions. No R12 head required a new merge.
[Round 12 exclusions][gate]

GitHub advertised `main` at `47eb2f94a86737bae0a0dc5ecb0a083dac9a0aa4`
and PR #4 at `bbd620f4d197cc66040d37e0eb880a02408990d7`.
GitHub describes [draft PR #5][pr5] as open and unmerged, with two changed records
and head `34efe40392ccb3cd3d4b19fc90c8c802437c6ef5`. It describes
[draft PR #6][pr6] as open and unmerged from `build/r12-1` into `build/r11-6`,
with two changed records and head `196ecd92ce57acc1cb2388f95dca3337bcb1ae28`.

## Six historical evidence gaps

The committed R12-6 statement gives a six-gap count and itemizes the
failures across its comparison and closing tables. It supplies no standalone
enumeration. The labels quoted below are the gate's exact row labels. The
historical qualifier describes the failed portion of a row that also records
passing current coverage. Each state comes from its own handoff record.

| R12-6 row label | Owning evidence and Round 12 disposition | Finding and Round 13 path |
| --- | --- | --- |
| Full application scope | R12-2 recorded 753 / 0 / 0 across 70 files, and First, Second and Third as unidentified and undisposed against 756. Requires the original named inventory and exact selection, or per-test results and selection. [R12-2][app] | **CONFIRMED**, OPEN. R13-2 reconciles and reruns. |
| Historical database replay | R12-3 recorded NOT RUN against 754. The original selection or equivalent manifest, runnable invocation and synthetic fixtures are missing. [R12-3][sql] | **CONFIRMED**, OPEN. R13-3 owns evidence recovery and replay. |
| Historical preview guards | R12-4 recorded 0/4; the four original callable case definitions, expected responses and compatible runner/configuration are missing. [R12-4][preview] | **CONFIRMED**, OPEN. R13-4 owns the case inputs and platform execution. |
| Preview route set | R12-4 recorded 6/6 current routes per surface locally. Historical equivalence was NOT RUN. The original route manifest, exact expected responses and home-redirect trace with listener identity are missing. [R12-4][preview] | **CONFIRMED**, OPEN for historical equivalence. R13-4 owns the route evidence and protected execution. |
| Historical signed hosted assertions | R12-4 recorded 0/9. The original signed runner or qualified successor evidence, six exact case definitions and fixture roles and outcomes, and exact signed financial workflow and reviewed synthetic seed are missing. [R12-4][preview] | **CONFIRMED**, OPEN. R13-4 owns the case inputs and platform execution. |
| Other remainders | R12-5 verified configured scope and recorded the original 90-test invocation or exact selection and named output for both attributed failures as missing. [R12-5][gaps] | **CONFIRMED**, OPEN for historical 90-test attribution. R13-5 owns reconciliation and the original invocation or selection and named results. |

The owning record identifies R12-3's fresh default SQL replay as the
substantive nonpass: exit 3 at `phase3a_security.sql:29` after 12,882 reported
passes, on `FAIL unexpected public projector`. The R12-6 statement lists the
current replay under the separate projector decision and gives the six
historical failures as its basis for GATE FAIL. The attached finish summary's
48/48 shorthand has no matching aggregate invocation or result in the Round 12
branch records. The committed R12-6 command output and its own item counts
govern. [R12-3 fresh candidate replay][sql] · [R12-6][gate]

## Four Round 12 execution states

The attached Round 13 charter establishes all four decisions as made by
David on November 29, 2026, at 8:44 p.m. CST. The committed Round 12
records describe them as pending while also documenting their actual
execution state. The table preserves the verified execution facts and
uses the charter as the source for the decisions.

| Decision | Round 12 execution | Owning Round 13 handoff |
| --- | --- | --- |
| Projector preparations on the approval-lands path | **GIVEN BUT NOT EXECUTED**. The approval-lands and alternative preparation refs are outside `build/r12-6` ancestry. R12-3 records focus counts of 40/40 and 4/4 respectively, and 74 and 45 in separate R12 disposable overlays. The tested candidate kept its original security file, and its fresh replay stopped on that inventory assertion. [R12-1 mapping][establish] · [R12-3 branch and candidate evidence][sql] · [R12-6 issued list][david] | R13-3 |
| Calendar/Engage widget signatures and RPC wrappers, approval-lands path | **GIVEN BUT NOT EXECUTED**. R12-3 maps both outcomes to the same two excluded preparation refs and explicitly records the package's implementation and post-decision execution as NOT RUN. The already-integrated widget definitions and the 7/7 focused widget run are current source and evidence; the separately approved exact inventory and coverage change set remained outside. [Widget package][widget] · [R12-6 issued list][david] | R13-3 |
| Platform preview, owner-only | **GIVEN BUT NOT EXECUTED**. Package and run pack present on `build/r12-4` at `dcfc75474454c60a38b1d41ab42bf1ac2939fe28`; hosted perimeter 0/4, hosted routes 0/6, and signed synthetic pack 0/2. The named owner-only project was absent in the recorded inventory. [R12-4 execution][preview] · [Platform package][platform] | R13-4 |
| Bossplus preview, owner-only | **GIVEN BUT NOT EXECUTED**. Separate package and run pack present on `build/r12-4` at `dcfc75474454c60a38b1d41ab42bf1ac2939fe28`; hosted perimeter 0/4 and hosted routes 0/6. The named owner-only project was absent in the recorded inventory. [R12-4 execution][preview] · [Bossplus package][bossplus] | R13-4 |

The `build/r11-3-approval-lands` preparation at `042308b9b98a87955ce5cac63c171dee57c87c10` verifies the
two exact schema signatures, both RPC wrappers, exact privilege and runtime
modes, and synthetic projection-contract coverage. Its focused run passed
40/40 and its historical full run stopped on 11 missing indexes at
`phase3a_security.sql:81` after 138 migrations and 12,882 reported passes.
The `build/r11-3-approval-denied-or-absent` alternative at
`05c297aef5693a8cc41da894711adc50753de383` withdraws the Engage helper and RPC, disables
three website embeds and preserves the existing calendar projection. Its
four withdrawal checks passed and its historical full run stopped on the
same missing indexes at `phase3a_security.sql:29` after 139 migrations and
12,886 reported passes. The R12-3 index migration independently closed that
catalog finding. [Approval preparation][approve] · [Alternative][deny] · [R12-3][sql]

## Decisions #68–#72

Each of #68, #69, #70, #71 and #72 closed **PROVEN ABSENT** in the named
source search in `build/r12-1` at `196ecd92ce57acc1cb2388f95dca3337bcb1ae28`. R12-6's
issued list confirms those five separate dispositions in `build/r12-6` at
`c4dabf65a2d00c369108c2d422bce9c85c655153`. No entry was left in NEITHER state.
R12-1 reconciles the five per-entry results with the older unattributed
four-entry count as distinct claims. The original four numbers, their
specific causes and the fifth historical disposition remain unestablished.
Exact decision text and that attribution evidence remain with David.
[R12-1 dispositions and search by source][establish] · [R12-6 supply list][david]

The R12-1 search and per-entry supply wording follow verbatim.

~~~~~~~~markdown
### Search record

Each source below was fetched at the verified GitHub SHA and read in the stated order. For every number (`68` through `72`), the search looked for a literal `#NUMBER` or `Decision NUMBER` / `Decision #NUMBER` token, number-range mentions, and textual evidence of a subject or attributable mapping. The search also inspected occurrences of `subset`, `no source`, `no evidence`, `numbered entry`, `attributable assertion`, `exact decision text` and `Prompt 5` in context. The source gives no per-entry subject terms for a more targeted subject query. In the final source, a review of the phase headings and the bare numbers as well as the mapping queries found only unrelated references among the bare numeric hits.

The cells report where the respective number was located and what it returned. A range mention or supply-gap row contains no decision text or governing content.

| Order and source at verified branch | #68 | #69 | #70 | #71 | #72 | Subject, mapping and cause search |
| --- | --- | --- | --- | --- | --- | --- |
| 1. `build/r10-6` `36dccb2c0a92862d8420c6bf577e8338ff8d1387`, [`docs/ROUND_10_DAVID_INPUT.md`][r10-david] | Range, lines 23, 38 | Within same range only | Within same range only | Within same range only | Range, lines 23, 38 | Lines 38–48 give the shared supply gap and explicitly request the subset and specific causes. Zero subjects or mappings. |
| 2. `build/r9-6` `5f2e802fa6b70b10a9990f2d2cd1dac03d3cf630`, [`docs/ROUND_9_DAVID_INPUT.md`][r9-david] | Range, line 5 | Within same range only | Within same range only | Within same range only | Range, line 5 | Lines 5–15 repeat the shared cause and request. Zero subjects or mappings. |
| 3. `build/r8-6` `8c8305e76728dd925a45df4a5e6b208384a757fe`, [`docs/ROUND_8_DAVID_INPUT.md`][r8-david] | Range, line 5 | Within same range only | Within same range only | Within same range only | Range, line 5 | Lines 5–15 match source 2 byte for byte. Git blob for both is `c0d4d5ee3354d8cd79d1be45b3bad21d876b579c`. Zero subjects or mappings. |
| 4. `build/r7-6-david-input` `2d4d019ab70d2d7f7b757debf678483087ad3e5e`, [`docs/ROUND_7_DAVID_INPUT.md`][r7-david] | Supply gap, lines 11–12 | Supply gap, lines 14–15 | Supply gap, lines 17–18 | Supply gap, lines 20–21 | Supply gap, lines 23–24 | Lines 5–9 say the subset and individual causes require supply. Each numbered entry gives the shared cause. Zero subjects or mappings. |
| 5. `build/r6-1-decisions-remainder` `f298790febf1516b8307495a726eecc6a284d926`, [`docs/ROUND_6_DECISIONS_68_72_REMAINDER.md`][r6-david] | Supply gap, lines 11, 31–32 | Supply gap, lines 12, 34–35 | Supply gap, lines 13, 37–38 | Supply gap, lines 14, 40–41 | Supply gap, lines 15, 43–44 | Lines 7–17 and 27–44 give identical causes and no fifth disposition. Zero subjects or mappings. The linked R5-4 reconstruction likewise records zero attributable requirements for each entry. [R5-4 reconstruction][r5-david] |
| 6. `build/boss-platform-v1` `f9bbeef7273074f68aa9270dff1bb276a1f95a22`, [`docs/DECISIONS.md`][decisions] | No decision-ID hit | No decision-ID hit | No decision-ID hit | No decision-ID hit | No decision-ID hit | The 1,387-line document uses phase and dated implementation headings. Context hits concern unrelated scope or acceptance limitations. Zero numbered entries, subjects attributable to these numbers, or governing mappings. |

### Disposition

**#68, #69, #70, #71 and #72 are each PROVEN ABSENT in the named sources.** This finding is limited to decision text or attributable governing content in the six searched records. The fifth historical disposition remains unverified. Establishing that the named chain lacks content for all five numbers required no derivation. The following supply items retain the governing record's wording and state the verified subject gap for each number.

**#68. Subject unavailable in the searched records.**

exact decision text needed from David.

**#69. Subject unavailable in the searched records.**

exact decision text needed from David.

**#70. Subject unavailable in the searched records.**

exact decision text needed from David.

**#71. Subject unavailable in the searched records.**

exact decision text needed from David.

**#72. Subject unavailable in the searched records.**

exact decision text needed from David.
~~~~~~~~

## App scope carried from R12-2

The three rows remain without identified historical subjects or dispositions.
Round 12 established equality of the named R11 and R12 pass sets and preserved
the historical baseline at 756. R13-2 owns the reconciliation.
[R12-2 reconciliation and quoted output][app]

~~~~~~~~markdown
| Baseline entry | Round 12 finding | Evidence required to close |
| --- | --- | --- |
| First | Historical file and test name unidentified. | Recover the original Round 3 named inventory and selection, or original per-test runner output and its exact selection. Match the entry to the current inventory and record its disposition. |
| Second | Historical file and test name unidentified. | Match the second unresolved entry using the same original runner evidence and record its disposition. |
| Third | Historical file and test name unidentified. | Match the third unresolved entry using the same original runner evidence and record its disposition. |
~~~~~~~~

## Candidate projector and replay evidence carried from R12-3

R12-3 classified this as **REPLAY-HARNESS ARTIFACT**, with the recorded
cause “calendar-only projector inventory predates intentional Engage widget
publication.” The expected unexpected-function set was `{}`, observed
`{boss_calendar_public.engage_widget_public(uuid)}`. That helper projects
explicitly published, unrevoked schedule, standings and registration widgets
for active organizations from `boss_private.engage_widgets` and the limited
source relations described in the package. The separate `public` schema
contains the invoker wrapper. The source assertion at line 23 reports its
exception at line 29. [R12-3 diagnosis and index catalog][sql]

~~~~~~~~sql
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='boss_calendar_public' AND p.proname<>'read_schedule') THEN RAISE EXCEPTION 'FAIL unexpected public projector';END IF;v_passed:=v_passed+1;
~~~~~~~~

The R12-3 catalog probe reported the following on the indexed candidate.

~~~~~~~~text
Testing phase3a_projector_index_catalog.sql
psql:/workspace/supabase/tests/phase3a_projector_index_catalog.sql:16: NOTICE:  unexpected_projectors: {boss_calendar_public.engage_widget_public(uuid)}
 passed_assertions
-------------------
                 1
(1 row)

 relation | constraint_name | column_name
----------+-----------------+-------------
(0 rows)

Focused SQL test passed: phase3a_projector_index_catalog.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
~~~~~~~~

The fresh R12-3 candidate SQL command retained the default selection of
175 SQL files. It applied 139 migrations and reported 12,882 passes from eight
files before exit 3 at the ninth file. The remaining 166 files and subsequent
checks were unrun, and the full assertion denominator was unestablished.
Synthetic diagnostic and preparation overlays were separate. The
754-assertion historical replay closed **NOT RUN** at suite selection. The
matrix records the missing original selection or equivalent manifest,
runnable invocation and synthetic fixture set, with no measured mismatch.
[R12-3 candidate and historical replay][sql]

The projector package on `build/r11-3` at
`5ee569af619997aaca9d3a44ca4fa76d3e245595` meets all five form elements.
It inventories the four exact signatures and intended exposures, cites each
implementation, defines checkable coverage, specifies the outcomes of both
decisions, and records hosted exposure as unverified with a way to establish
it. The separate widget package on `build/r12-3` maps the approved helper
and RPC signatures and coverage to the same two preparations. Its exact
historical approval ask is included in the verbatim issued record below.
The projector and widget decisions are **DECIDED**.
[Projector package][projector] · [Widget package][widget]

## Designation packages and execution carried from R12-4

Both designations are **MADE**, owner-only. The separately committed packages
on `build/r12-4` name their hosts, private perimeter, separate synthetic
configurations, exact build recording and one-pass packs. Their historical
one-line asks appear verbatim in the issued record below. The owning
execution table and itemized hosted checks are preserved.
[Platform package][platform] · [Bossplus package][bossplus] · [R12-4 itemized runs][preview]

~~~~~~~~markdown
| Set | Executed / total | Evidence and remainder |
| --- | --- | --- |
| Current application gates (platform and bossplus) | 4/4 per surface | Harness-local results carried from R11-4. [Individual gate output][r11-local] |
| Additional isolation controls | 2/2 | Harness-local results carried from R11-4. [Issuer and runtime-selection output][r11-local] |
| Local build challenge, invalid credential and exact SHA | 3/3 per surface | Fresh loopback proof of two auth denials and exact SHA read-back. |
| Known six routes | 6/6 per surface | Fresh loopback pack. Account returned 200 and five protected routes returned their expected 307 redirects. |
| Synthetic SQL access fixture | 6/6 | R11-4 local SQL output proves all nine active persona mappings and the required synthetic access controls. [Run][r11-local] |
| Synthetic financial SQL | 27/27 | R11-4 local rollback-only output verifies the known separate accounting behavior. [Run][r11-local] |
| Original four guards | 0/4 | NOT RUN. Four engineer-owned callable case, expected output and runner gaps. The eventual hosted stage also needs the PLATFORM PREVIEW perimeter and served SHA. [Historical discovery][r11-history] |
| Original six-route manifest | NOT RUN | Engineer-owned manifest and expected outcomes are absent. The original home redirect also lacks a response trace and listener identity. [R8-3 source and local resolution][r8-routes] |
| Original signed hosted assertions | 0/9 | NOT RUN. Nine engineer-owned case/runner or fixture gaps detailed below. The eventual hosted stage separately needs the PLATFORM PREVIEW supported synthetic issuer. [Historical discovery][r11-history] |
| Current hosted perimeter and served SHA | 0/4 per surface | Four designation-dependent checks per surface. See the itemized table. |
| Current hosted routes | 0/6 per surface | Six designation-dependent checks per surface. See the itemized table. |
| Current signed synthetic platform pack | 0/2 | Two designation-dependent checks. See the itemized table. |
~~~~~~~~

The related platform deploy `6acb788162318600085314a2` recorded
`4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b`; the separate design drop
`6ac966a0db28a6fe94bf4eed` supplied no source SHA. The designated platform
preview should serve the exact protected candidate with a dedicated synthetic
Auth issuer and build record. Bossplus's existing pointer
`6ac65a86ff66630008c4f254` recorded `2956a394c6025009560ce969d75fea8e5d5f4f03`.
Its distinct designated preview should serve the exact protected candidate
through the nested pipeline on its own synthetic backend. The existing
pointer stays in place. [R12-4 surface metadata][preview]

## R12-5 closing table as recorded

R12-5's 11 rows contain three closed and eight open entries. The
source supplies the reference definitions used within this quotation.
[R12-5 per-item record and citations][gaps]

~~~~~~~~markdown
| Item | State | Evidence, exact remainder and owner |
| --- | --- | --- |
| 1a. Three application baseline entries | **OPEN, ENGINEER** | R12-2 owns obtaining the original Round 3 named inventory and exact selection, or original named runner output with its selection, so each of the three currently unidentified entries can be matched and assigned a disposition. [R11-2][r11-app] [R12-2][r12-app] |
| 1b. Historical 754-assertion DB replay and mismatch | **OPEN, NOT RUN, ENGINEER** | R12-3 owns recovery of the 754-assertion selection or equivalent manifest, runnable historical invocation and synthetic fixtures, then running that suite and classifying any measured mismatch. No historical mismatch was measured. The current replay and focused checks remain separate. [R11-3][r11-sql] [R12-3][r12-sql] |
| 1c. Four historical preview guards | **OPEN, NOT RUN, ENGINEER**, 0/4 | R12-4 owns recovery of four original callable case definitions and expectations and their compatible runner/configuration. Their eventual hosted execution also needs David's PLATFORM PREVIEW designation for the access-gated candidate host and valid owner visitor session. Current local and hosted pack checks have separate evidence. [R11-4][r11-preview] [R12-4][r12-preview] [Platform package][r12-platform] |
| 1d. Nine historical signed hosted assertions | **OPEN, NOT RUN, ENGINEER**, 0/9 | R12-4 owns obtaining the historical signed runner or qualified successor evidence, six unidentified cases and their role/expectation/fixture definitions, and the exact signed financial workflow and reviewed synthetic campaign and Wallet seed. Their eventual hosted replay also needs David's PLATFORM PREVIEW designation for the isolated candidate host, compatible managed issuer and signed synthetic sessions. The separate current 0/2 pack is **NOT RUN, BY DAVID DECISION PENDING** under the platform package. [R11-4][r11-preview] [R12-4][r12-preview] [Platform package][r12-platform] |
| 2a. Single R11-1 build record | **CLOSED** | R11-1's own build record at the pinned branch and SHA names its tested source and quotes exit zero for typecheck, lint, and build with 17/17 static pages. [R11-1][r11-build] |
| 2b. Attributed 90-test scope | **OPEN, ENGINEER** for historical attribution | R12-5 verified the configured full scope. To attribute the separate historical run, obtain the original command or exact selection and named runner output, including both failure identities and results. The Round 7 owning records only support the configured 753-pass runs. [R7-1][r7-app] [R7-5][r7-gate] [R8-2][r8-app] [R12-2][r12-app] |
| 2c. 753 versus 756 accounting | **OPEN, ENGINEER** for historical equivalence | The fresh configured R12-2 run reported 753 tests, 753 passes, 0 failures, and 0 skipped across 70 files, with zero passed names exclusive to either R11 or R12. The historical baseline remains 756. The three-entry named comparison still needs the original input in 1a. R12-2 owns the reconciliation. [R11-2][r11-app] [R12-2][r12-app] |
| 3a. Protected platform preview and candidate served build | **OPEN, NOT RUN, BY DAVID DECISION PENDING** | David owns the PLATFORM PREVIEW designation providing the separate owner-only host, compatible isolated synthetic issuer and exact candidate deployment read-back. Current hosted perimeter/SHA 0/4, known routes 0/6, and signed pack 0/2. The historical route suite has the separate R12-4 **ENGINEER** gap of its original route manifest, expectations, and home-redirect trace. [R11-4][r11-preview] [R12-4][r12-preview] [Platform package][r12-platform] |
| 3b. Protected bossplus preview and candidate served build | **OPEN, NOT RUN, BY DAVID DECISION PENDING** | David owns the BOSSPLUS PREVIEW designation providing the separate owner-only host, valid visitor session and exact candidate deploy read-back. Current hosted perimeter/SHA 0/4 and known routes 0/6. Existing source is `2956a394c6025009560ce969d75fea8e5d5f4f03`. [R11-4][r11-preview] [R12-4][r12-preview] [Bossplus package][r12-bossplus] |
| 4. Round 8 tested commit and branch tip | **CLOSED** | R9-1's committed account stands, confirmed in both successor verification records. [R9-1][r9-build] [R10-5][r10-remainders] [R11-5][r11-remainders] |
| 5. Draft PR #5 and Round 11 head inventory | **CLOSED** | GitHub lists the two R10-1 records in draft #5 and no Round 11 draft PRs. R12-1 includes all six Round 11 handoff heads. The two separate preparation heads are verified, excluded, and have no draft PR. [Draft #5][pr5] [Changed files][pr5-files] [PR inventory][prs] [R12-1][r12-establishment] [R12-3][r12-sql] |

The 11-row table has three closed rows and eight open rows. R12-3 also
closed the separate index-coverage finding above.
~~~~~~~~

## Named absences and record integrity

- **ABSENT FROM RETRIEVABLE SOURCES**: standalone Round 12 task record
  `6b0cea3a`. Search of the supplied workspace paths and Round 12 documents
  found no record file. GitHub commit and issue searches for the identifier
  returned empty sets. The committed Round 12 gate and David records provide
  their own primary testimony. The task finish itself was unavailable for
  direct inspection.
- **ABSENT FROM THE COMMITTED STATEMENT**: a separately named six-row
  inventory and committed output that establishes the finish shorthand
  48/48 as a single result. The exact owning evidence and gate labels are
  reproduced above. [R12-6 gate][gate]
- **ABSENT FROM THE NAMED HISTORICAL SOURCES**: decision text or attributable
  governing content for #68–#72, historic four-number attribution and
  fifth disposition, the three app test identities and exact selection,
  the 754-assertion replay inputs, the four historical guards, exact
  historical route manifest and redirect trace, the nine historical signed
  assertions' runnable inputs, and original 90-test selection and two
  attributed named failure results. The exact inputs and Round 13 owners
  are in the rows above. [Decisions][establish] · [Scope][app] · [Replay][sql] · [Preview][preview] · [Independent verification][gaps]

## Round 12 final gate, verbatim

Source is `docs/ROUND_12_FINAL_GATE.md` on `build/r12-6` at `c4dabf65a2d00c369108c2d422bce9c85c655153`.
The excerpt is the complete file and preserves the Round 12 decision and
execution wording. The current decisions and their verified execution
states are stated above. [Committed final gate][gate]

~~~~~~~~markdown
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
~~~~~~~~

## Round 12 David list as issued, verbatim

Source is `docs/ROUND_12_DAVID_INPUT.md` on `build/r12-6` at `c4dabf65a2d00c369108c2d422bce9c85c655153`.
This is the historical issued wording. The four decisions' current
establishment appears above. [Committed David list][david]

~~~~~~~~markdown
# Round 12 David record

BOSS is not live and is not processing funds.

## Projector approval

> Approve the calendar schedule and Engage widget signatures and their two RPC wrappers as the exact public projection inventory at the coverage specified below, including anonymous publication of the listed registration discovery fields, so `build/r11-3-approval-lands` can apply the exact inventory and coverage assertions, or withhold approval and use `build/r11-3-approval-denied-or-absent` to withdraw the Engage helper and RPC, disable all three website embed kinds, and retain the existing calendar schedule projection.

Standing package carried from `build/r11-3` at `5ee569af619997aaca9d3a44ca4fa76d3e245595`, as verified by [R12-3][r12-replay]. [Projector decision package, `docs/ROUND_11_PROJECTOR_DECISION.md`][projector]

## Widget signatures and RPC wrappers approval

> Approve the Engage widget helper and RPC wrapper alongside the calendar schedule helper and RPC wrapper, with the payload limits and anonymous registration discovery fields specified in the Round 11 projector package, or withhold approval to withdraw the Engage helper and RPC wrapper and disable the schedule, standings and registration website embeds while retaining the calendar schedule projection.

R12-3 gives the widget and wrapper portion of the Round 11 combined ask its own package for decision. [Widget decision package, `docs/ROUND_12_WIDGET_SIGNATURES_DECISION.md` on `build/r12-3` at `084cdaae788219cfbe8014a24ec2d7ffb62bc22e`][widget]

Both approval sections refer to the same two verified preparations.

| Outcome | GitHub branch and exact head | Effect |
| --- | --- | --- |
| Approval lands | `build/r11-3-approval-lands` at `042308b9b98a87955ce5cac63c171dee57c87c10` | Exact calendar and Engage inventory and coverage checks. [Approval preparation][approval] |
| Approval denied or absent | `build/r11-3-approval-denied-or-absent` at `05c297aef5693a8cc41da894711adc50753de383` | Engage helper and wrapper withdrawal, three website embed kinds disabled, existing calendar schedule projection retained. [Withdrawal preparation][withdrawal] |

## Platform preview designation

> Designate boss-round10-platform-preview.netlify.app as the owner-only platform preview for Round 12, bind a dedicated synthetic Supabase project and its Auth issuer, and require the candidate SHA and Netlify deploy ID to be recorded and read back.

[Platform preview designation package, `docs/ROUND_12_PLATFORM_PREVIEW_DESIGNATION.md` on `build/r12-4` at `dcfc75474454c60a38b1d41ab42bf1ac2939fe28`][platform]

## Bossplus preview designation

> Designate boss-round10-bossplus-preview.netlify.app as the separate owner-only bossplus preview for Round 12, use the nested platform build with its own synthetic Supabase project, and retain the existing bossplus pointer at 2956a394.

[Bossplus preview designation package, `docs/ROUND_12_BOSSPLUS_PREVIEW_DESIGNATION.md` on `build/r12-4` at `dcfc75474454c60a38b1d41ab42bf1ac2939fe28`][bossplus]

## Decisions #68–#72

R12-1 carries each entry as **PROVEN ABSENT** in the named sources, with its subject and exact text unavailable. Its source record distinguishes this five-entry result from the unestablished original Round 10 four-entry attribution. [Verified source search and dispositions on `build/r12-1` at `196ecd92ce57acc1cb2388f95dca3337bcb1ae28`][r12-decisions]

**#68. Subject unavailable in the searched records.**

exact decision text needed from David.

**#69. Subject unavailable in the searched records.**

exact decision text needed from David.

**#70. Subject unavailable in the searched records.**

exact decision text needed from David.

**#71. Subject unavailable in the searched records.**

exact decision text needed from David.

**#72. Subject unavailable in the searched records.**

exact decision text needed from David.

Decision #75, held by David, untouched.

## Reconciliation with the issued Round 11 list

| Round 11 entry | Round 12 disposition |
| --- | --- |
| Projector approval | Carried with the same package, exact ask and two preparation refs. [Projector package][projector] |
| Calendar and Engage widget signatures and wrappers within the projector ask | Carried and itemized as the separate widget package above. The corresponding scope already appeared in the issued projector ask. [Issued ask][r11-david] [R12-3 package][widget] |
| Platform preview designation | Carried and refreshed for Round 12 in the standing package above. [Platform package][platform] |
| Bossplus preview designation | Carried and refreshed for Round 12 in the standing package above. [Bossplus package][bossplus] |
| #68, #69, #70, #71 and #72 | All five carried individually with their exact supply wording and the named record of absence. [R12-1 source record][r12-decisions] |
| Standing held entry | Carried in the line above. [Issued list][r11-david] |

Every issued item is represented above. The five text items and the original Round 10 attribution question remain as recorded. The current separate widget package is the sole newly itemized approval section. [Round 11 issued David list at `ebd6ae41512972e51f7f6fc175786a36e4e314f5`][r11-david] [R12-1 verbatim establishment][r12-issued] [R12-3 widget package][widget]

[r11-david]: https://github.com/eaglevisiondigital/theboss/blob/ebd6ae41512972e51f7f6fc175786a36e4e314f5/docs/ROUND_11_DAVID_INPUT.md
[r12-decisions]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_R11_ESTABLISHMENT.md#L59
[r12-issued]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_R11_ESTABLISHMENT.md#L233
[projector]: https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_PROJECTOR_DECISION.md
[approval]: https://github.com/eaglevisiondigital/theboss/blob/042308b9b98a87955ce5cac63c171dee57c87c10/docs/ROUND_11_PROJECTOR_APPROVAL_PREPARATION.md
[withdrawal]: https://github.com/eaglevisiondigital/theboss/blob/05c297aef5693a8cc41da894711adc50753de383/docs/ROUND_11_PROJECTOR_WITHDRAWAL_PREPARATION.md
[r12-replay]: https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_SQL_REPLAY.md
[widget]: https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_WIDGET_SIGNATURES_DECISION.md
[platform]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PLATFORM_PREVIEW_DESIGNATION.md
[bossplus]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_BOSSPLUS_PREVIEW_DESIGNATION.md
~~~~~~~~

[gate]: https://github.com/eaglevisiondigital/theboss/blob/c4dabf65a2d00c369108c2d422bce9c85c655153/docs/ROUND_12_FINAL_GATE.md
[david]: https://github.com/eaglevisiondigital/theboss/blob/c4dabf65a2d00c369108c2d422bce9c85c655153/docs/ROUND_12_DAVID_INPUT.md
[establish]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_R11_ESTABLISHMENT.md
[prior-build]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_BUILD_RECORD.md
[app]: https://github.com/eaglevisiondigital/theboss/blob/d2990f4a60c6f6eca0973115ae94ffdcd4a25ece/docs/ROUND_12_APP_TEST_SCOPE.md
[sql]: https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_SQL_REPLAY.md
[widget]: https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_WIDGET_SIGNATURES_DECISION.md
[preview]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PREVIEW_EXECUTION.md
[platform]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PLATFORM_PREVIEW_DESIGNATION.md
[bossplus]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_BOSSPLUS_PREVIEW_DESIGNATION.md
[gaps]: https://github.com/eaglevisiondigital/theboss/blob/41ac3e6c90e336c848330dfbba0c1c3fcae3e6bd/docs/ROUND_12_GAP_RECONCILIATION.md
[projector]: https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_PROJECTOR_DECISION.md
[approve]: https://github.com/eaglevisiondigital/theboss/blob/042308b9b98a87955ce5cac63c171dee57c87c10/docs/ROUND_11_PROJECTOR_APPROVAL_PREPARATION.md
[deny]: https://github.com/eaglevisiondigital/theboss/blob/05c297aef5693a8cc41da894711adc50753de383/docs/ROUND_11_PROJECTOR_WITHDRAWAL_PREPARATION.md
[pr5]: https://github.com/eaglevisiondigital/theboss/pull/5
[pr6]: https://github.com/eaglevisiondigital/theboss/pull/6
