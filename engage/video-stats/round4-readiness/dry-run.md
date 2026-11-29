# SYNTHETIC-VS-SYNTHETIC grading dry run

The grader ran on pipeline commit `211fd379ad06e35b69a7588b117e16c1097127bd`
after the Round 4 closing review certified the reused synthetic fixture.
The game is `demo-org/r2-full-synthetic-game` with stats source `stats-1`.
The book generator transcribed confirmed event rows from the certified run,
assigned book-specific IDs, and accumulated points by side in timestamp
order. It used event-time period/clock values and the resulting cumulative
score for its reference anchors. Excluded events remain in the review
evidence and are omitted from the reference book.

## Executed commands

`BOSS_PIPELINE` pointed to the exact closing checkout, `BOSS_READINESS` to
this pack, and `BOSS_E2E_ARTIFACTS` to the R4-3 run's artifact directory
(archived under `engage/video-stats/r4-e2e/records`). Node.js v24.22.3.

```sh
set -euo pipefail
BOSS_DRY_RUN=$(mktemp -d)
git -C "$BOSS_PIPELINE" rev-parse HEAD
node "$BOSS_READINESS/build-grade-input.mjs" synthetic "$BOSS_E2E_ARTIFACTS" \
  "$BOSS_DRY_RUN/input.json"
node "$BOSS_PIPELINE/engage/video-stats/accuracy.mjs" --post-game \
  "$BOSS_DRY_RUN/input.json" > "$BOSS_DRY_RUN/grade.json"
jq '{evidence: "SYNTHETIC-VS-SYNTHETIC", report: .}' \
  "$BOSS_DRY_RUN/grade.json" > "$BOSS_READINESS/synthetic-vs-synthetic.json"
```

The input builder printed `SYNTHETIC-VS-SYNTHETIC grading input assembled`.
The grade command and evidence export exited 0. The reference is explicitly
`synthetic_fixture` in the [grader output](synthetic-vs-synthetic.json).

| Input | SHA-256 |
| --- | --- |
| Synthetic recording, `synthetic-game.mp4` | `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd` |
| Original draft, `run.json` | `7fcc569de8dd025f069c6e67a4d03a2edfeaf3cfa306b27cbd125d43554a0605` |
| Certified snapshot, `confirmed-box-score.json` | `801586c124edb74059550834beed1c3f801123854619daefc0ca9db087c3cba7` |
| Reviewed event ledger, `reviewed-events.json` | `2b3aa5b0615161aa27f90dca2bdce0f6a583fd2ae6b489ca973850798a4e28c4` |
| Review audit, `reviewer-action-log.json` | `afa857dd910701a0f2566f08d600d433b5145532eab00fc9940d40379cc065a7` |

## SYNTHETIC-VS-SYNTHETIC results

| Measure | SYNTHETIC-VS-SYNTHETIC result |
| --- | --- |
| Draft attempts | 16 matches across 16 draft and 16 reference attempts. Precision, recall and F1 all 100%. |
| Draft makes | 12 matches across 12 draft and 12 reference makes. Precision, recall and F1 all 100%. |
| Score sync | 4 matches across 48 scheduled OCR anchors and 16 event-time book anchors. Precision 4/48, recall 4/16, F1 12.5%. |
| Shooter attribution | 8 correct across 8 identifiable paired attempts. |
| Exact after review | All certified rows equal the derived book rows. Draft and certified scores both 16–4. |
| Scoring play coverage | 12 of 12 paired makes. |
| Review timing | 50,748 ms for the agent-operated Chromium pass, including 48,000 ms playback. The action log includes 8 corrections, 16 confirms, 1 exclusion, 1 addition and 1 certification. |

The event-time reference anchors exercise the score-sync comparator with a
different sampling schedule from the OCR anchors. Their scores are derived
from the certified ledger. This dry run proves the grading path. Real
score-sync measurement uses independently transcribed anchors on the planned
sampling schedule. The synthetic timing does not enter the human-review
median.

## Operator entry point smoke check on the same pipeline head

The upload and review instructions in the runbook were also exercised on
the repository's shorter synthetic preview fixture. `prepare-draft.mjs`
reported run `readiness-operator-smoke` with four draft events and 11
anchors. The scoped `GET /api/review/demo-org/demo-game` from
`review-host.mjs` returned the draft with four events using the direct
content-addressed upload, under the owning-team scorekeeper grant. The
pipeline accuracy suite was rerun with
`node --test engage/video-stats/accuracy.test.mjs` and reported 8 passed, 0
failed. All seven shell blocks in the real runbook passed `bash -n`.

Real accuracy proof still waits on David's Calvary film and independent
human stat book. The **SYNTHETIC-VS-SYNTHETIC** dry run provides no estimate of
real-game accuracy. No other Round 4 handoff waits on the Calvary materials.
