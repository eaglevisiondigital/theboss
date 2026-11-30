# Calvary readiness grading dry run

Boss Stats is a basketball post-game development preview inside Boss Engage.

The Round 6 dry run started after R6-3 landed at
`1ea13c1482c19869ff7dbcd9105487b1dfadb55d`. The clean checkout at that head
contains the integrated application tested at
`115d169e1b3d151dd1a78eea8a7c162777942056` plus the R6-3 grading record.
The checkout receipt and executed commands are in the console log.
[Console record](records/console.txt)

The pinned Round 2 renderer at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`
regenerated the archived SYNTHETIC game, `r2-full-synthetic-game`. The SHA-256
check passed at `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`.
The pinned Round 5 harness at `aee5b772bdb780616edf9667f46665ae9377a134`
used that file for draft generation and full-segment review through the
connected Chromium surface. The browser reported the following output.

```json
{"evidence":"SYNTHETIC","actions":{"correct":8,"confirm":16,"exclude":1,"add":1,"certify":1},"fullPlaybackMs":48000,"activeReviewMs":51396,"officialScore":{"home":16,"away":4}}
```

Both comparison books use the same confirmed shot events exported from the
Round 6 certified line, including their preserved team-only attribution.
The certified event-time book calculates reference scores as those events
occur. The schedule-matched book uses the fixture-author scoreboard anchors
generated from the separate synthetic scoring and clock schedule. The builder
checks their scope and each period-end score against the certified ledger.
[Certified-derived SYNTHETIC-VS-SYNTHETIC event-time book](records/certified-event-time-book.json)

## Executed command

```sh
export PLAYWRIGHT_MODULE=/opt/codex/cua_node/lib/node_modules/playwright/index.mjs
bash engage/video-stats/r6-readiness/dry-run.sh \
  /workspace/work/readiness-final-pipeline /workspace/work/readiness-final-dry-run \
  /workspace/work/readiness-r5-harness /workspace/work/readiness-r2-renderer
```

The driver invoked the same input builder and `accuracy.mjs --post-game`
entry point used in the runbook. Both graders exited 0. The complete trace
includes the tool versions, clean-head verification, material hash check,
browser action counts, and the exact JSON emitted for each book.
[Driver](dry-run.sh) · [Console and grade output](records/console.txt)

| Measure | SYNTHETIC-VS-SYNTHETIC certified event-time anchors | SYNTHETIC-VS-SYNTHETIC schedule-matched anchors |
| --- | --- | --- |
| Attempts | 16 matched, 16 draft, 16 book, precision 1, recall 1, F1 1 | 16 matched, 16 draft, 16 book, precision 1, recall 1, F1 1 |
| Makes | 12 matched, 12 draft, 12 book, precision 1, recall 1, F1 1 | 12 matched, 12 draft, 12 book, precision 1, recall 1, F1 1 |
| Score sync | 4 matched, 48 draft, 16 book, precision 0.08333333333333333, recall 0.25, F1 0.125 | 48 matched, 48 draft, 48 book, precision 1, recall 1, F1 1 |
| Shooter attribution on identifiable matched attempts | 8/8 correct, accuracy 1 | 8/8 correct, accuracy 1 |
| After-review box-score agreement | `{"exact":true,"differences":[]}` | `{"exact":true,"differences":[]}` |
| Active browser review | 51396 ms | 51396 ms, same pass |

The event-time book samples on the certified shot ledger's cadence.
The schedule-matched book samples on the fixture's scoreboard schedule.
The score-sync pairing counts reflect the different reference timings.
After-review agreement uses a book derived from the certified rows. The
elapsed time measures the Chromium harness performing prescribed review
actions. These are grading-path checks on synthetic material.
[SYNTHETIC-VS-SYNTHETIC event-time grade](records/event-time-grade.json) · [SYNTHETIC-VS-SYNTHETIC schedule-matched grade](records/schedule-matched-grade.json)

Real accuracy proof waits on David's Calvary film, independent human stat
book, and timed human review. Those inputs are only needed for the real
accuracy proof.
