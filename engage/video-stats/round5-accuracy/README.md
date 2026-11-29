# Boss Stats Round 5 synthetic accuracy

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Checkout and measurement line

The independent accuracy worktree uses origin `https://github.com/eaglevisiondigital/theboss.git`. The base is the GitHub-verified R4-3 archive at `4821675f2ae790d37f8b9529b69bd5310990885f`. The attached `BOSS_Basketball_Simulation.html` is 73,849 bytes with SHA-256 `016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17`, matching the bundle. The frozen Phase 1 validators and box-score implementation match `bbd620f4d197cc66040d37e0eb880a02408990d7`. [Checkout and pin checks](checkout.txt)

| Source change | Original commit | Integrated commit |
| --- | --- | --- |
| R5-2 Shots attribution | `af959829e9a8545d154152170e5926a27cd62126` | `5fbeb11c2252c1aef921b2085e8ff6e9b7a86e9c` |
| R5-3 connected review scope and stale reload | `7341525b21e6895bf8b9fe4b85b234d044208370` | `c17bba0fd7229ff4fab4a10caf5e93663b41f3f6` |
| R5-5 connected review input validation | `5827748915c06401619be7931fef80d23a491dfb` | `728437db38949e6b51aa47cd279416b81f8eec84` |

The three linear cherry-picks produce the tested code head `728437db38949e6b51aa47cd279416b81f8eec84`. R5-1 verification was published at `3f11350d495cec637446f183f0ca97c674b537ed`. The Shots, Review and Gaps branch heads were checked on GitHub before the measurement. [Checkout and pin checks](checkout.txt)

## Carry-in and provenance

R2-1 audits 10 Accuracy inventory items and gives an overall INCOMPLETE verdict. R3-2 adds one-to-one shooter pairing, diagnostics and same-run certified grading. Four original items ran in its eight-test targeted suite, and the other six original items ran in its integrated suite. The extras exercised null shooters, nearest shot pairing, diagnostics and independent-reference controls. The Round 4 task transcript was unavailable in this checkout. The recovered R4-1 published inventory records all 10 item results, and R4-5 publishes a certified-ledger dry run and preserves the unresolved real proof. R5-1 reconciled all 10 baseline items as PASS and carried the real proof and the full synthetic measurement forward. [R2-1 accuracy audit](https://github.com/eaglevisiondigital/theboss/blob/d47586b0443406fd74eeb4b8e86c7b54636c1996/engage/video-stats/round2-verification/accuracy.md) · [R3-2 grader record](https://github.com/eaglevisiondigital/theboss/blob/3143a444/engage/video-stats/round3-completion/README.md) · [R4-1 inventory](https://github.com/eaglevisiondigital/theboss/blob/da777a81fc9e7f222707cc35e597dbc14e2cbc3c/engage/video-stats/round4-verification/inventory.md) · [R4-5 dry run](https://github.com/eaglevisiondigital/theboss/blob/dff91ef1ff37ade7d459e435a9a7470f2e57cb0d/engage/video-stats/round4-readiness/dry-run.md) · [R5-1 reconciliation](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/inventory.md#accuracy)

The replay uses the same canonical SYNTHETIC game as the archived rounds. The Round 2 renderer `801ba28d769585baf8fa7e861cad9b3d9b1cbc58` regenerated the 79,057-byte MP4 and checked its SHA-256 against the archive, `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. The R5-6 tooling was pinned at `256c0b8002fb0d33c83162bb8b3dc50580ba8a34`. It drove video attachment, OCR, shot drafting and agent-operated Chromium review through the connected local host. The reviewer prescribed its edits from the authored fixture and exported the current run, action audit, reviewed events and official box score. [Runner output](run.txt)

The graded reference uses the *earlier* R4 certified snapshot and confirmed rows at `4821675f2ae790d37f8b9529b69bd5310990885f`, produced by pipeline `211fd379ad06e35b69a7588b117e16c1097127bd`. The R5-6 readiness builder remaps confirmed event identifiers, retains book attribution and computes cumulative scores from the earlier ledger. Both reference modes share that frozen shot book. The event-time mode samples scores on the certified event schedule. The scheduled mode uses the fixture-authored scoreboard samples from the earlier archive and verifies their scope and period-end sums against the certified book. The scheduled anchors are independent of draft OCR. Matching permits a 500 ms time difference for shots or anchors, with exact side and value for shots and exact period and scores plus a 1,000 ms clock tolerance for anchors. Player identity enters only after attempt pairing. [R4-3 archive](../r4-e2e/records/run-record.md) · [Reference grader output](archived-reference.txt)

## Full Accuracy inventory

Every original R2-1 item was re-run on the integrated head. R5-1 reported PASS for each item on the recovered baseline. [Complete integrated test output](tests.txt)

| Item | R2-1 recorded title | V1 clause or grader behavior | R5-4 verdict and observed output |
| ---: | --- | --- | --- |
| 1 | frozen synthetic fixture agrees with the independently authored shot and score book | contracts.mjs:59–87 and accuracy.mjs:124–171. Attempts, makes and scoreboard synchronization agree with the generated fixture. | **PASS** · `✔ (5.393314ms)` |
| 2 | one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings | contracts.mjs:59–87 and accuracy.mjs:23–78,140–171. Inclusive candidate pairs cannot be counted twice. | **PASS** · `✔ (0.987127ms)` |
| 3 | timestamp tolerance is inclusive and matching reassigns competing candidates | contracts.mjs:59–87 and accuracy.mjs:23–78,140–171. Timing tolerance and competing observations. | **PASS** · `✔ (1.014638ms)` |
| 4 | bad scope and empty observations have explicit outcomes | contracts.mjs:16–19,59–87 and accuracy.mjs:124–171. Scope rejection and empty metric result. | **PASS** · `✔ (3.656948ms)` |
| 5 | requires a separate watch source and qualified stats source | contracts.mjs:21–56 and review.mjs:56–62. Selected qualified stats and distinct watch. | **PASS** · `✔ (4.829705ms)` |
| 6 | applies org, owning-team and explicit scorekeeper policy on the server | review.mjs:20–33,48–52,56–62,95–103. Scoped owning-team scorekeeper and separately authorized official reads. | **PASS** · `✔ (1.942796ms)` |
| 7 | rejects stale revisions and replays commands without a second mutation | contracts.mjs:89–99 and review.mjs:125–157. Run/event revisions and idempotent authorized replay. | **PASS** · `✔ (3.032928ms)` |
| 8 | gates certification on attribution, coverage and exact reconciliation | review.mjs:143–153,173–182 and box-score.mjs:23–25. Completed confirmed events, reasoned attribution, coverage, exact team score. | **PASS** · `✔ (2.665174ms)` |
| 9 | certifies the exact box score and preserves certified clip and score revisions | review.mjs:143–153,185–203 and box-score.mjs:28–56. Exact revisioned score and linked highlights, including team-only points. | **PASS** · `✔ (3.025647ms)` |
| 10 | checked-in UI fixture matches the server outputs | review.mjs:95–122 and box-score.mjs:28–56. Preview fixture matches draft and official output. | **PASS** · `✔ (1.457265ms)` |

The integrated suite reported `ℹ tests 38`, `ℹ pass 38`, and `ℹ fail 0` and exited 0.

## SYNTHETIC category agreement and gates

The replay produced SYNTHETIC draft, certified and expected totals of 16–4. The archived SYNTHETIC book and the new SYNTHETIC certification each contain 4–1 per period. Chromium played the entire 48.000-second SYNTHETIC clip and logged 8 corrections, 16 confirms, 1 exclusion, 1 add and 1 certification. [Replay output](run.txt) · [Archive comparison output](archived-reference.txt)

| Category | SYNTHETIC result against the earlier certified book |
| --- | --- |
| Draft attempts | 16/16 matched, zero false positives and zero false negatives. Precision, recall and F1 all 100%. |
| Draft makes | 12/12 matched, zero false positives and zero false negatives. Precision, recall and F1 all 100%. |
| Score sync on the fixture-authored scoreboard schedule | 48/48 matched, zero false positives and zero false negatives. Precision, recall and F1 all 100%. |
| Score sync on the strictly certified event-time schedule | 4 matches across 48 draft OCR samples and 16 book anchors. Precision 4/48 (8.3333%), recall 4/16 (25%), F1 12.5%. The two sides sample on different schedules. |

| Pilot gate | Threshold | SYNTHETIC measurement | Verdict for this fixture |
| --- | --- | --- | --- |
| Draft attempt precision and recall | At least 95% for each | 16/16 precision and 16/16 recall, both 100% | PASS |
| Draft shooter attribution on identifiable matched attempts | At least 95% | 8/8 correct, 100%. The eight other matched book rows have null shooter IDs. | PASS |
| Exact agreement after review | Exact box-score rows | Zero differing team, player or team-only rows. All four period totals matched as well. | PASS |
| Median active review time | At most 300,000 ms | 51,276 ms (51.276 s) for the single agent-operated Chromium session including full playback. The SYNTHETIC median is the observed session value. | PASS for the timed SYNTHETIC session |

The reused fixture supplies geometry-based release observations, including the jersey hint for identifiable attempts. The SYNTHETIC attribution gate measures the roster attribution result under that configuration. Four duplicate-jersey attempts and four attempts with unusable shooter evidence remained unattributed in both the SYNTHETIC draft and review. The exact-agreement gate compares the integrated run with the earlier certified book, and the guided browser review uses the authored fixture ledger. Agent timing includes real playback and automated browser actions calibrated to that fixture. **Pilot median active human review time is NOT MEASURED.** It requires timed human scorekeeper sessions on the real pilot material. [Schedule-matched grader output](scheduled-book-grade.json) · [Event-time grader output](event-time-book-grade.json)

## Reproduction

Use a clean worktree at the integrated application commit above, a separate R5-6 tooling worktree pinned to the SHA in [checkout.txt](checkout.txt), and the archived renderer. Run from the accuracy branch root and use a new measurement directory. The commands above ran with these paths and tool versions. [Executed integrated tests](tests.txt) · [Executed renderer and connected review](run.txt) · [Executed reference grades](archived-reference.txt)

```bash
BOSS_PIPELINE=/workspace/work/r5-accuracy
BOSS_HARNESS=/workspace/work/r5-e2e
BOSS_MATERIAL_RENDERER=/workspace/work/r5-e2e-r2
BOSS_ACCURACY_RUN=/workspace/work/r5-accuracy-measurement
node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs
PLAYWRIGHT_MODULE=/opt/codex/cua_node/lib/node_modules/playwright/index.mjs \
  bash "$BOSS_HARNESS/engage/video-stats/r5-e2e/closing-run.sh" \
  "$BOSS_PIPELINE" "$BOSS_ACCURACY_RUN" "$BOSS_MATERIAL_RENDERER"
bash engage/video-stats/round5-accuracy/grade-archive.sh \
  "$BOSS_PIPELINE" "$BOSS_HARNESS" "$BOSS_ACCURACY_RUN"
```

## Verdict and real evidence gate

**CONFORMS-SYNTHETIC.** All 10 inventory items passed and all four gates were measured and passed for the scheduled SYNTHETIC scenario, including its one agent-operated timing sample. The event-time score-sync diagnostic retains the separately measured disagreement between sampling schedules.

Real accuracy proof still waits only on David's Calvary film and independent stat book. The real measurement includes timed scorekeeper review of those materials. Every accuracy and timing number here comes from the SYNTHETIC fixture and provides no estimate of real-game accuracy.
