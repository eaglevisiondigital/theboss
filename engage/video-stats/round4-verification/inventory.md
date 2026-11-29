# Round 4 inventory and Round 3 reconciliation

Round 2 records at `d47586b0` contain narrative findings and passing test transcripts. The only published item lists with cardinalities 12, 8, 10, 8 and 10 are the authored test cases. These rows reproduce those lists in their recorded order. The second OCR transcript excludes the automatically discovered fixture helper. The accuracy inventory comes from the detached component suite before its separate composed smoke run. Repeated inherited contract cases count once within each component and ran once in the shared integrated suite. Follow-up checks for narrative findings are in the [verification record](README.md#narrative-findings).

## Ingest

R3-2 targeted suite 10/10. Four additional tests: persistent video attachment across host restarts, controlled linked-video persistent CAS, denial/readability before publication, and mismatched resolver before analysis. [Targeted transcript](../round3-completion/ingest.txt) · [integrated transcript](../round3-completion/integrated.txt)

| # | R2-1 item, exact recorded title | V1 clause and check | R4 re-run | Round 3 disposition |
| ---: | --- | --- | --- | --- |
| 1 | upload stores bytes and attaches the validated source to the game | contracts.mjs:21–56 and ingest.mjs attachment path. Uploaded bytes stored and selected stats source keyed to scoped game. | PASS (13.35022ms) | Retained in targeted suite (43.358061ms). |
| 2 | only accepts ready recordings under the connected YouTube channel | contracts.mjs:36–56 and ingest.mjs YouTube attachment path. Authorized channel and completed recording. | PASS (2.896664ms) | Retained in targeted suite (2.423005ms). |
| 3 | checks the team grant and fixed-view requirement before external I/O | contracts.mjs:29–55 and ingest.mjs authorization gates. Owning team and qualified view checked before I/O. | PASS (0.680015ms) | Retained in targeted suite (5.963827ms). |
| 4 | uses compare-and-set to prevent simultaneous attachments from overwriting each other | contracts.mjs:23–26 and ingest.mjs save path. Scoped game revision compare-and-set. | PASS (0.775248ms) | Retained in targeted suite (0.547276ms). |
| 5 | parses supported YouTube links and rejects host lookalikes and ambiguous IDs | contracts.mjs:37–45 and ingest-adapters.mjs. Validate provider reference before attaching. | PASS (0.513013ms) | Retained in targeted suite (0.376849ms). |
| 6 | YouTube lookup binds its metadata to the requested video and parses its duration | contracts.mjs:37–50 and ingest-adapters.mjs. Controlled metadata references requested recording and bounds segment. | PASS (0.93618ms) | Retained in targeted suite (1.255794ms). |
| 7 | requires a separate watch source and qualified stats source | contracts.mjs:21–56 and review.mjs:56–62. Selected qualified stats and distinct watch. | PASS (3.789728ms) | Retained in the integrated suite (3.495504ms). Absent from this component’s targeted command. |
| 8 | applies org, owning-team and explicit scorekeeper policy on the server | review.mjs:20–33,48–52,56–62,95–103. Scoped owning-team scorekeeper and separately authorized official reads. | PASS (2.268798ms) | Retained in the integrated suite (1.559193ms). Absent from this component’s targeted command. |
| 9 | rejects stale revisions and replays commands without a second mutation | contracts.mjs:89–99 and review.mjs:125–157. Run/event revisions and idempotent authorized replay. | PASS (1.40079ms) | Retained in the integrated suite (2.780324ms). Absent from this component’s targeted command. |
| 10 | gates certification on attribution, coverage and exact reconciliation | review.mjs:143–153,173–182 and box-score.mjs:23–25. Completed confirmed events, reasoned attribution, coverage, exact team score. | PASS (2.231721ms) | Retained in the integrated suite (6.021303ms). Absent from this component’s targeted command. |
| 11 | certifies the exact box score and preserves certified clip and score revisions | review.mjs:143–153,185–203 and box-score.mjs:28–56. Exact revisioned score and linked highlights, including team-only points. | PASS (1.889756ms) | Retained in the integrated suite (2.912764ms). Absent from this component’s targeted command. |
| 12 | checked-in UI fixture matches the server outputs | review.mjs:95–122 and box-score.mjs:28–56. Preview fixture matches draft and official output. | PASS (1.156392ms) | Retained in the integrated suite (2.352008ms). Absent from this component’s targeted command. |

Additional Round 3 tests are recorded as separate titles. The prior records do not identify them as merges, splits, or replacements for any R2-1 item.

- attaches an inspected local video and preserves the scoped revision across host restarts (536.692275ms in Round 3, 342.028805ms in Round 4).
- a connected-channel completed YouTube link uses the same persistent compare-and-set (18.335591ms in Round 3, 9.140354ms in Round 4).
- preview host rejects bad upload before publishing an attachment and checks ownership (245.700446ms in Round 3, 72.425586ms in Round 4).
- pipeline refuses a mismatched resolver before analysis (17.615321ms in Round 3, 4.984629ms in Round 4).

## OCR

R3-1 targeted suite 2/2. No additional title in the R3-1 OCR invocation. Two targeted cases retained. [Targeted transcript](../round3-remediation/ocr.txt) · [integrated transcript](../round3-remediation/integrated.txt)

| # | R2-1 item, exact recorded title | V1 clause and check | R4 re-run | Round 3 disposition |
| ---: | --- | --- | --- | --- |
| 1 | requires a separate watch source and qualified stats source | contracts.mjs:21–56 and review.mjs:56–62. Selected qualified stats and distinct watch. | PASS (3.789728ms) | Retained in the integrated suite (2.673523ms). Absent from this component’s targeted command. |
| 2 | applies org, owning-team and explicit scorekeeper policy on the server | review.mjs:20–33,48–52,56–62,95–103. Scoped owning-team scorekeeper and separately authorized official reads. | PASS (2.268798ms) | Retained in the integrated suite (0.917364ms). Absent from this component’s targeted command. |
| 3 | rejects stale revisions and replays commands without a second mutation | contracts.mjs:89–99 and review.mjs:125–157. Run/event revisions and idempotent authorized replay. | PASS (1.40079ms) | Retained in the integrated suite (1.442696ms). Absent from this component’s targeted command. |
| 4 | gates certification on attribution, coverage and exact reconciliation | review.mjs:143–153,173–182 and box-score.mjs:23–25. Completed confirmed events, reasoned attribution, coverage, exact team score. | PASS (2.231721ms) | Retained in the integrated suite (2.324847ms). Absent from this component’s targeted command. |
| 5 | certifies the exact box score and preserves certified clip and score revisions | review.mjs:143–153,185–203 and box-score.mjs:28–56. Exact revisioned score and linked highlights, including team-only points. | PASS (1.889756ms) | Retained in the integrated suite (1.884283ms). Absent from this component’s targeted command. |
| 6 | checked-in UI fixture matches the server outputs | review.mjs:95–122 and box-score.mjs:28–56. Preview fixture matches draft and official output. | PASS (1.156392ms) | Retained in the integrated suite (1.217477ms). Absent from this component’s targeted command. |
| 7 | reads period, clock and score from synthetic video at the contract media timestamps | contracts.mjs:78–87 and scoreboard-ocr.mjs:56–99,107–127. Decoded media-time anchors and timed v1 events. | PASS (4002.83142ms) | Retained in targeted suite (6659.752503ms). |
| 8 | interpolates running clocks and skips discontinuities | contracts.mjs:59–87 and scoreboard-ocr.mjs:107–138. Aligned clock skips cross-period and overlong windows. | PASS (0.605181ms) | Retained in targeted suite (0.993669ms). |

## Shots

R3-1 targeted suite 7/7. Three additional tests: positive unique-jersey attribution, track-memory occlusion and expiry, and rising-clock guard. [Targeted transcript](../round3-remediation/shots.txt) · [integrated transcript](../round3-remediation/integrated.txt)

| # | R2-1 item, exact recorded title | V1 clause and check | R4 re-run | Round 3 disposition |
| ---: | --- | --- | --- | --- |
| 1 | requires a separate watch source and qualified stats source | contracts.mjs:21–56 and review.mjs:56–62. Selected qualified stats and distinct watch. | PASS (3.789728ms) | Retained in the integrated suite (2.673523ms). Absent from this component’s targeted command. |
| 2 | applies org, owning-team and explicit scorekeeper policy on the server | review.mjs:20–33,48–52,56–62,95–103. Scoped owning-team scorekeeper and separately authorized official reads. | PASS (2.268798ms) | Retained in the integrated suite (0.917364ms). Absent from this component’s targeted command. |
| 3 | rejects stale revisions and replays commands without a second mutation | contracts.mjs:89–99 and review.mjs:125–157. Run/event revisions and idempotent authorized replay. | PASS (1.40079ms) | Retained in the integrated suite (1.442696ms). Absent from this component’s targeted command. |
| 4 | gates certification on attribution, coverage and exact reconciliation | review.mjs:143–153,173–182 and box-score.mjs:23–25. Completed confirmed events, reasoned attribution, coverage, exact team score. | PASS (2.231721ms) | Retained in the integrated suite (2.324847ms). Absent from this component’s targeted command. |
| 5 | certifies the exact box score and preserves certified clip and score revisions | review.mjs:143–153,185–203 and box-score.mjs:28–56. Exact revisioned score and linked highlights, including team-only points. | PASS (1.889756ms) | Retained in the integrated suite (1.884283ms). Absent from this component’s targeted command. |
| 6 | checked-in UI fixture matches the server outputs | review.mjs:95–122 and box-score.mjs:28–56. Preview fixture matches draft and official output. | PASS (1.156392ms) | Retained in the integrated suite (1.217477ms). Absent from this component’s targeted command. |
| 7 | detects and projects attempts from rendered fixed-view RGB trajectories | contracts.mjs:59–87 and shot-draft.mjs:122–174. Fixed-view calibrated shots, scoped anchors, v1 pending model events. | PASS (351.547894ms) | Retained in targeted suite (363.347737ms). |
| 8 | keeps outcome and attribution uncertain when the descending ball is obscured | contracts.mjs:59–75 and shot-draft.mjs:100–113,152–173. Preserve uncertainty when observations cannot resolve the shot. | PASS (68.615297ms) | Retained in targeted suite (90.179952ms). |
| 9 | separates two shots when the tracked ball stays visible between attempts | contracts.mjs:59–72 and shot-draft.mjs:188–207. Distinct timestamped attempts after a fresh rise. | PASS (70.291341ms) | Retained in targeted suite (88.54142ms). |
| 10 | decodes an encoded post-game clip and emits v1 attempts at media timestamps | contracts.mjs:21–76 and shot-video.mjs:78–128. Encode/decode media offsets and draft shot timestamps. | PASS (672.329189ms) | Retained in targeted suite (1509.443584ms). |

Additional Round 3 tests are recorded as separate titles. The prior records do not identify them as merges, splits, or replacements for any R2-1 item.

- attributes a shooter only with positive release evidence for a unique jersey on that side (84.510334ms in Round 3, 114.871809ms in Round 4).
- carries a unique jersey by track through brief occlusion and reacquires after expiry (2.342058ms in Round 3, 0.897772ms in Round 4).
- does not interpolate a game clock increase across a short shot anchor bracket (207.505904ms in Round 3, 84.239642ms in Round 4).

## Review

R3-1 targeted suite 9/9. One additional test: reject extra draft data and attribution that bypasses the reviewer. [Targeted transcript](../round3-remediation/review.txt) · [integrated transcript](../round3-remediation/integrated.txt)

| # | R2-1 item, exact recorded title | V1 clause and check | R4 re-run | Round 3 disposition |
| ---: | --- | --- | --- | --- |
| 1 | starts a review from developer-supplied draft events and OCR anchors | contracts.mjs:59–87 and review.mjs:56–92. Scoped acquisition of model events and OCR anchors. | PASS (5.807208ms) | Retained in targeted suite (4.553769ms). |
| 2 | rejects foreign, confirmed, duplicate and unanchored draft events before starting a run | contracts.mjs:59–87 and review.mjs:68–85. Scope, pending provenance, uniqueness, anchor referential integrity. | PASS (1.977669ms) | Retained in targeted suite (1.275554ms). |
| 3 | requires a separate watch source and qualified stats source | contracts.mjs:21–56 and review.mjs:56–62. Selected qualified stats and distinct watch. | PASS (3.789728ms) | Retained in targeted suite (3.52682ms). |
| 4 | applies org, owning-team and explicit scorekeeper policy on the server | review.mjs:20–33,48–52,56–62,95–103. Scoped owning-team scorekeeper and separately authorized official reads. | PASS (2.268798ms) | Retained in targeted suite (1.074701ms). |
| 5 | rejects stale revisions and replays commands without a second mutation | contracts.mjs:89–99 and review.mjs:125–157. Run/event revisions and idempotent authorized replay. | PASS (1.40079ms) | Retained in targeted suite (1.896661ms). |
| 6 | gates certification on attribution, coverage and exact reconciliation | review.mjs:143–153,173–182 and box-score.mjs:23–25. Completed confirmed events, reasoned attribution, coverage, exact team score. | PASS (2.231721ms) | Retained in targeted suite (3.689826ms). |
| 7 | certifies the exact box score and preserves certified clip and score revisions | review.mjs:143–153,185–203 and box-score.mjs:28–56. Exact revisioned score and linked highlights, including team-only points. | PASS (1.889756ms) | Retained in targeted suite (2.074789ms). |
| 8 | checked-in UI fixture matches the server outputs | review.mjs:95–122 and box-score.mjs:28–56. Preview fixture matches draft and official output. | PASS (1.156392ms) | Retained in targeted suite (1.371338ms). |

Additional Round 3 tests are recorded as separate titles. The prior records do not identify them as merges, splits, or replacements for any R2-1 item.

- rejects extra draft data and attribution that bypasses the reviewer (0.880308ms in Round 3, 1.180107ms in Round 4).

## Accuracy

R3-2 targeted suite 8/8. Four additional tests: null shooter scoring, preview metrics, stable shooter-pairing, and certified-run/external reference gating. [Targeted transcript](../round3-completion/accuracy.txt) · [integrated transcript](../round3-completion/integrated.txt)

| # | R2-1 item, exact recorded title | V1 clause and check | R4 re-run | Round 3 disposition |
| ---: | --- | --- | --- | --- |
| 1 | frozen synthetic fixture agrees with the independently authored shot and score book | contracts.mjs:59–87 and accuracy.mjs:124–171. Attempts, makes and scoreboard synchronization agree with the generated fixture. | PASS (4.887142ms) | Retained in targeted suite (27.151551ms). |
| 2 | one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings | contracts.mjs:59–87 and accuracy.mjs:23–78,140–171. Inclusive candidate pairs cannot be counted twice. | PASS (0.69067ms) | Retained in targeted suite (0.877904ms). |
| 3 | timestamp tolerance is inclusive and matching reassigns competing candidates | contracts.mjs:59–87 and accuracy.mjs:23–78,140–171. Timing tolerance and competing observations. | PASS (0.648607ms) | Retained in targeted suite (2.919645ms). |
| 4 | bad scope and empty observations have explicit outcomes | contracts.mjs:16–19,59–87 and accuracy.mjs:124–171. Scope rejection and empty metric result. | PASS (1.915075ms) | Retained in targeted suite (5.549862ms). |
| 5 | requires a separate watch source and qualified stats source | contracts.mjs:21–56 and review.mjs:56–62. Selected qualified stats and distinct watch. | PASS (3.789728ms) | Retained in the integrated suite (3.495504ms). Absent from this component’s targeted command. |
| 6 | applies org, owning-team and explicit scorekeeper policy on the server | review.mjs:20–33,48–52,56–62,95–103. Scoped owning-team scorekeeper and separately authorized official reads. | PASS (2.268798ms) | Retained in the integrated suite (1.559193ms). Absent from this component’s targeted command. |
| 7 | rejects stale revisions and replays commands without a second mutation | contracts.mjs:89–99 and review.mjs:125–157. Run/event revisions and idempotent authorized replay. | PASS (1.40079ms) | Retained in the integrated suite (2.780324ms). Absent from this component’s targeted command. |
| 8 | gates certification on attribution, coverage and exact reconciliation | review.mjs:143–153,173–182 and box-score.mjs:23–25. Completed confirmed events, reasoned attribution, coverage, exact team score. | PASS (2.231721ms) | Retained in the integrated suite (6.021303ms). Absent from this component’s targeted command. |
| 9 | certifies the exact box score and preserves certified clip and score revisions | review.mjs:143–153,185–203 and box-score.mjs:28–56. Exact revisioned score and linked highlights, including team-only points. | PASS (1.889756ms) | Retained in the integrated suite (2.912764ms). Absent from this component’s targeted command. |
| 10 | checked-in UI fixture matches the server outputs | review.mjs:95–122 and box-score.mjs:28–56. Preview fixture matches draft and official output. | PASS (1.156392ms) | Retained in the integrated suite (2.352008ms). Absent from this component’s targeted command. |

Additional Round 3 tests are recorded as separate titles. The prior records do not identify them as merges, splits, or replacements for any R2-1 item.

- grades null draft shooters as incorrect on identifiable matched attempts (0.587506ms in Round 3, 0.49774ms in Round 4).
- reports score deltas, OCR confidence, coverage, and review time (2.090905ms in Round 3, 1.024784ms in Round 4).
- shooter grading follows the closest shot pairing independently of input order and shooter IDs (0.471211ms in Round 3, 0.545762ms in Round 4).
- grades the certified run and keeps external agreement conditional on an independent reference (2.854146ms in Round 3, 2.666667ms in Round 4).
