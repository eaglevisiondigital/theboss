# Boss Stats Round 7 accuracy

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Measured line and fixture

The measured pipeline is `29b963865050d9533e018866eed8de6592311155`,
verified on GitHub before use. The Round 7 autopsy, Shots, Review and
acceptance branches were verified before the measurement. The frozen
validators, box-score implementation and Phase 1 fixtures match
`bbd620f4d197cc66040d37e0eb880a02408990d7`. The review service matches the
Round 6 integrated service. [Remote receipt and source checks](checkout.txt)

The replay pinned the Round 5 harness to
`aee5b772bdb780616edf9667f46665ae9377a134` and the Round 2 renderer to
`801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. It verified the regenerated
SYNTHETIC video against the archived SHA-256
`deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`.
The replay exercises ingest, draft and full segment review in Chromium,
with scoped scorekeeper commands. The canonical replay includes the
fixture-specific optical calibration and release evidence. It measures
identifiable attribution under that setup. [Executed replay and material hash](replay.txt)

The primary grading book contains the attempts and scoreboard schedule
authored for the SYNTHETIC fixture before Round 7. Its exact committed
source is the Round 5 closing record's `truth.json`. A second comparison
uses the same schedule and the archived Round 5 certified event ledger, so
it can be compared directly with the Round 6 accuracy handoff. The
event-time diagnostic uses the same archived certified events and computes
anchors at their event times. Pairing uses 500 ms shot and anchor
tolerances and 1,000 ms clock tolerance. Shot matching pairs by timestamp,
side and value first, then grades player ID on identifiable matched
attempts. [Archived SYNTHETIC truth](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/truth.json) · [Executed grading commands and reference hashes](grading.txt)

## Accuracy inventory

The ten original R2-1 titles were reconciled by R5-1. The four subsequent
targeted grader tests cover null shooters, diagnostic reporting,
closest-pair attribution, and independent-reference handling. The command
runs all component and review-preview tests.
[Original inventory](https://github.com/eaglevisiondigital/theboss/blob/d47586b0443406fd74eeb4b8e86c7b54636c1996/engage/video-stats/round2-verification/accuracy.md) · [Reconciled inventory](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/inventory.md#accuracy) · [Executed tests](tests.txt)

| Test inventory | Result and stdout |
| --- | --- |
| R2-1 1 | PASS · `✔ frozen synthetic fixture agrees with the independently authored shot and score book (2.622339ms)` |
| R2-1 2 | PASS · `✔ one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings (0.45131ms)` |
| R2-1 3 | PASS · `✔ timestamp tolerance is inclusive and matching reassigns competing candidates (0.43135ms)` |
| R2-1 4 | PASS · `✔ bad scope and empty observations have explicit outcomes (1.589584ms)` |
| R2-1 5 | PASS · `✔ requires a separate watch source and qualified stats source (3.230175ms)` |
| R2-1 6 | PASS · `✔ applies org, owning-team and explicit scorekeeper policy on the server (1.123743ms)` |
| R2-1 7 | PASS · `✔ rejects stale revisions and replays commands without a second mutation (2.431311ms)` |
| R2-1 8 | PASS · `✔ gates certification on attribution, coverage and exact reconciliation (1.648532ms)` |
| R2-1 9 | PASS · `✔ certifies the exact box score and preserves certified clip and score revisions (3.983919ms)` |
| R2-1 10 | PASS · `✔ checked-in UI fixture matches the server outputs (1.907372ms)` |
| Targeted grader 1 | PASS · `✔ grades null draft shooters as incorrect on identifiable matched attempts (0.354444ms)` |
| Targeted grader 2 | PASS · `✔ reports score deltas, OCR confidence, coverage, and review time (0.671711ms)` |
| Targeted grader 3 | PASS · `✔ shooter grading follows the closest shot pairing independently of input order and shooter IDs (0.460003ms)` |
| Targeted grader 4 | PASS · `✔ grades the certified run and keeps external agreement conditional on an independent reference (1.659128ms)` |

The integrated command exited zero with `ℹ tests 38`, `ℹ pass 38`, and `ℹ fail 0`.

## SYNTHETIC category results and pilot gates

| Category | SYNTHETIC authored-book measurement |
| --- | --- |
| Draft attempts | 16/16 precision, 16/16 recall, 100% F1. Zero false positives or false negatives. |
| Draft makes | 12/12 precision, 12/12 recall, 100% F1. Zero false positives or false negatives. |
| Score sync | 48/48 precision, 48/48 recall, 100% F1. Zero false positives or false negatives. |
| Certified scoring by period | Four exact SYNTHETIC period comparisons, each 4–1. |

| Pilot gate | Threshold | SYNTHETIC measurement | Result |
| --- | --- | --- | --- |
| Draft attempt precision and recall | At least 95% for both | 100% precision and recall | PASS |
| Draft shooter attribution on identifiable matched attempts | At least 95% correct | 8/8 correct, 100%. The other eight matched book attempts have null shooter IDs. | PASS |
| Agreement after review | Exact certified v1 team, player and team-only box-score rows | Zero differing rows | PASS |
| Median active review time | At most 300,000 ms | 51,298 ms (51.298 s) for the one SYNTHETIC agent-operated Chromium pass | PASS |

The SYNTHETIC browser pass played the full 48-second clip and logged 16
confirms, 8 corrections, 1 exclusion, 1 add and 1 certification. SYNTHETIC
draft and final scores were both 16–4.

The timed observation is active browser replay with prescribed fixture
review actions. It includes full video playback. The pilot median active
human review time is **NOT MEASURED**, pending David's Calvary evidence.
[Browser transcript](replay.txt) · [SYNTHETIC authored grade](synthetic-authored-grade.json) · [SYNTHETIC schedule-matched grade](synthetic-scheduled-grade.json) · [SYNTHETIC event-time grade](synthetic-grade.json) · [SYNTHETIC period comparison](periods.txt)

## Verdict and real evidence gate

**CONFORMS-SYNTHETIC.** This confirms and supersedes the Round 6 verdict
for the new integrated line. All ten reconciled original inventory items
and four targeted grader checks passed. All four SYNTHETIC gates were
measured and passed. The direct schedule-matched comparison reproduced
the Round 6 SYNTHETIC scores for attempts (16/16 precision and recall),
makes (12/12 precision and recall), scheduled score sync (48/48 precision
and recall), identifiable shooter attribution (8/8) and exact agreement
(zero differing rows). The event-time SYNTHETIC diagnostic again matched
4 of 48 draft anchors and 4 of 16 comparison anchors on the two different
sampling schedules. The SYNTHETIC browser median moved from 51.331 s in
R6-3 to 51.298 s. Each median reflects a single browser replay.

The bundle cites Round 6 as 24/24 SYNTHETIC and 0/7 real. The Round 6
accuracy record individually lists the ten reconciled original inventory
items, reports four SYNTHETIC pilot gates and includes the executed
integrated suite. It provides no itemization of a separate 24-check
tally. This record uses the reconciled inventory and separately reports
the gates. The real proof remains at the carry-in 0/7 real checks. It
depends only on David's Calvary film, independent stat book, and timed
human review. All three remain outstanding. The measurements describe
SYNTHETIC material. [Round 6 authority](https://github.com/eaglevisiondigital/theboss/blob/1ea13c1482c19869ff7dbcd9105487b1dfadb55d/engage/video-stats/round6-accuracy/README.md) · [Readiness confirmation](readiness.md)

## Reproduction

Use clean worktrees pinned to the three exact heads above and a new output
directory. This invocation wrote the transcripts and grade files linked
above.

```bash
records=/workspace/work/r7-accuracy-records
bash "$records/run.sh" /workspace/work/r7-accuracy-pipeline \
  /workspace/work/r7-accuracy-harness /workspace/work/r7-accuracy-renderer "$records" \
  /workspace/work/r7-accuracy-harness/engage/video-stats/r5-e2e/records \
  /workspace/work/r7-accuracy-run
```
