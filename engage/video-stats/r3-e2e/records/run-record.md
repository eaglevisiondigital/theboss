# R3-4 end-to-end run

Boss Stats is a basketball post-game development preview inside Boss Engage.

**Final pipeline head** `1f73791bd30ea60d143a14d863b3a3fd6451e78e`
**Game** `r2-full-synthetic-game` · **Run** `r3-full-synthetic`

The full synthetic game from R2-3 was reusable. The archived
[Round 2 configuration and record](https://github.com/eaglevisiondigital/theboss/tree/11e69769489e9ae8f9b44aecdb4f4be6a27a61ab/engage/video-stats/r2-e2e)
and the Round 2 integration checkout regenerated the original 79,057-byte,
48-second MP4. Both rounds recorded SHA-256
`deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`.
All four 8-minute scoreboard quarters are represented. The fixture uses
repository-generated media and reference data. The upload was the qualified
fixed stats source `stats-1` with a separate watch source. Round 2's
release hints were translated into fixture observations for the Round 3
tracker. Player recognition on real footage remains unmeasured.

## Review and grading

The agent operated the actual Chromium review screen with the imported
draft and the bound MP4. The timed review covered 48.000 seconds of
playback and 15 exact event-to-video seeks. The [reviewer action log](reviewer-action-log.json)
records 8 corrections, 16 confirmations, 1 deletion using the exclude
control, 2 adds and 1 certification. The reviewer deleted and re-entered
the missed three-pointer at 5 seconds to exercise both controls. The
second add was the third-quarter free throw at 31 seconds, shown in
grayscale so it was missed by the orange-ball detector. That added one
away point. The certified result reconciled exactly to the expected
score and matched all generated reference box-score rows.

| Measure | R2 archived result | R3 result |
| --- | ---: | ---: |
| Draft score, home–away | 16–3 | 16–3 |
| Certified score, home–away | 16–4 | 16–4 |
| Draft attempts matched to the synthetic reference | 15/16 | 15/16 |
| Draft scoring plays covered | 11/12 | 11/12 |
| Reviewed scoring plays covered | 12/12 | 12/12 |
| OCR anchors matched to the synthetic reference | 48/48 | 48/48 |
| Agent-operated active review, including playback | 50.969 s | 50.824 s |

The bundle summarizes the R2 draft as 16–4 and lists 12/12. The archived
R2 draft box score and accuracy record show 16–3 and 11/12 at the draft
stage. The certified results are 16–4 and 12/12. The table compares the
same stages using the same media and generated reference plays.

The [accuracy report](accuracy.json) lists all 48 OCR confidence values.
Their minimum, median and maximum were 0.882, 0.962 and 0.966. The eight
unattributed draft events were all home attempts. Four had duplicate
jersey 07 evidence at 3, 15, 27 and 39 seconds. Four had no usable jersey
hint at 9, 21, 33 and 45 seconds. The reviewer kept all eight team-only
in the official unattributed row. Shooter attribution matched 7/7
identifiable draft attempts and 8/8 identifiable reviewed attempts against
generated fixture hints.

[Draft run and anchors](run.json) · [Draft box score](draft-box-score.json) ·
[Reviewed events](reviewed-events.json) · [Certified box score](confirmed-box-score.json) ·
[Generated reference](truth.json) · [Runtime and exit results](console.txt)

## Measurements gated on Calvary's film and human stat book

- Measure per-category agreement for attempts and makes against the human
  stat book, and measure period, clock and score synchronization against
  human-reviewed video references.
- Measure shot-attempt precision and recall separately against the 95%
  pilot targets.
- Measure shooter attribution on identifiable matched attempts against the
  95% pilot target, with ambiguous attempts recorded separately.
- Measure exact post-review agreement against the human stat book.
- Measure the median active review time from human scorekeepers against the
  pilot gate of 5 minutes or less.

Those results await the supplied film, stat book and human review timing.
