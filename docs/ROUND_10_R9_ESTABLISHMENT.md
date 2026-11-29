# Round 10 source establishment and consolidation

BOSS is not live and is not processing funds.

## Verified source heads

GitHub's ref advertisement matched all six expected Round 9 heads before branching. The [final gate record](ROUND_9_FINAL_GATE.md) at the R9-6 tip identifies the tested commit as `ccab265805f8ccc3a4fee24f99b3800c03c3b87b`. Git identifies it as the direct parent of R9-6's tip and shows only the final gate document added between them. R10-1 starts from the R9-6 tip to retain that committed record.

| Handoff branch | GitHub SHA | Item record |
| --- | --- | --- |
| `build/r9-1` | `c7222154af2c62d00caaac4eaab2af39dc3e7f4f` | [Build, lineage and candidate discrepancy](ROUND_9_BUILD_RECORD.md) |
| `build/r9-2` | `5db8a9c1d37969acf8c4ff14541cc0a6b6fc7cf1` | [Application test scope](ROUND_9_APP_TEST_SCOPE.md) |
| `build/r9-3` | `5b674a5641f5a7769f57abeb8cd025c231702f4e` | [SQL and historical database replays](ROUND_9_SQL_REPLAY.md) |
| `build/r9-4` | `13f061011ae3bd52d32cd599f1167d6d99a80367` | [Preview routes, guards and hosted surfaces](ROUND_9_PREVIEW_HOSTED_RECORD.md) |
| `build/r9-5` | `79f085099fde90fb69b1a326d8e2b3d294a15a9a` | [Per-item gap reconciliation](ROUND_9_GAP_RECONCILIATION.md) |
| `build/r9-6` | `5f2e802fa6b70b10a9990f2d2cd1dac03d3cf630` | [Gate and direct targeted SQL evidence](ROUND_9_FINAL_GATE.md) and [David-input record](ROUND_9_DAVID_INPUT.md) |

All five earlier heads are ancestors of the verified R9-6 head. The resulting consolidation on `build/r10-1` therefore incorporates all six and required no merges or conflict resolutions. A scoped `git diff --exit-code c7222154..5f2e802f -- apps/platform supabase .github scripts` exited zero with empty output. The inherited R3-5 draft migration exclusion and R3-8 website HOLD remain in force. Their short object names did not resolve in the fetched repository, and no excluded object was fetched, applied or altered. The Round 8-to-Round 9 tree delta is restricted to the seven Round 9 records. GitHub advertised main at `47eb2f94a86737bae0a0dc5ecb0a083dac9a0aa4` and PR #4's head at `bbd620f4d197cc66040d37e0eb880a02408990d7` at establishment.

## Per-item findings

The source identifiers in this table resolve to the branch, full commit SHA and item record in the verified-source table above. The verbatim gate record follows below.

| Gate item | Owner evidence and disposition | Finding |
| --- | --- | --- |
| Round 8 candidate discrepancy | R9-1 establishes that `b785519a35322ba0f7ef4e8c57ea9a2a303dca8e` directly precedes the verified `build/r8-6` tip `8c8305e76728dd925a45df4a5e6b208384a757fe`. Its only delta was the gate document. The earlier push timing is attributed to the Round 8 record. | **CONFIRMED** |
| Full app scope and the three-entry baseline delta | R9-2 ran the full 70-file scope and quotes 753 passed, zero failed and zero skipped. It leaves the three baseline entries unattributed pending the Round 3 named inventory and selection or original named output. | **CONFIRMED** |
| Attributed three Round 8 and two Round 7 app failures | R9-2 cites successful full runs and finds no original failure output or test identities. The opening attribution conflicts with the owning full-run records. The separately attributed 90-test selection also remains unavailable. | **CONTRADICTED** for attributing failures to the committed full runs. The gate describes this contradiction and it agrees with R9-2. |
| Current SQL replay | R9-3 quotes the unmodified runner stopping at suite 9, `phase3a_security.sql:29`, after 12,882 reported passes and one observed inventory failure. The catalog found an extra `boss_calendar_public.engage_widget_public(uuid)` and classified it as a replay-harness artifact from a calendar-only inventory. The 166 later files and follow-on checks were not run. A separate focused widget run reported seven assertions. | **CONFIRMED** |
| Historical 754-assertion replay | R9-3 documents NOT RUN at suite selection. The historical manifest, runner, fixtures and original per-assertion evidence remain absent. No historical mismatch is named or classified. | **CONFIRMED** |
| Four historical preview guards | R9-4 identifies four blocked slots, each lacking a callable case, expected result and compatible runner configuration. Executed 0/4. | **CONFIRMED** |
| Preview route set | R9-4 quotes current anonymous loopback PASS 6/6. The Account fix returned 200 with the heading and link, and the remaining five paths returned 307 with the expected login redirect. Historical equivalence was NOT RUN at route selection because the original route manifest and outcomes were unavailable. | **CONFIRMED** |
| Signed hosted assertions | R9-4 records 0/9 executed, three known behavior descriptions and six unidentified entries. The historical issuer and evidence commits returned HTTP 422, and the protected synthetic target, runner and required fixtures remain outstanding. | **CONFIRMED** |
| Platform preview hosted proof | R9-4 records no protected candidate deploy. Its dated metadata distinguishes the production pointer at `4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b` from the separate design-preview pointer with null build and source identifiers. | **CONFIRMED** |
| Bossplus hosted proof | R9-4 joins current deploy `6ac65a86ff66630008c4f254` to build `6ac65a86ff66630008c4f252` and source `2956a394c6025009560ce969d75fea8e5d5f4f03`. It records the protected candidate preview as a separate open requirement. | **CONFIRMED** |
| Cross-round carry items | R9-5 records OPEN for the three app delta slots, the historical DB replay, four historical guards, nine signed assertions, historical 90-test attribution and per-surface hosted proof. It records CLOSED for the Round 7 build attribution. The underlying current-run evidence remains in R9-2, R9-3 and R9-4. | **CONFIRMED** |
| Build and targeted SQL | R9-1 quotes typecheck, lint and build on the R9-1 source. The R9-6 record quotes an independently run final-candidate build with 17/17 generated static pages and its own direct targeted SQL results, 143 baseline and 35 supplemental assertions. The final source trees compare equal to R9-1. | **CONFIRMED** |

The `build/r9-6` David-input file was introduced at `ccab265805f8ccc3a4fee24f99b3800c03c3b87b` and is present at the tip. It is the verbatim Round 8 file and documents a supply gap for the specific four-decision subset and per-decision distinctions.

The task displays six inline references. The bundle identifies them as `boss-money-board-mockup-1.jpg`, `boss-money-board-mockup-2.jpg`, `boss-money-board-mockup-3.jpg`, `boss-bucks-discounts-mockup.jpg`, `boss-bucks-icon.jpg` and `boss-plus-icon.jpg`. The inline transport does not expose image file metadata.

## Round 9 gate record, verbatim

# Round 9 final gate

**GATE FAIL.** BOSS is not live and is not processing funds. No pull request was opened because the candidate failed the full gate.

## Consolidation and evidence

The integrated candidate tested below is `ccab265805f8ccc3a4fee24f99b3800c03c3b87b` on `build/r9-6`. GitHub advertised that exact SHA after the candidate was pushed and before this evidence-only successor was committed. The successor adds this gate record. The tested source is unchanged.

| Handoff | GitHub branch | Verified SHA and evidence |
| --- | --- | --- |
| R9-1 | `build/r9-1` | [`c7222154af2c62d00caaac4eaab2af39dc3e7f4f`](ROUND_9_BUILD_RECORD.md) |
| R9-2 | `build/r9-2` | [`5db8a9c1d37969acf8c4ff14541cc0a6b6fc7cf1`](ROUND_9_APP_TEST_SCOPE.md) |
| R9-3 | `build/r9-3` | [`5b674a5641f5a7769f57abeb8cd025c231702f4e`](ROUND_9_SQL_REPLAY.md) |
| R9-4 | `build/r9-4` | [`13f061011ae3bd52d32cd599f1167d6d99a80367`](ROUND_9_PREVIEW_HOSTED_RECORD.md) |
| R9-5 | `build/r9-5` | [`79f085099fde90fb69b1a326d8e2b3d294a15a9a`](ROUND_9_GAP_RECONCILIATION.md) |

All five heads were verified before consolidation and are ancestors of the tested commit. `git diff --check c7222154..ccab265805f8ccc3a4fee24f99b3800c03c3b87b` passed with empty output. The only changed paths are the Round 9 records. The R3-5 draft migration remains excluded and the R3-8 website package remains held. Reused execution evidence from R9-2 through R9-4 applies to the final candidate because the `apps/platform`, `supabase`, workflow and scripts trees match the R9-1 source exactly. The application build and targeted SQL checks ran on the final tested commit.

R9-1 reconciled the historical candidate discrepancy. Round 8's record identifies the integrated code commit as the direct parent of the GitHub branch tip, which added only the final gate document. The record attributes the earlier advertisement to the initial candidate push. The current branch head supplied the Round 9 base. [R9-1 mismatch finding](ROUND_9_BUILD_RECORD.md#round-8-candidate-integrity-finding)

## Final gate against Round 3

| Check | Round 3 baseline or comparison | Final Round 9 |
| --- | --- | --- |
| Typecheck | PASS | PASS on the final tested commit. |
| Lint | PASS | PASS with zero warnings permitted on the final tested commit. |
| Build | PASS | PASS on the final tested commit, with 17/17 generated static pages. |
| Full application suite | 756 passed | 753 passed, 0 failed, 0 skipped. Three baseline entries remain unattributed. [R9-2](ROUND_9_APP_TEST_SCOPE.md) |
| Targeted PostgreSQL | 143 passed | PASS, 143/143. |
| Supplemental Decision #67 | 35 passed | PASS, 35/35. |
| Current SQL replay | Current suite total unreported, 175 ordered SQL files | FAIL at `phase3a_security.sql`, 12,882 reported passes, one observed assertion failure, and 166 later SQL files plus follow-on checks NOT RUN. [R9-3](ROUND_9_SQL_REPLAY.md#current-sql-replay-on-r9-1) |
| Historical DB replay | 754 passed | NOT RUN, blocked at suite selection by the absent historical manifest, runner and fixtures. [R9-3](ROUND_9_SQL_REPLAY.md#historical-db-replay) |
| Historical preview guards | 4 passed | NOT RUN for all four inventory slots. The callable cases, expected results and compatible runner configuration are missing. [R9-4](ROUND_9_PREVIEW_HOSTED_RECORD.md#four-historical-preview-guards) |
| Preview route set | Six Round 8 current routes | Current anonymous loopback set 6/6 passed. Historical equivalence NOT RUN at route selection. [R9-4](ROUND_9_PREVIEW_HOSTED_RECORD.md#six-anonymous-loopback-routes) |
| Signed hosted integration | 9 executed and passed | 0/9 executed. The runner and synthetic issuer are unavailable, six assertion definitions are missing, and an access-gated synthetic hosted target is required. [R9-4](ROUND_9_PREVIEW_HOSTED_RECORD.md#nine-historical-signed-hosted-assertions) |

The attachment attributes three failures to Round 8 and two to Round 7. Their owning records instead establish full runs with 753 passes, zero failures and zero skips. R9-2 reproduced that count. The original claimed failure outputs, identities and the attributed partial 90-test selection remain unavailable. The verified delta is three fewer passes than the Round 3 baseline, with the identity and disposition of each entry unresolved. [R9-2 test reconciliation](ROUND_9_APP_TEST_SCOPE.md) · [R9-5 per-item reconciliation](ROUND_9_GAP_RECONCILIATION.md)

## Final candidate build evidence

These runs supersede the R9-1 build record for the tested final candidate only. Node `v24.22.3`, npm `11.19.1`, locked dependency installation, the workflow's format-only variables, loopback origin, telemetry disabled and umask 022.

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
✓ Compiled successfully in 8.2s
  Finished TypeScript in 12.2s ...
✓ Generating static pages using 4 workers (17/17) in 266ms
├ ○ /boss-bucks-account
```

## Final candidate targeted SQL evidence

The repository runner copied to a disposable snapshot kept its PostgreSQL bootstrap, migration replay, contract probes and assertion bodies. The wrapper selected only the eight targeted baseline suites and Decision #67. It ran in the CI-pinned PostgreSQL 17.11 container, digest `sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f`, as the unprivileged Postgres user with a read-only source snapshot, no network and an ephemeral cluster. The targeted invocation exited 0. The unmodified broader run and its failing projector assertion are recorded separately in R9-3.

The command's reported `passed_assertions` values were:

| Suite | Reported passes |
| --- | ---: |
| `phase4b_engage_parity.sql` | 18 |
| `phase4b_engage_video.sql` | 20 |
| `phase5a_engage_pack_two.sql` | 11 |
| `phase6b_engage_widgets.sql` | 7 |
| `phase3a_family_hub.sql` | 12 |
| `phase8a_discounts_discovery.sql` | 17 |
| `global_fundraising_card_economics.sql` | 27 |
| `money_board_grouped_core.sql` | 31 |
| **Targeted total** | **143** |
| `decision_67_quarantine.sql` | 35 |

```text
Ephemeral PostgreSQL cluster removed.
```

## Round closing statement

| Round 8 gate failure | Round 9 disposition and next requirement |
| --- | --- |
| 1. Candidate SHA mismatch | **CLOSED.** Git establishes that the named historical code commit directly precedes the evidence-only verified Round 8 tip, which supplied the Round 9 base. The test commit and final evidence tip on the Round 9 branch are separately identifiable. [R9-1](ROUND_9_BUILD_RECORD.md) |
| 2. Application suite short of the 756 baseline | **OPEN** on `build/r9-2`. Obtain the named Round 3 inventory and its selection or original runner output. Supply the original evidence of attributed failures if those runs are to be diagnosed. [R9-2](ROUND_9_APP_TEST_SCOPE.md) |
| 3. Current SQL replay failure and missing historical replay | **OPEN** on `build/r9-3`. David must confirm the exact projector inventory and coverage and authorize the corresponding security-suite or schema change. Rerun the full SQL replay after that ruling and change. Recover the historical DB manifest, runner and fixtures to execute the separate 754-assertion replay. [R9-3](ROUND_9_SQL_REPLAY.md) |
| 4. Preview guards, preview route set and signed hosted execution | **OPEN** on `build/r9-4`. The current loopback route set passed 6/6. Supply the historical route manifest and expected outcomes, all four guard cases and compatible configuration, the complete signed assertion inventory and original runner, the compatible synthetic issuer and the protected target described below. [R9-4](ROUND_9_PREVIEW_HOSTED_RECORD.md) |
| 5. Round 8 remainder reconciliation | **OPEN** on `build/r9-5`. The build attribution finding is established. Recover the attributed 90-test selection, the three-test named delta, historical DB replay inputs, guard definitions, signed assertions and hosted verification inputs as itemized. [R9-5](ROUND_9_GAP_RECONCILIATION.md) |

### Hosted surfaces

- **Platform preview.** No protected platform preview deploy or candidate SHA could be verified. The production platform pointer reported build `6acb788162318600085314a0` and source `4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b`. The design-preview pointer reported a null build ID and null commit ref. **DAVID STEP:** Designate an access-gated nonproduction platform preview, bind an isolated synthetic backend with an app-compatible issuer, and provide a candidate deploy mechanism that records the exact served Git SHA. [R9-4](ROUND_9_PREVIEW_HOSTED_RECORD.md#hosted-surfaces)
- **bossplus.** The current published pointer still reports build `6ac65a86ff66630008c4f252` and source `2956a394c6025009560ce969d75fea8e5d5f4f03`, matching the stale state documented at Round 7 and verified at Round 8. **DAVID STEP:** Designate a protected, separately scoped bossplus candidate preview with the nested platform pipeline so it can serve and report the exact candidate SHA. A change to the primary pointer would publish to the public website and requires David's separate authorization. [R9-4](ROUND_9_PREVIEW_HOSTED_RECORD.md#hosted-surfaces)

### David-input provenance

The [Round 9 David-input record](ROUND_9_DAVID_INPUT.md) reproduces the Round 8 file verbatim. GitHub-verified `build/r8-6` head `8c8305e76728dd925a45df4a5e6b208384a757fe` contains the source introduced at [`4eaed4c483577704f56dd30b0a39b0b31fc1150d`](https://github.com/eaglevisiondigital/theboss/blob/4eaed4c483577704f56dd30b0a39b0b31fc1150d/docs/ROUND_8_DAVID_INPUT.md). The source records that the four-entry subset and its per-decision distinctions require David to supply them. The Round 9 copy preserves that supply gap and the exact shared text.

GitHub advertised main at `47eb2f94a86737bae0a0dc5ecb0a083dac9a0aa4` and PR #4's head at `bbd620f4d197cc66040d37e0eb880a02408990d7` during final verification.
