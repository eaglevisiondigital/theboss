# Boss Stats Round 11 accuracy

Boss Stats is a basketball development preview and an add-on to Boss Engage.

## Measured pipeline and reference

The measured pipeline is `3ae53b80f832578444f87eb452357e9c00895e12`, the GitHub-verified R11-4 head. Its tree carries R11-2 scorekeeper labels and R11-3 autonomous shot decisions as additions to the Phase 1 application. The original stat-book grader and Phase 1 contract files match the Round 10 closing pipeline. [Checkout and integrated diff](checkout.txt)

The replay regenerated the canonical **SYNTHETIC** game `r2-full-synthetic-game` at 79,057 bytes. Its SHA-256 matched `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. The renderer was `801ba28d769585baf8fa7e861cad9b3d9b1cbc58` and the replay harness was `aee5b772bdb780616edf9667f46665ae9377a134`. [SYNTHETIC replay and input identity](replay.txt)

The primary reference is the fixture author's committed Round 5 **SYNTHETIC** attempt ledger and scoreboard schedule. Its SHA-256 matched `afc56bac701c61c109025072b34ff7e2cd76866835b00ae64691e80898f258f6`. It predates this draft and review. The grader matches one-to-one within each team side and point value with a 500 ms shot tolerance. A missing draft shooter on an independently identified matched attempt counts as incorrect. The two diagnostic books reuse Round 5 certified events with independently generated fixture-schedule anchors or computed event-time anchors. [Primary reference](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/truth.json) · [Reference hashes and grading output](grading.txt)

## Accuracy inventory

The original ten accuracy checks and four targeted grader checks were exercised by the integrated SYNTHETIC suite. [R5-1 inventory reconciliation](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/inventory.md#accuracy) · [Test commands and output](tests.txt)

| Item | Verdict | Executed SYNTHETIC output |
| --- | --- | --- |
| R2-1 1 | PASS | `✔ frozen synthetic fixture agrees with the independently authored shot and score book (3.666915ms)` |
| R2-1 2 | PASS | `✔ one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings (0.529908ms)` |
| R2-1 3 | PASS | `✔ timestamp tolerance is inclusive and matching reassigns competing candidates (0.547415ms)` |
| R2-1 4 | PASS | `✔ bad scope and empty observations have explicit outcomes (0.661517ms)` |
| R2-1 5 | PASS | `✔ requires a separate watch source and qualified stats source (2.844075ms)` |
| R2-1 6 | PASS | `✔ applies org, owning-team and explicit scorekeeper policy on the server (1.301561ms)` |
| R2-1 7 | PASS | `✔ rejects stale revisions and replays commands without a second mutation (2.380567ms)` |
| R2-1 8 | PASS | `✔ gates certification on attribution, coverage and exact reconciliation (4.65922ms)` |
| R2-1 9 | PASS | `✔ certifies the exact box score and preserves certified clip and score revisions (2.84081ms)` |
| R2-1 10 | PASS | `✔ checked-in UI fixture matches the server outputs (2.147916ms)` |
| Targeted grader 1 | PASS | `✔ grades null draft shooters as incorrect on identifiable matched attempts (3.832014ms)` |
| Targeted grader 2 | PASS | `✔ reports score deltas, OCR confidence, coverage, and review time (0.845533ms)` |
| Targeted grader 3 | PASS | `✔ shooter grading follows the closest shot pairing independently of input order and shooter IDs (0.405861ms)` |
| Targeted grader 4 | PASS | `✔ grades the certified run and keeps external agreement conditional on an independent reference (2.600178ms)` |

```text
ℹ tests 38
ℹ pass 38
ℹ fail 0
Integrated test command exit status 0
```

## Established SYNTHETIC measurements

| Category | SYNTHETIC authored-book result |
| --- | --- |
| Draft shot attempts | 16/16 precision (100.0%), 16/16 recall (100.0%), F1 100.0%, 0 false positives, 0 false negatives |
| Draft makes | 12/12 precision (100.0%), 12/12 recall (100.0%), F1 100.0%, 0 false positives, 0 false negatives |
| OCR score sync | 48/48 precision (100.0%), 48/48 recall (100.0%), F1 100.0%, 0 false positives, 0 false negatives |
| Draft shooter attribution | 8/8 identifiable matched attempts correct (100.0%). 8 draft rows had no shooter. |
| Scoring play coverage | 12/12 matched (100.0% recall) |
| Score reconciliation | Draft 16–4, certified 16–4, expected 16–4. Certified and authored per-period totals agreed exactly. |
| OCR confidence | 48 anchors with minimum 0.881630, median 0.961894 and maximum 0.965570. |

| Pilot gate | Threshold | SYNTHETIC measurement | Verdict |
| --- | --- | --- | --- |
| Shot-attempt precision and recall | Both ≥95% | 100.0% precision and 100.0% recall | PASS |
| Draft shooter attribution | ≥95% on identifiable matched attempts | 8/8, 100.0% | PASS |
| After-review agreement | Exact certified team, player and team-only v1 rows and period totals | 0 differing rows, exact periods | PASS |
| Median active review | ≤300,000 ms (five minutes) | 51,328 ms across one agent-operated Chromium run with full playback | PASS |

The SYNTHETIC browser review logged 27 actions and 48,000 ms full playback. The real pilot median is **NOT MEASURED** pending a timed human review. [SYNTHETIC replay](replay.txt) · [SYNTHETIC grader](grading.txt) · [SYNTHETIC period reconciliation](periods.txt)

Schedule-matched SYNTHETIC diagnostic paired 48/48 draft anchors and 48/48 book anchors. [Grade](synthetic-scheduled-grade.json)
Event-time SYNTHETIC diagnostic paired 4/48 draft anchors and 4/16 book anchors. [Grade](synthetic-grade.json)

## David-supplied scope measurements

These checks run on the same integrated head through the new grading entry points. The proofs reproduce the checked-in SYNTHETIC outputs byte-for-byte. Each uses its named fixture and its own denominator. [Executed commands, hashes and compact output](new-scope.txt)

| Measurement | SYNTHETIC result | Reference |
| --- | --- | --- |
| Scorekeeper-confirmed labels | 9 labels in the layered store. Of 3 confirmed scoring labels, 3 paired with AI events and 0 remained unpaired. Score value agreed on 2/3 labeled pairs and shooter attribution agreed on 2/3. The fixture intentionally introduces one conflict of each kind. | The R11-2 scorer action and conflict script, labeled by source as `scorekeeper-confirmed`. [Fixture](../round11-scorekeeper/synthetic-game.json) · [Executed proof](scorekeeper-synthetic-proof.json) |
| AI own shot value | 6/6 agreed with the independent fixture expectations. This includes five known values and one expected abstention. | The R11-3 fixed-view frame observation sequence and independently authored value expectations. [Fixture](../round11-autonomy/synthetic-sequence.json) · [Executed proof](autonomy-synthetic-proof.json) |
| AI basket outcome and draft scoring consequence | 6/6 basket outcomes and 6/6 draft point consequences agreed with the independent fixture expectations. | The R11-3 release, referee, restart and scoreboard observations. [Executed proof](autonomy-synthetic-proof.json) |

The separate scorekeeper comparison preserves the `scorekeeper-confirmed` source. The original pilot-gate measurements above use the independently authored SYNTHETIC stat book.

## Verdict

**CONFORMS-SYNTHETIC.** The Round 11 replay confirms and supersedes the Round 10 SYNTHETIC verdict on the integrated Round 11 line. Both runs measured 16/16 attempt precision and recall, 12/12 makes, 48/48 OCR anchors, 8/8 identifiable matched shooter attributions, and exact certified rows and period totals. The one-session SYNTHETIC browser median moved from 51,294 ms in Round 10 to 51,328 ms in Round 11. Both sessions included full playback and exercised the review commands. The added grading paths are measured separately above. [Round 10 accuracy](https://github.com/eaglevisiondigital/theboss/blob/261743d774c2db12d681f0c7c467a7ee95a6846c/engage/video-stats/round10-accuracy/README.md#verdict) · [Round 11 SYNTHETIC grade](synthetic-authored-grade.json)

Real accuracy remains at **0/7 real checks** and awaits only David's Calvary film, independent human stat book and timed human review. All three remain outstanding. These numbers measure SYNTHETIC material and an agent-operated browser workflow. Future scorekeeper-confirmed taps can supply separately sourced real-game labels once they exist. [Calvary readiness reissue](readiness.md)

## Reproduction

Use clean checkouts of the measured pipeline, pinned harness and renderer. Use an existing scratch directory for `$results` and a new scratch path for `$run`.

```bash
bash "$record/run.sh" "$pipeline" "$harness" "$renderer" "$results" \
  "$harness/engage/video-stats/r5-e2e/records" "$run"
bash "$record/run-extensions.sh" "$pipeline" "$results"
```

[Canonical driver](run.sh) · [New scope driver](run-extensions.sh) · [SYNTHETIC grade](synthetic-authored-grade.json) · [SYNTHETIC action log](reviewer-action-log.json) · [SYNTHETIC event comparison](summary.json)
