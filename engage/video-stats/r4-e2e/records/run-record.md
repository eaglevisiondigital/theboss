# R4-3 end-to-end run

Boss Stats is a basketball post-game development preview inside Boss Engage.

**Pipeline head** `211fd379ad06e35b69a7588b117e16c1097127bd`

**Game** `r2-full-synthetic-game` · **Run** `r4-full-synthetic`

All three runs use four synthetic 8-minute scoreboard quarters compressed
to 48 seconds. Round 4 regenerated the 79,057-byte MP4 with the Round 2
renderer at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. The regenerated
SHA-256 matched both archives,
`deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`.
The review preview checked the uploaded clip digest and the stats source
was separate from the watch source.

| Measurement on the synthetic game | R2 | R3 | R4 |
| --- | ---: | ---: | ---: |
| Draft points, home–away | 16–3 | 16–3 | 16–4 |
| Certified points, home–away | 16–4 | 16–4 | 16–4 |
| Draft scoring plays covered | 11/12 | 11/12 | 12/12 |
| Reviewed scoring plays covered | 12/12 | 12/12 | 12/12 |
| OCR matched against generated anchors | 48/48 | 48/48 | 48/48 |
| Agent-operated active review | 50.969 s | 50.824 s | 50.748 s |

**EXPLAINED NON-REGRESSION.** The archived Round 2 and 3 drafts both scored
16–3. The apparent one-point difference in the bundle compares a certified
line with a draft line. Both older drafts missed the same third-quarter free
throw because the fixture displays it in grayscale. [Archived event comparison](comparison.md)

Round 4 used the original fixture court and
geometry-based synthetic release hints, with a footage-derived motion
fallback enabled for rows 80–359 of the 640 × 360 decoded frame. The
fallback supplied eight ball observations during the desaturated interval,
31.0–31.7 s. That enabled
`draft-shot-31000`, a made away free throw at 31,000 ms in period 3.
In this fixture the recovered position activates the corresponding release
hint, which supplies away side, jersey `00` (roster player `a1`) and free
throw context. The motion signal supplies ball position. [Motion observations](motion-observations.json) · [Draft run](run.json)

## Review and grading

The agent exercised the actual Chromium review controls with fixture guidance.
The timed pass played all 48.000 seconds, checked each of the 16 exact row
seeks and logged 8 corrections, 16 confirmations, 1 deletion, 1 add and 1
certification. The reviewer deleted the first-quarter missed three-pointer
at 5,000 ms and re-entered it as an equivalent reviewer event to exercise
both controls. The recovered 31,000 ms event was confirmed. Draft, confirmed
and expected scores reconciled at 16–4. [Reviewer actions and seeks](reviewer-action-log.json) · [Post-review events](reviewed-events.json) · [Draft box score](draft-box-score.json) · [Confirmed box score](confirmed-box-score.json)

With the certified review as the comparison basis, draft scoring-play
coverage was 12/12. The OCR confidence distribution had 48 entries with
min 0.882, median 0.962 and max 0.966. All eight unattributed draft
attempts originated from the model and belonged to home. Four had duplicate
jersey `07` evidence at 3, 15, 27 and 39 seconds. Four had no usable shooter
evidence at 9, 21, 33 and 45 seconds. Review retained those eight attempts
in the team-only row. [Grade using the certified review](accuracy-without-reference.json)

Against generated fixture references, the draft matched 16/16 attempts,
12/12 makes, 48/48 OCR anchors and 8/8 identifiable shooter hints. The
confirmed synthetic box score matched the generated reference exactly.
These results apply to the synthetic data. Real accuracy proof awaits the
Calvary game film and human stat book. [Generated references](truth.json) · [Synthetic fixture grade](accuracy.json)

## Runtime evidence

The archive includes the exact pipeline SHA, tool versions, media receipt
and browser output. The final integrated suite at that SHA passed
39/39. [Run console](console.txt) · [Integrated test output](integrated-tests.txt) · [Reproduction commands](../README.md)

The live post-game YouTube path has a separate evidence record for provider
metadata, browser playback and decoder access. [YouTube remainder](youtube.md)
