# Boss Stats Round 6 synthetic accuracy

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Carry-in records

R5-1 reconciled the ten original R2-1 Accuracy items against the R3-2 targeted and integrated transcripts and the published R4-1 inventory. Four original titles remain in the targeted suite. Six shared titles are covered by the integrated suite. Four additional targeted tests exercise null-shooter grading, diagnostic reporting, closest-pair shooter grading and independent-reference handling. R5-1 reported all ten original items **PASS** and zero unreconciled entries. R5-4 independently reported all ten **PASS** on its integrated line. Both records name every original item. [R2-1 Accuracy inventory](https://github.com/eaglevisiondigital/theboss/blob/d47586b0443406fd74eeb4b8e86c7b54636c1996/engage/video-stats/round2-verification/accuracy.md) · [R5-1 reconciliation](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/inventory.md#accuracy) · [R5-4 accuracy record](../round5-accuracy/README.md)

R5-4 used an earlier certified snapshot and the fixture-authored scoreboard schedule. Its per-gate table reads as follows. [R5-4 measured gate table](../round5-accuracy/README.md#synthetic-category-agreement-and-gates)

| Pilot gate | Threshold | SYNTHETIC measurement | Verdict for this fixture |
| --- | --- | --- | --- |
| Draft attempt precision and recall | At least 95% for each | 16/16 precision and 16/16 recall, both 100% | PASS |
| Draft shooter attribution on identifiable matched attempts | At least 95% | 8/8 correct, 100%. The eight other matched book rows have null shooter IDs. | PASS |
| Exact agreement after review | Exact box-score rows | Zero differing team, player or team-only rows. All four period totals matched as well. | PASS |
| Median active review time | At most 300,000 ms | 51,276 ms (51.276 s) for the single agent-operated Chromium session including full playback. The SYNTHETIC median is the observed session value. | PASS for the timed SYNTHETIC session |

R5-4 explicitly marked **pilot median active human review time NOT MEASURED**. It requires timed human scorekeeper sessions on the real material. The R5-4 event-time diagnostic returned SYNTHETIC score synchronization of 4/48 precision and 4/16 recall when comparing different sampling schedules. [R5-4 schedule-matched report](../round5-accuracy/scheduled-book-grade.json) · [R5-4 event-time report](../round5-accuracy/event-time-book-grade.json)

## Integrated checkout and measurement

The tested Round 6 head is `115d169e1b3d151dd1a78eea8a7c162777942056`. Its base is the Round 5 closing run's remote-verified pipeline head `55727aba184a2da2c428c218579ed5e8f6051aa3`. The R6-1 and R6-2 branch heads were verified on GitHub before their commits were cherry-picked linearly. The frozen contract validators and box-score implementation match `bbd620f4d197cc66040d37e0eb880a02408990d7`. [Remote and integration transcript](integration.txt)

| Source | GitHub source commit | Applied commit |
| --- | --- | --- |
| R6-1 shot possession through brief occlusion | `4b8f6b4` | `404ee19` |
| R6-1 acceptance record | `6d06416` | `7973aab` |
| R6-2 scorekeeper draft display | `60d5291` | `c653fcb` |
| R6-2 conformance record | `ac40467` | `115d169` |

The renderer was pinned to `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. The SYNTHETIC video retains the archived SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. The replay uses the R5-6 harness and archived calibration, including fixture-specific release evidence. A Chromium session on the loopback review host plays the full clip, then seeks to events and submits scoped reviewer commands. [Executed replay commands and output](replay.txt)

The grading reference uses the committed R5-6 certified event ledger and box score at `aee5b772bdb780616edf9667f46665ae9377a134`. R6-5's refresh follows R6-3 and its branch had no remote head at measurement. The scheduled comparison uses the R5-6 fixture-authored anchor timestamps and verifies their scope and period-end totals against the same certified ledger. The event-time comparison uses timestamps inferred from the certified ledger, creating a different sample schedule. The shot grader first pairs attempts by court side, point value and timestamp. It counts shooter identity only after pairing and only where the reference identifies a shooter. [R5-6 closing run](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/run-record.md) · [R5-6 synthetic reference inputs](https://github.com/eaglevisiondigital/theboss/tree/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records)

## Original Accuracy inventory on the integrated line

The integrated invocation used the full component and review preview test globs. The table maps each of the ten original titles to its observed test output. [Executed tests](tests.txt)

| # | Original R2-1 title | R6 disposition and test output |
| ---: | --- | --- |
| 1 | frozen synthetic fixture agrees with the independently authored shot and score book | **PASS** · `✔ frozen synthetic fixture agrees with the independently authored shot and score book (5.066804ms)` |
| 2 | one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings | **PASS** · `✔ one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings (1.001952ms)` |
| 3 | timestamp tolerance is inclusive and matching reassigns competing candidates | **PASS** · `✔ timestamp tolerance is inclusive and matching reassigns competing candidates (1.081912ms)` |
| 4 | bad scope and empty observations have explicit outcomes | **PASS** · `✔ bad scope and empty observations have explicit outcomes (1.122903ms)` |
| 5 | requires a separate watch source and qualified stats source | **PASS** · `✔ requires a separate watch source and qualified stats source (2.427793ms)` |
| 6 | applies org, owning-team and explicit scorekeeper policy on the server | **PASS** · `✔ applies org, owning-team and explicit scorekeeper policy on the server (0.784573ms)` |
| 7 | rejects stale revisions and replays commands without a second mutation | **PASS** · `✔ rejects stale revisions and replays commands without a second mutation (1.414494ms)` |
| 8 | gates certification on attribution, coverage and exact reconciliation | **PASS** · `✔ gates certification on attribution, coverage and exact reconciliation (2.127168ms)` |
| 9 | certifies the exact box score and preserves certified clip and score revisions | **PASS** · `✔ certifies the exact box score and preserves certified clip and score revisions (1.826866ms)` |
| 10 | checked-in UI fixture matches the server outputs | **PASS** · `✔ checked-in UI fixture matches the server outputs (1.678101ms)` |

## Category agreement and pilot gates

| Category | SYNTHETIC measurement |
| --- | --- |
| Draft attempts | 16/16 precision (100.00%), 16/16 recall (100.00%), 100.00% F1. 0 false positives and 0 false negatives. |
| Draft makes | 12/12 precision (100.00%), 12/12 recall (100.00%), 100.00% F1. 0 false positives and 0 false negatives. |
| Score sync, fixture-authored scheduled anchors | 48/48 precision (100.00%), 48/48 recall (100.00%), 100.00% F1. 0 false positives and 0 false negatives. |
| Score sync, certified event-time anchors | 4/48 precision (8.33%), 4/16 recall (25.00%), 12.50% F1. 44 false positives and 12 false negatives. |

| Pilot gate | Threshold | SYNTHETIC measurement | Result |
| --- | --- | --- | --- |
| Shot-attempt precision and recall | At least 95% each | 100.00% precision and 100.00% recall | PASS |
| Shooter attribution on identifiable matched attempts | At least 95% | 8/8 correct (100.00%) | PASS |
| Agreement after review | Exact team, player and team-only box-score rows | 0 differing rows | PASS |
| Median active review time | At most 300,000 ms | 51,331 ms (51.331 s) median across one agent-operated Chromium review, including full playback | PASS |

[Executed grading commands and metric output](grading.txt) · [Scheduled score-sync report](synthetic-scheduled-grade.json) · [Event-time score-sync report](synthetic-grade.json)

The attempt, make, score-sync and shooter results use 500 ms shot and anchor tolerances and a 1,000 ms clock tolerance. The eight SYNTHETIC matched attempts whose R5-6 book rows have no player ID are outside the shooter gate denominator. The certified and reference scoring totals matched in every period, each SYNTHETIC 4–1. [Executed period-score comparison and book hashes](periods.txt)

The integrated command exited zero with `ℹ tests 38`, `ℹ pass 38` and `ℹ fail 0`. The connected SYNTHETIC replay included full 48.000-second playback and submitted 16 confirms, 8 corrections, 1 exclusion, 1 add and 1 certification. The SYNTHETIC draft and certified scores were both 16–4. [Executed integrated tests](tests.txt) · [Executed replay commands](replay.txt)

## Reproduction

Use the pinned pipeline, harness and renderer checkouts recorded above. The output directory for the run must be new. This was the executed invocation.

```bash
repo=/workspace/work/accuracy
records="$repo/engage/video-stats/round6-accuracy"
bash "$records/run.sh" "$repo" /workspace/work/accuracy-harness \
  /workspace/work/accuracy-renderer "$records" \
  /workspace/work/accuracy-harness/engage/video-stats/r5-e2e/records \
  /workspace/work/r6-accuracy-run
```

## Verdict

**CONFORMS-SYNTHETIC.** R6 confirms and replaces R5-4's verdict for the integrated R6 line. All ten original tests passed and all four SYNTHETIC gates passed. The independently scheduled SYNTHETIC score anchors stayed at 48/48, and the SYNTHETIC event-time diagnostic remained at 4 matches across 48 draft samples and 16 book samples. The SYNTHETIC draft attempts stayed at 100% precision and recall, the SYNTHETIC shooter attribution stayed at 8/8, and the certified box-score difference count stayed at zero. The SYNTHETIC browser duration moved from 51.276 s to 51.331 s, within the five-minute gate in each run. [R5-4 baseline](../round5-accuracy/README.md#synthetic-category-agreement-and-gates) · [R6 measurement output](grading.txt)

The **pilot median active human review time is NOT MEASURED**. The real accuracy proof still depends only on David's Calvary film, an independent stat book and a timed human review. All figures from this replay describe synthetic material and provide no estimate of real-game accuracy.
