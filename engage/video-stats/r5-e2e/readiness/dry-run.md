# Calvary readiness dry run

## SYNTHETIC-VS-SYNTHETIC baseline

The pipeline checkout started at
`4821675f2ae790d37f8b9529b69bd5310990885f`, which includes the R4-3 run
and leaves the video pipeline files at the contents used to produce that
run on `211fd379ad06e35b69a7588b117e16c1097127bd`. The book comes from
confirmed events in the certified R4 line and accumulates home and away
points in event order. Its reference anchors use timestamps and period
clock values from those certified events. The score-sync grader compares
draft OCR samples on their own schedule against the book anchors.

```sh
node engage/video-stats/r5-e2e/readiness/build-grade-input.mjs synthetic \
  engage/video-stats/r4-e2e/records "$BOSS_WORK/r4-certified-book-input.json"
node engage/video-stats/accuracy.mjs --post-game \
  "$BOSS_WORK/r4-certified-book-input.json" > "$BOSS_WORK/r4-certified-book-grade.json"
jq '.reference | {attempts,makes,scoreSync,shooterAttribution,exactAfterReview}' \
  "$BOSS_WORK/r4-certified-book-grade.json"
```

The input builder printed `SYNTHETIC-VS-SYNTHETIC grading input assembled`.
The grader and extract exited 0. [Full SYNTHETIC-VS-SYNTHETIC output](baseline-synthetic-vs-synthetic.json)

| Measure | SYNTHETIC-VS-SYNTHETIC output |
| --- | --- |
| Attempts | 16/16 matched. Precision, recall and F1 were 1. |
| Makes | 12/12 matched. Precision, recall and F1 were 1. |
| Score sync | 4 matched, 48 draft anchors and 16 event-time book anchors. Precision 0.08333333333333333, recall 0.25, F1 0.125. |
| Shooter attribution | 8/8 correct on identifiable matches. |
| Exact after review | `{"exact":true,"differences":[]}` |
| Active review | 50,748 ms from the archived agent-operated Chromium pass. |

## SYNTHETIC-VS-SYNTHETIC schedule-matched comparator

This mode uses the same certified-derived shot ledger and the separately
authored scoreboard anchors written by `r4-e2e/prepare.mjs`. The anchors
come from the fixture's clock and scoring schedule. The builder checks
scope and compares cumulative scores at each period end against the
certified ledger. It does not use OCR output as a reference.

```sh
node engage/video-stats/r5-e2e/readiness/build-grade-input.mjs synthetic-scheduled \
  engage/video-stats/r4-e2e/records "$BOSS_WORK/r4-scheduled-book-input.json" \
  engage/video-stats/r4-e2e/records/truth.json
node engage/video-stats/accuracy.mjs --post-game \
  "$BOSS_WORK/r4-scheduled-book-input.json" > "$BOSS_WORK/r4-scheduled-book-grade.json"
jq '.reference.scoreSync' "$BOSS_WORK/r4-scheduled-book-grade.json"
```

```text
SYNTHETIC-VS-SYNTHETIC grading input assembled using certified events and fixture-authored scheduled anchors
```

The final extract returned the following SYNTHETIC-VS-SYNTHETIC values.

```json
{"matched":48,"draftCount":48,"humanCount":48,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1}
```

[Full SYNTHETIC-VS-SYNTHETIC schedule-matched output](baseline-scheduled-synthetic-vs-synthetic.json)

## SYNTHETIC-VS-SYNTHETIC Round 5 closing re-run

The same harness ran on remote-verified pipeline head `55727aba184a2da2c428c218579ed5e8f6051aa3`
using the R5 closing pass's certified ledger and action log. The event-time
reference and the independent fixture-author schedule use the same
certified-derived event rows. The exact commands and both sets of results
are in the [closing script](../closing-run.sh) and
[console output](../records/console.txt).

| Measure | SYNTHETIC-VS-SYNTHETIC certified event-time anchors | SYNTHETIC-VS-SYNTHETIC fixture-authored scheduled anchors |
| --- | --- | --- |
| Attempts | 16/16 draft and 16/16 book pairs. Precision 1, recall 1, F1 1. | 16/16 draft and 16/16 book pairs. Precision 1, recall 1, F1 1. |
| Makes | 12/12 draft and 12/12 book pairs. Precision 1, recall 1, F1 1. | 12/12 draft and 12/12 book pairs. Precision 1, recall 1, F1 1. |
| Score sync | 4/48 draft and 4/16 book pairs. Precision 0.08333333333333333, recall 0.25, F1 0.125. | 48/48 draft and 48/48 book pairs. Precision 1, recall 1, F1 1. |
| Shooter attribution | `{"identifiableMatched":8,"correct":8,"accuracy":1}` | `{"identifiableMatched":8,"correct":8,"accuracy":1}` |
| Certified rows exactly agree | `{"exact":true,"differences":[]}` | `{"exact":true,"differences":[]}` |
| Active review | 51357 ms, agent-operated Chromium | 51357 ms, same agent-operated Chromium pass |

[Closing grade with certified event-time anchors](../records/synthetic-grade.json) ·
[Closing grade with scheduled fixture anchors](../records/synthetic-scheduled-grade.json)

Real accuracy proof still waits on David's Calvary film and independent
human stat book. The certified-line dry run exercises the grader and
provides no estimate of real-game accuracy.
