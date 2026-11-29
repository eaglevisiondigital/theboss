# Boss Stats Round 8 Shots verification

Boss Stats is a basketball post-game development preview inside Boss Engage.

The [GitHub-verified Round 8 autopsy](https://github.com/eaglevisiondigital/theboss/blob/947b6bebe7007764188b7adc208cf28a34d6ffd5/engage/video-stats/round8-autopsy/README.md) assigns **zero remaining Shots code defects**. This branch uses the tested Round 7 pipeline `17883573dbd3cebb58fd619fadcd9dcaf021327a`, named in the [Round 7 closing record](https://github.com/eaglevisiondigital/theboss/blob/bdb298577da1af873762e5dc72be83cc0c98244b/engage/video-stats/round7-e2e/README.md). The remote and canonical fixture receipt are recorded in [checkout.txt](checkout.txt).

| Item | Scope and evidence |
| --- | --- |
| S1a | **ACCEPTANCE DEFECT**, corrected and re-proven in Round 7. The corrected identity control passes again. Without the private fixture template, all four SYNTHETIC attempts have null player identity and zero player confidence. The intentionally calibrated positive control recognizes `a1` at 5,000 ms. R8-4 owns the closing verification. [Corrected acceptance output](opaque-jersey.txt) |
| S1b | Historical **CODE DEFECT**, **FIXED AND RE-PROVEN** in R7-2, integrated as `113ff360c7b0ac83542468ecc3e4018cfc88f62c`. Fresh output gives SYNTHETIC `"detectedTimes":[3000,5000,7000,9000]`, includes the formerly missing SYNTHETIC 5,000 ms attempt, leaves its shooter null with zero confidence, and prints `"ballDetectionVerdict":"PASS"`. [Optical controls](optical-controls.txt) |
| S1c | **UNCLASSIFIED** and **INCOMPLETE**. Lane 9 owns the missing qualified clip with readable roster numbers, independently labeled player tracks through overlap, a release target, and an ambiguity control. The inherited calibrated capture demonstrates only the named controlled cases. |
| S2 | **UNCLASSIFIED** and **INCOMPLETE**. The Lane 9 Round 4 task-record custodian owns the missing original screenshot assertions, images, seeds, rendering target and failed observations. The current captures do not reproduce the missing original Round 4 checks. |

The current acceptance rerun covers qualified fixed-view source separation, owning-team access, calibrated short-gap continuity and ambiguous jersey abstention. The SYNTHETIC footage-only rerun produced 16 attempts with zero named shooters and retained the unresolved motion-shutter attempt at 31,000 ms. [Browser command and output](browser.txt) · [Capture comparison](screens.txt)

| Remaining code fix closing state | Shots |
| --- | ---: |
| FIXED AND RE-PROVEN | 0 |
| CONTRACT CHANGE FLAGGED | 0 |
| FIX FAILED | 0 |

This handoff commits evidence for the zero-assignment path. [Shots component suite](component.txt) · [Integrated suite](integrated.txt)

The three current screenshots were reproduced and compared with the committed R6 captures. **PASS** for their scenario assertions in the fresh Chromium run. Pixel comparison found 810, 1,181 and 1,059 differing pixels respectively, with unchanged image dimensions. The measured difference bounds and capture files are preserved alongside the browser assertions. These images establish the current acceptance evidence only.

The Shots component command returned `tests 9, pass 9, fail 0` and the integrated command returned `tests 38, pass 38, fail 0`. Both exited zero.
