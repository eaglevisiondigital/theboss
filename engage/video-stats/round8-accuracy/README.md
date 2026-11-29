# Boss Stats Round 8 accuracy

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Pipeline and reference

The measured pipeline is `501f7a730b10921163acb44d9f591b2746e10c56`. The checkout receipt pins the handoff heads and shows that the measured Round 7 accuracy line at `29b963865050d9533e018866eed8de6592311155` has the same pipeline source. The difference consists of evidence records. The harness uses Round 5 at `aee5b772bdb780616edf9667f46665ae9377a134` and the Round 2 renderer at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. The renderer verified the 79,057-byte SYNTHETIC fixture against the archived SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. The canonical fixture uses its optical calibration and release evidence. [Checkout receipt](checkout.txt) · [Executed replay](replay.txt)

The primary book is the fixture-authored SYNTHETIC attempt and scoreboard schedule committed with Round 5, which predates this draft, review and grade. The schedule-matched comparator grades against the Round 5 certified SYNTHETIC event ledger and fixture-author anchors. The event-time diagnostic grades the archived certified events with anchors computed at their event times. Shot pairs match on time, side and value before grading the shooter ID for identifiable matches. The SYNTHETIC comparator used by R7 is the same. [Fixture-authored book](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/truth.json) · [Reference hashes and executed grading commands](grading.txt)

## Reconciled inventory

The test evidence covers the ten original reconciled items and the four subsequently added grader checks. [R5-1 reconciled inventory](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/inventory.md#accuracy) · [Executed test command and full output](tests.txt)

| Item | Verdict | Executed SYNTHETIC suite output |
| --- | --- | --- |
| R2-1 1 | PASS | `✔ frozen synthetic fixture agrees with the independently authored shot and score book (3.762417ms)` |
| R2-1 2 | PASS | `✔ one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings (0.842218ms)` |
| R2-1 3 | PASS | `✔ timestamp tolerance is inclusive and matching reassigns competing candidates (0.70333ms)` |
| R2-1 4 | PASS | `✔ bad scope and empty observations have explicit outcomes (2.002957ms)` |
| R2-1 5 | PASS | `✔ requires a separate watch source and qualified stats source (4.392437ms)` |
| R2-1 6 | PASS | `✔ applies org, owning-team and explicit scorekeeper policy on the server (1.531707ms)` |
| R2-1 7 | PASS | `✔ rejects stale revisions and replays commands without a second mutation (2.678644ms)` |
| R2-1 8 | PASS | `✔ gates certification on attribution, coverage and exact reconciliation (3.866224ms)` |
| R2-1 9 | PASS | `✔ certifies the exact box score and preserves certified clip and score revisions (2.893018ms)` |
| R2-1 10 | PASS | `✔ checked-in UI fixture matches the server outputs (2.132251ms)` |
| Targeted grader 1 | PASS | `✔ grades null draft shooters as incorrect on identifiable matched attempts (0.349376ms)` |
| Targeted grader 2 | PASS | `✔ reports score deltas, OCR confidence, coverage, and review time (0.787516ms)` |
| Targeted grader 3 | PASS | `✔ shooter grading follows the closest shot pairing independently of input order and shooter IDs (0.403208ms)` |
| Targeted grader 4 | PASS | `✔ grades the certified run and keeps external agreement conditional on an independent reference (1.939171ms)` |

```text
ℹ tests 38
ℹ pass 38
ℹ fail 0
Integrated test command exit status 0
```

## SYNTHETIC per-category grade

| V1 category | SYNTHETIC authored-book measurement |
| --- | --- |
| Draft shot attempts | 16/16 precision, 16/16 recall, 100.0% F1, 0 false positives, 0 false negatives |
| Draft makes | 12/12 precision, 12/12 recall, 100.0% F1, 0 false positives, 0 false negatives |
| OCR score sync | 48/48 precision, 48/48 recall, 100.0% F1, 0 false positives, 0 false negatives |
| Certified scoring by period | See the executed period comparison below. |

| Pilot gate | Threshold | SYNTHETIC observed | Verdict |
| --- | --- | --- | --- |
| Attempt precision and recall | Both ≥95% | 100.0% precision, 100.0% recall | PASS |
| Shooter attribution on identifiable matched attempts | ≥95% | 8/8 correct, 100.0% | PASS |
| After-review agreement | Exact team, player and team-only v1 box-score rows | 0 differing rows | PASS |
| Median active review | ≤300,000 ms (five minutes) | 51,245 ms for one full-playback, agent-operated Chromium replay of the SYNTHETIC fixture | PASS |

The SYNTHETIC denominator for shooter attribution excludes 8 matched attempts with a null shooter in the fixture author’s book. The measured browser median is for one scripted fixture replay. Pilot median active human review is **NOT MEASURED**, pending the timed human review. [SYNTHETIC authored grade](synthetic-authored-grade.json) · [SYNTHETIC grader stdout](grading.txt)

The schedule-matched SYNTHETIC comparator matched 48/48 draft anchors and 48/48 book anchors. The event-time SYNTHETIC comparator matched 4/48 draft anchors and 4/16 book anchors across the different sampling schedules. [SYNTHETIC schedule-matched grade](synthetic-scheduled-grade.json) · [SYNTHETIC event-time grade](synthetic-grade.json)

The grader’s period comparison produced this output.

```json
{
  "evidence": "SYNTHETIC",
  "authoredBook": [
    {
      "period": 1,
      "home": 4,
      "away": 1
    },
    {
      "period": 2,
      "home": 4,
      "away": 1
    },
    {
      "period": 3,
      "home": 4,
      "away": 1
    },
    {
      "period": 4,
      "home": 4,
      "away": 1
    }
  ],
  "certified": [
    {
      "period": 1,
      "home": 4,
      "away": 1
    },
    {
      "period": 2,
      "home": 4,
      "away": 1
    },
    {
      "period": 3,
      "home": 4,
      "away": 1
    },
    {
      "period": 4,
      "home": 4,
      "away": 1
    }
  ],
  "exact": true
}
```

## Verdict

**CONFORMS-SYNTHETIC.** This confirms and supersedes the Round 7 synthetic verdict on the Round 8 integrated line. The authored-book category counts and agreement metrics held across the two runs. The SYNTHETIC one-replay browser median moved from 51,298 ms in Round 7 to 51,245 ms in Round 8. [Round 7 accuracy record](https://github.com/eaglevisiondigital/theboss/blob/17883573dbd3cebb58fd619fadcd9dcaf021327a/engage/video-stats/round7-accuracy/README.md) · [Round 8 SYNTHETIC results](grading.txt)

The engineer bundle's Round 7 finish summary describes a hosted accuracy attempt with no usable shot. The committed R7-5 accuracy record and its transcripts document the local grading run. They do not supply the hosted attempt's target, command, input, or raw output. The Codex task history returned `Domain forbidden` in the current environment. The result is retained as a task-summary claim pending the underlying run record. The SYNTHETIC verdict uses the pinned local replay and the real proof awaits independent Calvary evidence.

Real accuracy proof remains at the carry-in **0/7 real checks** and awaits only David's Calvary film, an independent stat book, and a timed human review. All three remain outstanding. The measurements in this record describe SYNTHETIC material. [Readiness pack establishment](readiness.md)

## Executed commands and output

```bash
bash "$records/run.sh" "$pipeline" "$harness" "$renderer" "$records" \
  "$harness/engage/video-stats/r5-e2e/records" "$run"
```

[Driver](run.sh) · [Checkout and source verification](checkout.txt) · [Full suite transcript](tests.txt) · [Replay transcript and SHA-256 check](replay.txt) · [Grading commands and output](grading.txt) · [SYNTHETIC period totals](periods.txt)
