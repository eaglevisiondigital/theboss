# Boss Stats Round 10 accuracy

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Pipeline and reference

The measured pipeline is `ffe90c4883f09200b67b20bb373fdb28eaaaa039`. The replay uses the Round 5 harness at `aee5b772bdb780616edf9667f46665ae9377a134` and the Round 2 renderer at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. [Executed checkout and pipeline receipt](checkout.txt) · [SYNTHETIC replay](replay.txt)

The replay regenerated the **SYNTHETIC** fixture `r2-full-synthetic-game` at 79,057 bytes and tested it against the archived SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. [Renderer and hash output](replay.txt)

The primary reference is the fixture author's committed Round 5 **SYNTHETIC** shot-attempt and scoreboard schedule, which predates the Round 10 draft and review. Its archived SHA-256 is `afc56bac701c61c109025072b34ff7e2cd76866835b00ae64691e80898f258f6`. Shot pairs are one-to-one within each team side and point value, with a 500 ms time tolerance. The grader pairs all attempts for attempt accuracy and pairs made attempts for makes accuracy. Attribution compares player IDs on the identifiable matched attempts. An unidentified draft shooter counts as incorrect if the independent authored reference identifies the paired attempt. The diagnostic books reuse Round 5 certified events with distinct anchor cadences, one with the fixture schedule and one with event-time scores. [Authored reference](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/truth.json) · [Reference hashes and execution](grading.txt)

## Reconciled inventory

The integrated suite covers the original ten Accuracy requirements and the four targeted grader checks. [R5-1 reconciliation](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/inventory.md#accuracy) · [Executed command and output](tests.txt)

| Item | Verdict | Executed SYNTHETIC suite output |
| --- | --- | --- |
| R2-1 1 | PASS | `✔ frozen synthetic fixture agrees with the independently authored shot and score book (4.935214ms)` |
| R2-1 2 | PASS | `✔ one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings (1.261754ms)` |
| R2-1 3 | PASS | `✔ timestamp tolerance is inclusive and matching reassigns competing candidates (1.20639ms)` |
| R2-1 4 | PASS | `✔ bad scope and empty observations have explicit outcomes (2.567353ms)` |
| R2-1 5 | PASS | `✔ requires a separate watch source and qualified stats source (3.105335ms)` |
| R2-1 6 | PASS | `✔ applies org, owning-team and explicit scorekeeper policy on the server (1.052237ms)` |
| R2-1 7 | PASS | `✔ rejects stale revisions and replays commands without a second mutation (1.897502ms)` |
| R2-1 8 | PASS | `✔ gates certification on attribution, coverage and exact reconciliation (4.591106ms)` |
| R2-1 9 | PASS | `✔ certifies the exact box score and preserves certified clip and score revisions (3.202851ms)` |
| R2-1 10 | PASS | `✔ checked-in UI fixture matches the server outputs (1.587425ms)` |
| Targeted grader 1 | PASS | `✔ grades null draft shooters as incorrect on identifiable matched attempts (0.592534ms)` |
| Targeted grader 2 | PASS | `✔ reports score deltas, OCR confidence, coverage, and review time (1.240852ms)` |
| Targeted grader 3 | PASS | `✔ shooter grading follows the closest shot pairing independently of input order and shooter IDs (0.55731ms)` |
| Targeted grader 4 | PASS | `✔ grades the certified run and keeps external agreement conditional on an independent reference (3.124153ms)` |

```text
ℹ tests 38
ℹ pass 38
ℹ fail 0
Integrated test command exit status 0
```

## SYNTHETIC per-category measurements

| Category | SYNTHETIC authored-book result |
| --- | --- |
| Draft shot attempts | 16/16 precision (100.0%), 16/16 recall (100.0%), 100.0% F1, 0 false positives, 0 false negatives |
| Draft makes | 12/12 precision (100.0%), 12/12 recall (100.0%), 100.0% F1, 0 false positives, 0 false negatives |
| OCR score sync | 48/48 precision (100.0%), 48/48 recall (100.0%), 100.0% F1, 0 false positives, 0 false negatives |
| Draft shooter attribution | 8/8 identifiable matched attempts correct (100.0%). The grader separately records 8 draft rows with no shooter. |
| Scoring play coverage | 12/12 matched, 100.0% recall. |
| Score reconciliation | Draft 16–4, certified 16–4, expected 16–4. The authored book and certified period totals agreed exactly. |
| OCR confidence | 48 anchors with minimum 0.881630, median 0.961894 and maximum 0.965570. |

| Pilot gate | Pass line | SYNTHETIC measurement | Verdict |
| --- | --- | --- | --- |
| Shot-attempt precision and recall | Both ≥95% | 100.0% precision and 100.0% recall | PASS |
| Draft shooter attribution | ≥95% on identifiable matched attempts | 8/8, 100.0% | PASS |
| After-review agreement | Exact team, player and team-only v1 box-score rows | 0 differing rows | PASS |
| Median active review | ≤300,000 ms (five minutes) | 51,294 ms for one full-playback, agent-operated Chromium replay | PASS |

The SYNTHETIC timing cohort is one agent-operated Chromium replay with full playback and the scripted review actions. The real pilot median is **NOT MEASURED**, pending the timed human review. [SYNTHETIC replay and actions](replay.txt) · [SYNTHETIC grading](grading.txt) · [SYNTHETIC per-period reconciliation](periods.txt)

The schedule-matched SYNTHETIC diagnostic paired 48/48 draft anchors and 48/48 book anchors. The event-time SYNTHETIC diagnostic paired 4/48 draft anchors and 4/16 book anchors. The two diagnostics use different sampling cadences. [SYNTHETIC scheduled grade](synthetic-scheduled-grade.json) · [SYNTHETIC event-time grade](synthetic-grade.json)

## Verdict

**CONFORMS-SYNTHETIC.** The executed replay confirms the Round 9 SYNTHETIC verdict and supersedes it on the Round 10 integrated head. The integrated stack added evidence records relative to the Round 9 application tree. SYNTHETIC attempt, makes, OCR, attribution, and certified agreement measurements matched Round 9. The SYNTHETIC browser review median was 51,196 ms in Round 9 and 51,294 ms in Round 10. [Round 9 accuracy](https://github.com/eaglevisiondigital/theboss/blob/7e3cf9b186a2c9bb94892d0d3bf2bf7a613799d3/engage/video-stats/round9-accuracy/README.md#verdict) · [Round 10 SYNTHETIC authored grade](synthetic-authored-grade.json)

Real accuracy proof remains at **0/7 real checks**. It waits only on David's Calvary film, independent human stat book and timed human review. All three remain outstanding. The result measures the SYNTHETIC fixture and agent-operated replay. [Readiness confirmation](readiness.md)

## Reproduction

Use the pinned checkouts above and a fresh output directory for `$run`.

```bash
bash "$records/run.sh" "$pipeline" "$harness" "$renderer" "$records" \
  "$harness/engage/video-stats/r5-e2e/records" "$run"
```

[Executed driver](run.sh) · [Checkout](checkout.txt) · [Tests](tests.txt) · [Replay](replay.txt) · [Grading](grading.txt) · [Period comparison](periods.txt)
