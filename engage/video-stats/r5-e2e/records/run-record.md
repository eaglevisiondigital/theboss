# Boss Stats Round 5 closing run

Boss Stats is a basketball post-game development preview inside Boss Engage.

**Pipeline head** `55727aba184a2da2c428c218579ed5e8f6051aa3`\
**Integrated application head** `728437db38949e6b51aa47cd279416b81f8eec84`\
**Game** `r2-full-synthetic-game`\
**Run** `r5-full-synthetic`

The Round 2 renderer at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58` reproduced
the 79,057-byte, 48-second synthetic game used in Rounds 2–4. The
regenerated SHA-256 was
`deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`.
The stats recording entered as a qualified fixed-view upload alongside the
separate watch source. The closing run used the inherited fixture-specific
release hints and footage-derived motion fallback to preserve the R4
comparison configuration.
[Input run](run.json) · [Fixture-authored reference](truth.json) · [Motion observations](motion-observations.json)

## SYNTHETIC four-run comparison

| SYNTHETIC run | Draft home–away | Certified home–away | Matched OCR anchors | Active browser review |
| --- | ---: | ---: | ---: | ---: |
| R2 | 16–3 | 16–4 | 48/48 | 50.969 s |
| R3 | 16–3 | 16–4 | 48/48 | 50.824 s |
| R4 | 16–4 | 16–4 | 48/48 | 50.748 s |
| R5 closing | 16–4 | 16–4 | 48/48 | 51.357 s |

**EXPLAINED NON-REGRESSION.** The prior R2/R3 discrepancy compared different
stages. R2 and R3 both omitted the same grayscale free throw in their
drafts. [Comparison and mechanism](comparison.md)

## SYNTHETIC connected Chromium review and grading

The browser operated the review surface through the loopback host under
the source-owning team's scorekeeper and certified-reader grants. The
agent-operated pass used the rendered fixture guide, watched
48000 ms, verified 16 timestamp seeks
and submitted 16 confirm, 8 correct, 1 exclude, 1 add, 1 certify. The command log includes the HTTP statuses
and revisioned server results. This timing describes one agent-operated
synthetic pass.
[Draft](draft-box-score.json) · [Reviewer action log](reviewer-action-log.json) · [Reviewed event ledger](reviewed-events.json) · [Certified box score](confirmed-box-score.json)

Every scoring and attribution fact matched between the draft and certified ledgers.
The reviewer excluded `draft-shot-5000` and added `adad769b-d105-4733-a5f9-32be1fc3e1ec` at 5000 ms. Both rows describe the same away 3-point missed by `a1`.

Grading with the certified line as comparison basis gave SYNTHETIC draft
scoring-play coverage of 12/12. The SYNTHETIC
OCR confidence distribution across 48 anchors had min
0.882, median 0.962, max 0.966.
There were 8 SYNTHETIC unattributed draft events, with observed
origin `model`.

- `ambiguous_jersey` at 3000, 15000, 27000, 39000 ms.
- `unresolved_shooter` at 9000, 21000, 33000, 45000 ms.

[Grade against certified line](accuracy-without-reference.json) · [Grade against authored fixture](accuracy.json) · [Event and score comparison](summary.json)

The readiness harness also graded the certified-derived book under two
sampling schedules. The SYNTHETIC-VS-SYNTHETIC event-time book paired
4 of 48 draft and 16 book
anchors. Combining the same certified event rows with independently
fixture-authored, schedule-matched anchors paired 48 of
48 draft and 48 book anchors.
[Calvary readiness dry run](../readiness/dry-run.md)

## Executed checks

```sh
export PLAYWRIGHT_MODULE=/opt/codex/cua_node/lib/node_modules/playwright/index.mjs
set -o pipefail
bash "$BOSS_E2E/closing-run.sh" "$BOSS_PIPELINE" "$BOSS_WORK/closing" \
  "$BOSS_RENDERER" | tee "$BOSS_WORK/closing-console.txt"
sha256sum "$BOSS_WORK/closing/synthetic-game.mp4"
```

[Exact pipeline head, media receipt, browser and grader output](console.txt) ·
[Remote checkout verification](pipeline-head.txt) · [Integrated tests, 38 passed](integrated-tests.txt) ·
[Media and record hashes](sha256.txt)

Real accuracy proof still waits on David's Calvary film and independent
human stat book. The closing run contributes only synthetic evidence.
