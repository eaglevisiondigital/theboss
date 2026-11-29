# Boss Stats Round 9 accuracy

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Pipeline and reference

The measured pipeline is `b55bb59bf41596ba9d1fcd74e4f71128ca42a16a`. It contains the verified R9-1 classification and the R9-2 through R9-4 changes applied by cherry-pick. The application diff against the Round 8 accuracy head is limited to the Shots observer's optical track reassociation after brief occlusion. The pinned scoring harness is Round 5 at `aee5b772bdb780616edf9667f46665ae9377a134`, with the Round 2 renderer at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. The renderer checks the SHA-256 of the 79,057-byte SYNTHETIC fixture against the prior rounds' `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. [Checkout and executed commands](checkout.txt) · [SYNTHETIC replay](replay.txt)

The primary reference is the Round 5 fixture author's SYNTHETIC attempt and scoreboard schedule, committed before the Round 9 draft and review. Shot pairing is independent of player ID. The matched identifiable attempts determine shooter accuracy, including a missed identity as incorrect where the authored book identifies the shooter. The two diagnostic references use the Round 5 certified events with either the fixture's scheduled anchor cadence or anchors computed at certified event times. [Round 5 authored reference](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/truth.json) · [Reference hashes and grading](grading.txt)

## Reconciled inventory

The executed integrated SYNTHETIC suite covers the ten original reconciled inventory items and four targeted grader checks. [R5-1 inventory](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/inventory.md#accuracy) · [Executed command and output](tests.txt)

| Item | Verdict | Executed SYNTHETIC suite output |
| --- | --- | --- |
| R2-1 1 | PASS | `✔ frozen synthetic fixture agrees with the independently authored shot and score book (4.416853ms)` |
| R2-1 2 | PASS | `✔ one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings (0.952167ms)` |
| R2-1 3 | PASS | `✔ timestamp tolerance is inclusive and matching reassigns competing candidates (1.01449ms)` |
| R2-1 4 | PASS | `✔ bad scope and empty observations have explicit outcomes (2.260611ms)` |
| R2-1 5 | PASS | `✔ requires a separate watch source and qualified stats source (2.4265ms)` |
| R2-1 6 | PASS | `✔ applies org, owning-team and explicit scorekeeper policy on the server (0.7624ms)` |
| R2-1 7 | PASS | `✔ rejects stale revisions and replays commands without a second mutation (1.330668ms)` |
| R2-1 8 | PASS | `✔ gates certification on attribution, coverage and exact reconciliation (1.443057ms)` |
| R2-1 9 | PASS | `✔ certifies the exact box score and preserves certified clip and score revisions (5.857656ms)` |
| R2-1 10 | PASS | `✔ checked-in UI fixture matches the server outputs (1.44524ms)` |
| Targeted grader 1 | PASS | `✔ grades null draft shooters as incorrect on identifiable matched attempts (0.498622ms)` |
| Targeted grader 2 | PASS | `✔ reports score deltas, OCR confidence, coverage, and review time (1.012828ms)` |
| Targeted grader 3 | PASS | `✔ shooter grading follows the closest shot pairing independently of input order and shooter IDs (0.4376ms)` |
| Targeted grader 4 | PASS | `✔ grades the certified run and keeps external agreement conditional on an independent reference (2.294241ms)` |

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
| Draft shooter attribution | 8/8 identifiable matched attempts correct. The grader separately records 8 draft rows with no shooter. |
| Scoring play coverage | 12/12 matched, 100.0% recall. |
| Score reconciliation | Draft 16–4, certified 16–4, and expected 16–4. The period audit agreed exactly with the authored book. |
| OCR confidence | 48 anchors with minimum 0.881630, median 0.961894, and maximum 0.965570. |

[SYNTHETIC authored grade](synthetic-authored-grade.json) · [Per-period SYNTHETIC reconciliation](periods.txt)

| Pilot gate | Pass line | SYNTHETIC measurement | Verdict |
| --- | --- | --- | --- |
| Shot-attempt precision and recall | Both ≥95% | 100.0% precision and 100.0% recall | PASS |
| Draft shooter attribution | ≥95% on identifiable matched attempts | 8/8, 100.0% | PASS |
| After-review agreement | Exact team, player and team-only v1 box-score rows | 0 differing rows | PASS |
| Median active review | ≤300,000 ms (five minutes) | 51,196 ms for one full-playback, agent-operated Chromium replay | PASS |

The synthetic median uses a cohort of one agent-operated browser review with the entire synthetic clip played and the prescribed confirm, correct, delete/exclude, add and certify actions. The pilot median for active **human** review is **NOT MEASURED**, pending the timed human review. [Executed SYNTHETIC replay](replay.txt) · [Grader output](grading.txt)

The schedule-matched diagnostic paired 48/48 draft anchors and 48/48 book anchors (SYNTHETIC). The event-time diagnostic paired 4/48 draft anchors and 4/16 book anchors (SYNTHETIC). The diagnostic references use different sampling cadences. [SYNTHETIC scheduled grade](synthetic-scheduled-grade.json) · [SYNTHETIC event-time grade](synthetic-grade.json)

## Verdict

**CONFORMS-SYNTHETIC.** This confirms and supersedes the Round 8 verdict on the Round 9 integrated line after the optical reassociation fix. The authored reference metrics and box-score agreement match Round 8. The measured SYNTHETIC browser median was 51,245 ms in Round 8 and 51,196 ms in Round 9. [Round 8 accuracy verdict](https://github.com/eaglevisiondigital/theboss/blob/4c6b993bd4192ccd524693b130beae219de3e0d8/engage/video-stats/round8-accuracy/README.md#verdict) · [Round 9 SYNTHETIC grading](grading.txt)

The Round 8 disposition carries forward the Round 7 hosted attempt as a task-summary claim of no usable shot. The committed history gives no target, executable command, input, or raw output for that attempt. The current verdict uses the local SYNTHETIC replay. [Round 8 hosted-attempt disposition](https://github.com/eaglevisiondigital/theboss/blob/4c6b993bd4192ccd524693b130beae219de3e0d8/engage/video-stats/round8-accuracy/README.md#verdict)

Real accuracy proof remains at **0/7 real checks**. It awaits only David's Calvary film, an independent stat book, and a timed human review. All three remain outstanding. The synthetic measurements describe the archived fixture and its browser replay. [Readiness confirmation](readiness.md)

## Reproduce this run

```bash
bash "$records/run.sh" "$pipeline" "$harness" "$renderer" "$records" \
  "$harness/engage/video-stats/r5-e2e/records" "$run"
```

Use the pinned commits above and a fresh output directory for `$run`. [Driver](run.sh) · [Checkout](checkout.txt) · [Tests](tests.txt) · [Replay](replay.txt) · [Grading](grading.txt) · [Period comparison](periods.txt)
