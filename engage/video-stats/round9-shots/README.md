# Boss Stats Round 9 Shots verification

Boss Stats is a basketball post-game development preview inside Boss Engage.

The checkout points to `eaglevisiondigital/theboss`. R8-6 at `81d99d6797fe47834aae920da39f123d25e7b951` identifies `4c6b993bd4192ccd524693b130beae219de3e0d8` as its tested integrated application line. The remote advertises both SHAs. This handoff uses that integrated application line and the classification record from the independently verified R9-1 head `c310013d77dce954b88fa01756d943842b7b0103`. The HTML attachment SHA-256 matches `016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17`. [Checkout and fixture receipts](checkout.txt) · [R8-6 closing record](https://github.com/eaglevisiondigital/theboss/blob/81d99d6797fe47834aae920da39f123d25e7b951/engage/video-stats/round8-e2e/README.md) · [R9-1 classification record](https://github.com/eaglevisiondigital/theboss/blob/c310013d77dce954b88fa01756d943842b7b0103/engage/video-stats/round9-autopsy/README.md)

## S1c — FIXED AND RE-PROVEN

R9-1 assigned S1c as the sole remaining Shots code defect. Architecture ruling 5 requires retaining track identity through occlusion and reacquiring identity from a visible jersey number. The frozen V1 event contract permits unknown identity and requires any credited player to belong to the corresponding roster. [Frozen event clause](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/contracts.mjs#L59-L75)

Fix commit `ea6f50fd16b70e95ff7d10d44aaedc14e32ff948` lets a confirmed track survive up to 600 ms when its uniform merges out of segmentation. Reassociation requires a fresh matching jersey read, a plausible position projected from pre-gap motion, and a one-to-one match. Consecutive sightings retain their 400 ms association bound. A prediction supplies no sighting or possession evidence. Possession and roster attribution still require their independent evidence. [Fix](https://github.com/eaglevisiondigital/theboss/commit/ea6f50fd16b70e95ff7d10d44aaedc14e32ff948)

The exact R9-1 check was extracted unchanged from its verified commit and run against the fix. The generated overlap and separated SYNTHETIC clips match R9-1's committed SHA-256 receipts. The formerly broken track IDs for jerseys 12 and 23 both survive from the first confirmed observations to both confirmed observations after separation. The calibrated SYNTHETIC attempt at 5,000 ms credits `a1` with 0.65 player confidence. The duplicate-roster SYNTHETIC control yields null player, zero confidence and `ambiguous_jersey`. The uncalibrated SYNTHETIC control yields null player, zero confidence and `unresolved_shooter`. [R9-1 original command](https://github.com/eaglevisiondigital/theboss/blob/c310013d77dce954b88fa01756d943842b7b0103/engage/video-stats/round9-autopsy/s1c.txt) · [Complete fixed-run trace](s1c.txt)

```text
$ node engage/video-stats/round9-autopsy/s1c.mjs ../r9-2-s1c
SYNTHETIC acceptance {"overlapContinuity":{"12":true,"23":true},"overlapReleaseAttribution":true,"footageOnlyReleaseAttribution":false,"ambiguityAbstention":true}
Exit 0
```

## Regression proof

| Check | Result |
| --- | --- |
| Shots component suite | 9 tests passed, 0 failed, exit 0. [Command and output](component.txt) |
| Integrated suite | 38 tests passed, 0 failed, exit 0. [Command and output](integrated.txt) |
| S1a guard and S1b stationary-ball timing guard | Opaque jersey control returned SYNTHETIC `"verdict":"PASS"`. Timing control returned SYNTHETIC `"detectedTimes":[3000,5000,7000,9000]` and `"ballDetectionVerdict":"PASS"`. Both exited 0. R9-4 owns continuation of the established S1a acceptance record. [Commands and output](optical.txt) |
| Current Shots browser acceptance | All three SYNTHETIC scenarios passed. Qualified Stats source remained separate from watch. The owning scorekeeper received HTTP 200 and wrong-team access returned HTTP 403. The unique track qualified for attribution and the ambiguous jersey remained unattributed through certification. All three dimensions matched R6. Pixel differences in source, unique and ambiguous captures were 92, 23 and 849 respectively. [Command and assertions](browser.txt) · [Comparison](screens.txt) · [Fresh captures](screens/) |

S2 remains **UNCLASSIFIED**, classification **INCOMPLETE**. Lane 9's Round 4 task-record custodian owns the original screenshot assertions, images, seed, rendering target and failed observations. The three current browser captures establish current acceptance scenarios. The historical exact replay has no known executable inputs. [R9-1 record](https://github.com/eaglevisiondigital/theboss/blob/c310013d77dce954b88fa01756d943842b7b0103/engage/video-stats/round9-autopsy/README.md)
