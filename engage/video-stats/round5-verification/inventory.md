# Round 5 full inventory and Round 3 reconciliation

Each row uses the exact item title in the R2-1 component transcript at `d47586b0`. The R2-1 narrative audits supplied separate functional findings, addressed in the [verification record](README.md#functional-findings). Shared contract tests recur in their original component inventories and were executed once per integrated command. All 48 rows contain the actual R5-1 result on `4821675f2ae790d37f8b9529b69bd5310990885f`.

The rightmost column settles the R3/R4 reconciliation. **Retained in targeted scope** means the original title ran in both R3 invocations. **Re-scoped to integrated coverage** means R3 ran the original test in its shared integrated suite and left it outside that component’s targeted count. The published R4-1 artifact at `da777a8` supplies these dispositions, and the R3 transcripts confirm them. No original item was merged, split or left unreconciled.

## Ingest

[R3 targeted transcript](../round3-completion/ingest.txt) · [R3 integrated transcript](../round3-completion/integrated.txt) · [R5 integrated transcript](integrated.txt)

| # | R2-1 item | V1 clause and behavior | R5 verdict and direct test output | R3 scope and R4-1 disposition |
| ---: | --- | --- | --- | --- |
| 1 | upload stores bytes and attaches the validated source to the game | contracts.mjs:21–56 and ingest.mjs attachment path. Uploaded bytes stored and selected stats source keyed to scoped game. | **PASS** · `✔ … (13.969281ms)` | Retained in targeted scope (`✔ … (43.358061ms)`) and integrated suite. |
| 2 | only accepts ready recordings under the connected YouTube channel | contracts.mjs:36–56 and ingest.mjs YouTube attachment path. Authorized channel and completed recording. | **PASS** · `✔ … (9.322146ms)` | Retained in targeted scope (`✔ … (2.423005ms)`) and integrated suite. |
| 3 | checks the team grant and fixed-view requirement before external I/O | contracts.mjs:29–55 and ingest.mjs authorization gates. Owning team and qualified view checked before I/O. | **PASS** · `✔ … (0.51117ms)` | Retained in targeted scope (`✔ … (5.963827ms)`) and integrated suite. |
| 4 | uses compare-and-set to prevent simultaneous attachments from overwriting each other | contracts.mjs:23–26 and ingest.mjs save path. Scoped game revision compare-and-set. | **PASS** · `✔ … (0.707315ms)` | Retained in targeted scope (`✔ … (0.547276ms)`) and integrated suite. |
| 5 | parses supported YouTube links and rejects host lookalikes and ambiguous IDs | contracts.mjs:37–45 and ingest-adapters.mjs. Validate provider reference before attaching. | **PASS** · `✔ … (0.4844ms)` | Retained in targeted scope (`✔ … (0.376849ms)`) and integrated suite. |
| 6 | YouTube lookup binds its metadata to the requested video and parses its duration | contracts.mjs:37–50 and ingest-adapters.mjs. Controlled metadata references requested recording and bounds segment. | **PASS** · `✔ … (0.866085ms)` | Retained in targeted scope (`✔ … (1.255794ms)`) and integrated suite. |
| 7 | requires a separate watch source and qualified stats source | contracts.mjs:21–56 and review.mjs:56–62. Selected qualified stats and distinct watch. | **PASS** · `✔ … (3.096694ms)` | Re-scoped to integrated coverage (`✔ … (3.495504ms)`). |
| 8 | applies org, owning-team and explicit scorekeeper policy on the server | review.mjs:20–33,48–52,56–62,95–103. Scoped owning-team scorekeeper and separately authorized official reads. | **PASS** · `✔ … (0.75676ms)` | Re-scoped to integrated coverage (`✔ … (1.559193ms)`). |
| 9 | rejects stale revisions and replays commands without a second mutation | contracts.mjs:89–99 and review.mjs:125–157. Run/event revisions and idempotent authorized replay. | **PASS** · `✔ … (1.44723ms)` | Re-scoped to integrated coverage (`✔ … (2.780324ms)`). |
| 10 | gates certification on attribution, coverage and exact reconciliation | review.mjs:143–153,173–182 and box-score.mjs:23–25. Completed confirmed events, reasoned attribution, coverage, exact team score. | **PASS** · `✔ … (1.730417ms)` | Re-scoped to integrated coverage (`✔ … (6.021303ms)`). |
| 11 | certifies the exact box score and preserves certified clip and score revisions | review.mjs:143–153,185–203 and box-score.mjs:28–56. Exact revisioned score and linked highlights, including team-only points. | **PASS** · `✔ … (2.71524ms)` | Re-scoped to integrated coverage (`✔ … (2.912764ms)`). |
| 12 | checked-in UI fixture matches the server outputs | review.mjs:95–122 and box-score.mjs:28–56. Preview fixture matches draft and official output. | **PASS** · `✔ … (1.499739ms)` | Re-scoped to integrated coverage (`✔ … (2.352008ms)`). |

## OCR

[R3 targeted transcript](../round3-remediation/ocr.txt) · [R3 integrated transcript](../round3-remediation/integrated.txt) · [R5 integrated transcript](integrated.txt)

| # | R2-1 item | V1 clause and behavior | R5 verdict and direct test output | R3 scope and R4-1 disposition |
| ---: | --- | --- | --- | --- |
| 1 | requires a separate watch source and qualified stats source | contracts.mjs:21–56 and review.mjs:56–62. Selected qualified stats and distinct watch. | **PASS** · `✔ … (3.096694ms)` | Re-scoped to integrated coverage (`✔ … (2.673523ms)`). |
| 2 | applies org, owning-team and explicit scorekeeper policy on the server | review.mjs:20–33,48–52,56–62,95–103. Scoped owning-team scorekeeper and separately authorized official reads. | **PASS** · `✔ … (0.75676ms)` | Re-scoped to integrated coverage (`✔ … (0.917364ms)`). |
| 3 | rejects stale revisions and replays commands without a second mutation | contracts.mjs:89–99 and review.mjs:125–157. Run/event revisions and idempotent authorized replay. | **PASS** · `✔ … (1.44723ms)` | Re-scoped to integrated coverage (`✔ … (1.442696ms)`). |
| 4 | gates certification on attribution, coverage and exact reconciliation | review.mjs:143–153,173–182 and box-score.mjs:23–25. Completed confirmed events, reasoned attribution, coverage, exact team score. | **PASS** · `✔ … (1.730417ms)` | Re-scoped to integrated coverage (`✔ … (2.324847ms)`). |
| 5 | certifies the exact box score and preserves certified clip and score revisions | review.mjs:143–153,185–203 and box-score.mjs:28–56. Exact revisioned score and linked highlights, including team-only points. | **PASS** · `✔ … (2.71524ms)` | Re-scoped to integrated coverage (`✔ … (1.884283ms)`). |
| 6 | checked-in UI fixture matches the server outputs | review.mjs:95–122 and box-score.mjs:28–56. Preview fixture matches draft and official output. | **PASS** · `✔ … (1.499739ms)` | Re-scoped to integrated coverage (`✔ … (1.217477ms)`). |
| 7 | reads period, clock and score from synthetic video at the contract media timestamps | contracts.mjs:78–87 and scoreboard-ocr.mjs:56–99,107–127. Decoded media-time anchors and timed v1 events. | **PASS** · `✔ … (4770.766816ms)` | Retained in targeted scope (`✔ … (6659.752503ms)`) and integrated suite. |
| 8 | interpolates running clocks and skips discontinuities | contracts.mjs:59–87 and scoreboard-ocr.mjs:107–138. Aligned clock skips cross-period and overlong windows. | **PASS** · `✔ … (0.940657ms)` | Retained in targeted scope (`✔ … (0.993669ms)`) and integrated suite. |

## Shots

[R3 targeted transcript](../round3-remediation/shots.txt) · [R3 integrated transcript](../round3-remediation/integrated.txt) · [R5 integrated transcript](integrated.txt)

| # | R2-1 item | V1 clause and behavior | R5 verdict and direct test output | R3 scope and R4-1 disposition |
| ---: | --- | --- | --- | --- |
| 1 | requires a separate watch source and qualified stats source | contracts.mjs:21–56 and review.mjs:56–62. Selected qualified stats and distinct watch. | **PASS** · `✔ … (3.096694ms)` | Re-scoped to integrated coverage (`✔ … (2.673523ms)`). |
| 2 | applies org, owning-team and explicit scorekeeper policy on the server | review.mjs:20–33,48–52,56–62,95–103. Scoped owning-team scorekeeper and separately authorized official reads. | **PASS** · `✔ … (0.75676ms)` | Re-scoped to integrated coverage (`✔ … (0.917364ms)`). |
| 3 | rejects stale revisions and replays commands without a second mutation | contracts.mjs:89–99 and review.mjs:125–157. Run/event revisions and idempotent authorized replay. | **PASS** · `✔ … (1.44723ms)` | Re-scoped to integrated coverage (`✔ … (1.442696ms)`). |
| 4 | gates certification on attribution, coverage and exact reconciliation | review.mjs:143–153,173–182 and box-score.mjs:23–25. Completed confirmed events, reasoned attribution, coverage, exact team score. | **PASS** · `✔ … (1.730417ms)` | Re-scoped to integrated coverage (`✔ … (2.324847ms)`). |
| 5 | certifies the exact box score and preserves certified clip and score revisions | review.mjs:143–153,185–203 and box-score.mjs:28–56. Exact revisioned score and linked highlights, including team-only points. | **PASS** · `✔ … (2.71524ms)` | Re-scoped to integrated coverage (`✔ … (1.884283ms)`). |
| 6 | checked-in UI fixture matches the server outputs | review.mjs:95–122 and box-score.mjs:28–56. Preview fixture matches draft and official output. | **PASS** · `✔ … (1.499739ms)` | Re-scoped to integrated coverage (`✔ … (1.217477ms)`). |
| 7 | detects and projects attempts from rendered fixed-view RGB trajectories | contracts.mjs:59–87 and shot-draft.mjs:122–174. Fixed-view calibrated shots, scoped anchors, v1 pending model events. | **PASS** · `✔ … (327.315257ms)` | Retained in targeted scope (`✔ … (363.347737ms)`) and integrated suite. |
| 8 | keeps outcome and attribution uncertain when the descending ball is obscured | contracts.mjs:59–75 and shot-draft.mjs:100–113,152–173. Preserve uncertainty when observations cannot resolve the shot. | **PASS** · `✔ … (75.351498ms)` | Retained in targeted scope (`✔ … (90.179952ms)`) and integrated suite. |
| 9 | separates two shots when the tracked ball stays visible between attempts | contracts.mjs:59–72 and shot-draft.mjs:188–207. Distinct timestamped attempts after a fresh rise. | **PASS** · `✔ … (69.140302ms)` | Retained in targeted scope (`✔ … (88.54142ms)`) and integrated suite. |
| 10 | decodes an encoded post-game clip and emits v1 attempts at media timestamps | contracts.mjs:21–76 and shot-video.mjs:78–128. Encode/decode media offsets and draft shot timestamps. | **PASS** · `✔ … (640.90097ms)` | Retained in targeted scope (`✔ … (1509.443584ms)`) and integrated suite. |

## Review

[R3 targeted transcript](../round3-remediation/review.txt) · [R3 integrated transcript](../round3-remediation/integrated.txt) · [R5 integrated transcript](integrated.txt)

| # | R2-1 item | V1 clause and behavior | R5 verdict and direct test output | R3 scope and R4-1 disposition |
| ---: | --- | --- | --- | --- |
| 1 | starts a review from developer-supplied draft events and OCR anchors | contracts.mjs:59–87 and review.mjs:56–92. Scoped acquisition of model events and OCR anchors. | **PASS** · `✔ … (5.41038ms)` | Retained in targeted scope (`✔ … (4.553769ms)`) and integrated suite. |
| 2 | rejects foreign, confirmed, duplicate and unanchored draft events before starting a run | contracts.mjs:59–87 and review.mjs:68–85. Scope, pending provenance, uniqueness, anchor referential integrity. | **PASS** · `✔ … (1.20868ms)` | Retained in targeted scope (`✔ … (1.275554ms)`) and integrated suite. |
| 3 | requires a separate watch source and qualified stats source | contracts.mjs:21–56 and review.mjs:56–62. Selected qualified stats and distinct watch. | **PASS** · `✔ … (3.096694ms)` | Retained in targeted scope (`✔ … (3.52682ms)`) and integrated suite. |
| 4 | applies org, owning-team and explicit scorekeeper policy on the server | review.mjs:20–33,48–52,56–62,95–103. Scoped owning-team scorekeeper and separately authorized official reads. | **PASS** · `✔ … (0.75676ms)` | Retained in targeted scope (`✔ … (1.074701ms)`) and integrated suite. |
| 5 | rejects stale revisions and replays commands without a second mutation | contracts.mjs:89–99 and review.mjs:125–157. Run/event revisions and idempotent authorized replay. | **PASS** · `✔ … (1.44723ms)` | Retained in targeted scope (`✔ … (1.896661ms)`) and integrated suite. |
| 6 | gates certification on attribution, coverage and exact reconciliation | review.mjs:143–153,173–182 and box-score.mjs:23–25. Completed confirmed events, reasoned attribution, coverage, exact team score. | **PASS** · `✔ … (1.730417ms)` | Retained in targeted scope (`✔ … (3.689826ms)`) and integrated suite. |
| 7 | certifies the exact box score and preserves certified clip and score revisions | review.mjs:143–153,185–203 and box-score.mjs:28–56. Exact revisioned score and linked highlights, including team-only points. | **PASS** · `✔ … (2.71524ms)` | Retained in targeted scope (`✔ … (2.074789ms)`) and integrated suite. |
| 8 | checked-in UI fixture matches the server outputs | review.mjs:95–122 and box-score.mjs:28–56. Preview fixture matches draft and official output. | **PASS** · `✔ … (1.499739ms)` | Retained in targeted scope (`✔ … (1.371338ms)`) and integrated suite. |

## Accuracy

[R3 targeted transcript](../round3-completion/accuracy.txt) · [R3 integrated transcript](../round3-completion/integrated.txt) · [R5 integrated transcript](integrated.txt)

| # | R2-1 item | V1 clause and behavior | R5 verdict and direct test output | R3 scope and R4-1 disposition |
| ---: | --- | --- | --- | --- |
| 1 | frozen synthetic fixture agrees with the independently authored shot and score book | contracts.mjs:59–87 and accuracy.mjs:124–171. Attempts, makes and scoreboard synchronization agree with the generated fixture. | **PASS** · `✔ … (3.005908ms)` | Retained in targeted scope (`✔ … (27.151551ms)`) and integrated suite. |
| 2 | one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings | contracts.mjs:59–87 and accuracy.mjs:23–78,140–171. Inclusive candidate pairs cannot be counted twice. | **PASS** · `✔ … (0.445812ms)` | Retained in targeted scope (`✔ … (0.877904ms)`) and integrated suite. |
| 3 | timestamp tolerance is inclusive and matching reassigns competing candidates | contracts.mjs:59–87 and accuracy.mjs:23–78,140–171. Timing tolerance and competing observations. | **PASS** · `✔ … (0.631762ms)` | Retained in targeted scope (`✔ … (2.919645ms)`) and integrated suite. |
| 4 | bad scope and empty observations have explicit outcomes | contracts.mjs:16–19,59–87 and accuracy.mjs:124–171. Scope rejection and empty metric result. | **PASS** · `✔ … (0.653374ms)` | Retained in targeted scope (`✔ … (5.549862ms)`) and integrated suite. |
| 5 | requires a separate watch source and qualified stats source | contracts.mjs:21–56 and review.mjs:56–62. Selected qualified stats and distinct watch. | **PASS** · `✔ … (3.096694ms)` | Re-scoped to integrated coverage (`✔ … (3.495504ms)`). |
| 6 | applies org, owning-team and explicit scorekeeper policy on the server | review.mjs:20–33,48–52,56–62,95–103. Scoped owning-team scorekeeper and separately authorized official reads. | **PASS** · `✔ … (0.75676ms)` | Re-scoped to integrated coverage (`✔ … (1.559193ms)`). |
| 7 | rejects stale revisions and replays commands without a second mutation | contracts.mjs:89–99 and review.mjs:125–157. Run/event revisions and idempotent authorized replay. | **PASS** · `✔ … (1.44723ms)` | Re-scoped to integrated coverage (`✔ … (2.780324ms)`). |
| 8 | gates certification on attribution, coverage and exact reconciliation | review.mjs:143–153,173–182 and box-score.mjs:23–25. Completed confirmed events, reasoned attribution, coverage, exact team score. | **PASS** · `✔ … (1.730417ms)` | Re-scoped to integrated coverage (`✔ … (6.021303ms)`). |
| 9 | certifies the exact box score and preserves certified clip and score revisions | review.mjs:143–153,185–203 and box-score.mjs:28–56. Exact revisioned score and linked highlights, including team-only points. | **PASS** · `✔ … (2.71524ms)` | Re-scoped to integrated coverage (`✔ … (2.912764ms)`). |
| 10 | checked-in UI fixture matches the server outputs | review.mjs:95–122 and box-score.mjs:28–56. Preview fixture matches draft and official output. | **PASS** · `✔ … (1.499739ms)` | Re-scoped to integrated coverage (`✔ … (2.352008ms)`). |

## Targeted count differences

The rows above account for every original inventory item. The extra R3 tests below explain the remainder in each targeted count and are additional coverage. R4-1 records them as added titles. The R3 records contain no attribution of those titles to a merge, split or replacement of an original item.

| Component | R2-1 entries | R3 targeted pass count | Re-scoped to integrated coverage | Added R3 targeted tests | Unreconciled |
| --- | ---: | ---: | ---: | --- | ---: |
| Ingest | 12 | 10/10 | 6 | `✔ attaches an inspected local video and preserves the scoped revision across host restarts (536.692275ms)`<br>`✔ a connected-channel completed YouTube link uses the same persistent compare-and-set (18.335591ms)`<br>`✔ preview host rejects bad upload before publishing an attachment and checks ownership (245.700446ms)`<br>`✔ pipeline refuses a mismatched resolver before analysis (17.615321ms)` | 0 |
| OCR | 8 | 2/2 | 6 |  | 0 |
| Shots | 10 | 7/7 | 6 | `✔ attributes a shooter only with positive release evidence for a unique jersey on that side (84.510334ms)`<br>`✔ carries a unique jersey by track through brief occlusion and reacquires after expiry (2.342058ms)`<br>`✔ does not interpolate a game clock increase across a short shot anchor bracket (207.505904ms)` | 0 |
| Review | 8 | 9/9 | 0 | `✔ rejects extra draft data and attribution that bypasses the reviewer (0.880308ms)` | 0 |
| Accuracy | 10 | 8/8 | 6 | `✔ grades null draft shooters as incorrect on identifiable matched attempts (0.587506ms)`<br>`✔ reports score deltas, OCR confidence, coverage, and review time (2.090905ms)`<br>`✔ shooter grading follows the closest shot pairing independently of input order and shooter IDs (0.471211ms)`<br>`✔ grades the certified run and keeps external agreement conditional on an independent reference (2.854146ms)` | 0 |

The R4-1 published record identifies zero unreconciled R2-1 items. These reconciliations are against its committed GitHub inventory and the actual R3 command output. The standalone R4 task transcript was unavailable in this workspace. R4’s 39-entry discovery command includes `test-media-scoreboard.mjs`, a fixture module that registers no authored tests. R5’s explicit test glob ran 38 authored tests.
