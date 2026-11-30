# Boss Stats Round 12 · SYNTHETIC accuracy restatement

Boss Stats is a basketball development preview and a planned Boss Engage add-on. David-supplied product direction adds the manual-entry surface to the integrated Round 12 line.

## Measured pipeline and reference

The measured commit is `c597741e9607d5402ec84b9fc51b10e249308cb7`, the GitHub-verified R12-4 acceptance head, with the R12-2 manual-entry and R12-3 carry-forward work present. The Phase 1 grader and contracts retain their Round 11 contents. [Checkout and scope verification](checkout.txt)

The replay regenerated the canonical **SYNTHETIC** game `r2-full-synthetic-game` using the Round 2 renderer `801ba28d769585baf8fa7e861cad9b3d9b1cbc58` and Round 5 harness `aee5b772bdb780616edf9667f46665ae9377a134`. The SYNTHETIC clip was 79,057 bytes and matched SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. [Executed replay and material receipt](replay.txt)

The primary reference is the fixture author's committed Round 5 **SYNTHETIC** attempt ledger and scoreboard schedule, SHA-256 `afc56bac701c61c109025072b34ff7e2cd76866835b00ae64691e80898f258f6`. It predates this draft and review. The grader pairs attempts one-to-one within 500 ms by side and shot value, then checks shooter identity on matched attempts with an independently identifiable shooter. A missing draft identity on an independently identifiable attempt counts as incorrect. The canonical harness uses the fixture-specific release calibration to feed the tracker. [Pinned SYNTHETIC reference book](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/truth.json) · [Canonical harness](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r4-e2e/prepare.mjs) · [Executed grading and reference hashes](grading.txt)

## Accuracy inventory

| Inventory item | Verdict | Executed SYNTHETIC test output |
| --- | --- | --- |
| R2-1 1 | **PASS** | `✔ frozen synthetic fixture agrees with the independently authored shot and score book (2.744635ms)` |
| R2-1 2 | **PASS** | `✔ one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings (0.608515ms)` |
| R2-1 3 | **PASS** | `✔ timestamp tolerance is inclusive and matching reassigns competing candidates (0.550547ms)` |
| R2-1 4 | **PASS** | `✔ bad scope and empty observations have explicit outcomes (1.589088ms)` |
| R2-1 5 | **PASS** | `✔ requires a separate watch source and qualified stats source (2.705586ms)` |
| R2-1 6 | **PASS** | `✔ applies org, owning-team and explicit scorekeeper policy on the server (0.826587ms)` |
| R2-1 7 | **PASS** | `✔ rejects stale revisions and replays commands without a second mutation (1.568807ms)` |
| R2-1 8 | **PASS** | `✔ gates certification on attribution, coverage and exact reconciliation (2.313008ms)` |
| R2-1 9 | **PASS** | `✔ certifies the exact box score and preserves certified clip and score revisions (1.546973ms)` |
| R2-1 10 | **PASS** | `✔ checked-in UI fixture matches the server outputs (1.181538ms)` |
| Targeted grader 1 | **PASS** | `✔ grades null draft shooters as incorrect on identifiable matched attempts (0.290281ms)` |
| Targeted grader 2 | **PASS** | `✔ reports score deltas, OCR confidence, coverage, and review time (0.616017ms)` |
| Targeted grader 3 | **PASS** | `✔ shooter grading follows the closest shot pairing independently of input order and shooter IDs (0.272985ms)` |
| Targeted grader 4 | **PASS** | `✔ grades the certified run and keeps external agreement conditional on an independent reference (1.245394ms)` |

```text
SYNTHETIC integrated suite
ℹ tests 38
ℹ pass 38
ℹ fail 0
Integrated test command exit status 0
```

[Reconciled R2-1 inventory](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/inventory.md#accuracy) · [Executed SYNTHETIC test commands and output](tests.txt)

## Measured categories and pilot gates

Every measurement in these tables is **SYNTHETIC**, with the fixture author's book as the reference.

| Category | SYNTHETIC measurement |
| --- | --- |
| Attempt matching | 16/16 precision (100.0%), 16/16 recall (100.0%), F1 100.0%. 0 false positives and 0 false negatives. |
| Make matching | 12/12 precision (100.0%), 12/12 recall (100.0%), F1 100.0%. 0 false positives and 0 false negatives. |
| OCR scoreboard synchronization | 48/48 precision (100.0%), 48/48 recall (100.0%), F1 100.0%. 0 false positives and 0 false negatives. |
| Draft shooter attribution | 8/8 identifiable matched attempts correct (100.0%). The draft had 8 unattributed attempts. |
| Scoring-play coverage | 12/12 matched (100.0% recall). |
| Score reconciliation | Draft 16–4, certified 16–4, expected 16–4. Certified minus expected 0–0. |
| OCR confidence | 48 anchors, minimum 0.881630, median 0.961894, maximum 0.965570. |

| Pilot gate | Threshold | SYNTHETIC measurement | Verdict |
| --- | --- | --- | --- |
| Shot-attempt precision and recall | Both ≥95% | 100.0% precision and 100.0% recall | **PASS** |
| Shooter attribution | ≥95% on identifiable matched attempts | 8/8, 100.0% | **PASS** |
| After-review agreement | Exact team, player, and team-only v1 rows and period totals | 0 differing rows, exact period totals | **PASS** |
| Median active review | ≤300,000 ms | 50,656 ms across one agent-operated Chromium session | **PASS** |

The SYNTHETIC session logged 27 review commands and 48,000 ms of full playback. The SYNTHETIC schedule-matched diagnostic paired 48/48 draft anchors and 48/48 book anchors. The SYNTHETIC event-time diagnostic paired 4/48 draft anchors and 4/16 book anchors. Those diagnostic books use committed Round 5 certified events and either the fixture clock schedule or event-time anchors. Their distinct cadences account for the different match counts. [SYNTHETIC authored grade](synthetic-authored-grade.json) · [SYNTHETIC diagnostic grades](synthetic-scheduled-grade.json) · [SYNTHETIC event-time grade](synthetic-grade.json) · [SYNTHETIC period reconciliation](periods.txt) · [SYNTHETIC reviewer action log](reviewer-action-log.json)

```json
{"evidence":"SYNTHETIC","actions":{"correct":8,"confirm":16,"exclude":1,"add":1,"certify":1},"fullPlaybackMs":48000,"activeReviewMs":50656,"officialScore":{"home":16,"away":4}}
{"evidence":"SYNTHETIC","book":"synthetic-authored","activeReviewMs":50656,"reference":{"attempts":{"matched":16,"draftCount":16,"humanCount":16,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"makes":{"matched":12,"draftCount":12,"humanCount":12,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"scoreSync":{"matched":48,"draftCount":48,"humanCount":48,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"shooterAttribution":{"identifiableMatched":8,"correct":8,"accuracy":1},"exactAfterReview":{"exact":true,"differences":[]}}}
```

## Manual-entry provenance

**SYNTHETIC season aggregation · David-supplied product direction.** The R12-2 manual-entry fixture `synthetic-games.json` has SHA-256 `da5d35a0c9dd63f9b9942c9388fae89dfb96de5d536757ab8550d8a99a294a58`. Its proof consumed the actual certified output from this handoff's byte-identical video replay. The SYNTHETIC season contains a 16–4 `AI-confirmed` video game and the corrected 8–4 `MANUAL ENTRY` game. Its team totals were 24–8 and player `a1` contributed 8 season points. The result identifies each game's provenance and active revision. Duplicate official results for one game were rejected. The video-only accuracy gate calculations exclude all manual records. [R12-2 SYNTHETIC fixture](https://github.com/eaglevisiondigital/theboss/blob/e60dfc4404fc11a94fa2082beed7264344bb5b4e/engage/video-stats/round12-manual-entry/synthetic-games.json) · [Executed SYNTHETIC command and output](manual-entry.txt) · [SYNTHETIC aggregation and history](manual-entry-proof.json)

```bash
node engage/video-stats/round12-manual-entry/prove.mjs "$run"
```

```json
{"evidence":"SYNTHETIC","gameComposition":[{"gameId":"r2-full-synthetic-game","provenance":"AI-confirmed","revision":28},{"gameId":"synthetic-no-video-coach","provenance":"MANUAL ENTRY","revision":2}],"teamPoints":[{"teamId":"demo-home","points":24},{"teamId":"demo-away","points":8}],"playerA1":{"playerId":"a1","points":8},"duplicateRejected":"MULTIPLE_OFFICIAL_RESULTS_FOR_GAME"}
```

## Verdict

**CONFORMS-SYNTHETIC.** The Round 12 replay confirms and supersedes the Round 11 SYNTHETIC verdict on the changed integrated line. The two rounds measured the same 16/16 attempt precision, 16/16 attempt recall, 12/12 makes, 48/48 OCR anchors, 8/8 identifiable matched shooter attributions, and exact certified rows. The one-session SYNTHETIC browser median moved from 51,328 ms in Round 11 to 50,656 ms in Round 12. Both sessions included full playback. [Round 11 SYNTHETIC authored grade](https://github.com/eaglevisiondigital/theboss/blob/af4f82c6a160ab22b8c652e69eece8d3a370ac02/engage/video-stats/round11-accuracy/synthetic-authored-grade.json) · [Round 12 SYNTHETIC authored grade](synthetic-authored-grade.json)

Real accuracy stands at **0/7 real checks**. The gate is David's Calvary film, an independent human stat book, and a timed human review. All three remain outstanding. The real pilot median is **NOT MEASURED** pending the timed human review. The run grades SYNTHETIC records only. Confirmed scorekeeper taps can supply separately sourced real-game labels once those labels exist. [Calvary readiness confirmation](readiness.md)

## Reproduction

Use clean checkouts of the measured pipeline, pinned harness, and pinned renderer. The output directory must exist and the run path must be unused.

```bash
bash "$record/run.sh" "$pipeline" "$harness" "$renderer" "$results" \
  "$harness/engage/video-stats/r5-e2e/records" "$run"
```

[Reproduction driver](run.sh) · [SYNTHETIC replay](replay.txt) · [SYNTHETIC grader output](grading.txt) · [SYNTHETIC event comparison](summary.json)
