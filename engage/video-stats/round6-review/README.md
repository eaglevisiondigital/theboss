# Boss Stats Round 6 Review

Boss Stats is a basketball post-game development preview inside Boss Engage.

**Verdict • STILL DEVIATES.** The connected development preview passed all eight reconciled inventory checks and the five named R5 acceptance scenarios. The actual Engage principal, permission and durable review integration remains with the BOSS ecosystem lane. The original R4 screenshot set failed reproduction because its source evidence remains unavailable.

## Checkout and authorities

Origin was `https://github.com/eaglevisiondigital/theboss.git`. The R5-6 closing run at `aee5b772bdb780616edf9667f46665ae9377a134` identifies the tested pipeline as `55727aba184a2da2c428c218579ed5e8f6051aa3`, with integrated application parent `728437db38949e6b51aa47cd279416b81f8eec84`. Round 6 used the tested pipeline head. The R5 local stale-draft remediation `7341525b21e6895bf8b9fe4b85b234d044208370` is on that line as `c17bba0fd7229ff4fab4a10caf5e93663b41f3f6`.

- R2-1 at `d47586b0443406fd74eeb4b8e86c7b54636c1996` records eight passing tests and five functional findings. R3-1 at `bc67b26882513d08fefffc3ad7c265b738f02c4d` retains the eight tests and adds a ninth for import validation. R3-1 closes the import schema, reviewer-only team attribution and populated ambiguous identity at `c6ec300`. It implements distinct media binding and coverage readiness at `c6ec300`, `8fc4867` and `14e0d7f`. R4-1 at `da777a81fc9e7f222707cc35e597dbc14e2cbc3c` confirms the uploaded-media case. The integrated path serves digest-bound media at `211fd37`.
- R5-1 at `3f11350d495cec637446f183f0ca97c674b537ed` reconciles all eight original Review titles and the R3 supplementary regression. Its component deviation is the external host boundary. R5-3 at `c764e33dd056523c1eb633e7ba84fa076317c93f` confirms all eight and the same host boundary, plus the historical screenshot evidence gap. R6 found one separate local presentation defect during scope review and fixed it at `60d5291`.
- The bundle uses the R2 and R3 pass counts alongside the component verdicts. The underlying records show passing tests in those counts, with the functional deviation findings accounted for separately below. The R2-1 inventory and R5-1 reconciliation govern the denominator.

## R2-1 inventory and R6 confirmation

R2 and R3 passed each of the eight original tests. R4-1 and R5-1 show the same eight checks and preserve the contract-specific dispositions. All eight test titles below reran in both the component and integrated commands. The R3 supplemental import regression reran too.

| Reconciled inventory item | V1 evidence and R6 disposition |
| --- | --- |
| starts a review from developer-supplied draft events and OCR anchors | **PASS**. `validateEvent` and `validateAnchor`; browser also compares connected events and draft score to the archived pipeline inputs before seeking 3,000 ms. |
| rejects foreign, confirmed, duplicate and unanchored draft events before starting a run | **PASS**. Import scope, state, uniqueness and referential checks. The supplemental regression also rejects surplus fields, model-seeded team-only attribution and a populated, explicitly ambiguous model identity. |
| requires a separate watch source and qualified stats source | **PASS**. `validateGame` and `requireSeparateWatchSource`; browser plays the digest-bound uploaded stats feed. Linked YouTube playback belongs to R6-4. |
| applies org, owning-team and explicit scorekeeper policy on the server | **PASS** at the development interface. Capture 01 proves denied reads and inert rendering. Capture 02 proves wrong-team write denial. Captures 05 and 06 confirm separately permissioned official reads and the revised score-status rendering. The actual Engage boundary is listed below. |
| rejects stale revisions and replays commands without a second mutation | **PASS**. Service test covers stale run and stale event checks, and capture 02 proves stale correction handling with one audit entry after replay. |
| gates certification on attribution, coverage and exact reconciliation | **PASS**. Service test verifies all three gates. Captures 03 and 04 demonstrate unresolved attribution refusal, explicit team-only resolution and rejection of unchecked coverage before a snapshot can be read. |
| certifies the exact box score and preserves certified clip and score revisions | **PASS** within the review service. The component test confirms immutability. Capture 05 checks the separately authorized game-keyed official output and clips. The actual Engage store is part of the host remainder below. |
| checked-in UI fixture matches the server outputs | **PASS**. The existing test asserts draft and certified output shape and parity. |

## Deviations and dispositions

| Item and history | R6 closing evidence and exact remainder |
| --- | --- |
| **Connected Engage authorization and durable records.** R2-1 required host-supplied policy. R3-1, R4-1 and R4-2 kept this item open. R4-4 and R5-1 established the local contract interface; R5-3 retained the actual host requirement because the host remains a loopback process with in-memory state. | **Open • BOSS ecosystem lane.** Provide authenticated Engage actors and the org/owning-team role decision for draft writes and separate official reads. Supply authorized attached media and game-scoped storage that atomically retains run/event revisions, audit, replay records, and immutable official snapshots. R6 captures 01, 02, 04 and 05 prove the local contract interface. The process-restart record from R5-1 quotes `revision=1 auditEntries=0` after a fresh host launch. R6-4 owns the connection re-proof. |
| **Original R4 acceptance screenshot archive.** The bundle says four of five failed acceptance. R5-3 found no original filenames, images or failure evidence in the recovered R4 records. | **FAIL for reproduction • Lane 9 R4 task-record custodian.** The R4 record trees at `da777a8`, `50c19f9`, `4821675`, `4e03c62` and `dff91ef` contain no original review images. Tracked Boss Stats PNG history shows the R5 Review and R5 Shots evidence commits. The original names and their diagnostics remain absent. The five named R5 executions below give current scenario evidence. |
| **Scorekeeper view mislabeled a draft as official.** R5-3 verified a 403 from the official endpoint for scorekeeper-only actors. It has no score-status check for that role. On the R5 pipeline, the current official pointer drove the Official label even when the actor had only a draft response. | **Fixed at `60d5291`.** Render the Official label and score only with a current official snapshot. The scorekeeper-only screen labels the totals Draft and displays that certification was recorded. The certification control stays disabled for a current certified revision. Captures 05 and 06 assert each role's display and the 403/null official read evidence. The Phase 1 contract and box score diff is empty. |

## Screenshot reproduction

The five R5-3 named cases ran against the same synthetic footage and archived R4 inputs used for the R5-3 proof. The screenshots show the local connected interface. PASS applies to each scenario and its assertions.

| Capture | Verdict and evidence |
| --- | --- |
| [01-scoped-timestamp.png](screens/01-scoped-timestamp.png) | **PASS**. `r2-full-synthetic-game` seeks `draft-shot-3000` to 3,000 ms. Unsigned draft request returns 401. Wrong team, wrong organization and certified-reader-only draft reads return 403. The denied connected screen exposes zero fixture rows and stays inert. |
| [02-stale-replay.png](screens/02-stale-replay.png) | **PASS**. Wrong-team write returns 403. Successful edit replay returns revision 2, with one audit entry. The stale delete makes zero mutations and the client reloads the current draft. |
| [03-ambiguous-jersey.png](screens/03-ambiguous-jersey.png) | **PASS**. Initial confirmation refused. Reasoned team-only correction confirms with `playerId:null` and an unattributed box-score row. |
| [04-coverage-gate.png](screens/04-coverage-gate.png) | **PASS**. Authorized add, confirm, correct and delete appear in the audit. Certification without coverage is refused and the certified snapshot stays null. |
| [05-official-score.png](screens/05-official-score.png) | **PASS**. The separately authorized reader obtains the game-keyed SYNTHETIC 16–4 official score at revision 29 with 12 clips. The scorekeeper-only official request returns 403. No Chromium page errors. |
| [06-scorekeeper-draft.png](screens/06-scorekeeper-draft.png) | **PASS**. New R6 role regression capture. The scorekeeper sees `Draft · certification recorded`; its response contains no official snapshot, records certified revision 29, and disables the certify control. |

## Commands and transcripts

Node v24.22.3. From this worktree root, `R2_RENDERER_CHECKOUT` points to `801ba28d769585baf8fa7e861cad9b3d9b1cbc58` and `MEDIA_DIR` is a scratch directory. `PLAYWRIGHT_MODULE` is the installed Playwright ESM module.

```sh
node --test engage/video-stats/review.test.mjs engage/video-stats/review-preview/*.test.mjs
node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs
BOSS_MATERIAL_ONLY=1 node engage/video-stats/r4-e2e/prepare.mjs "$PWD" "$MEDIA_DIR" "$R2_RENDERER_CHECKOUT"
PLAYWRIGHT_MODULE="$PLAYWRIGHT_MODULE" node engage/video-stats/round6-review/acceptance.mjs "$MEDIA_DIR/synthetic-game.mp4" engage/video-stats/round6-review/screens
git diff --exit-code bbd620f4 -- engage/video-stats/contracts.mjs engage/video-stats/box-score.mjs
```

[Component output](component.txt) · [Integrated output](integrated.txt) · [Material identity](material.txt) · [Browser output](browser.txt) · [Checkout evidence](checkout.txt)

The browser script is the tracked R5-3 harness plus the R6 role assertion. An initial invocation resolving the CommonJS Playwright entry stopped at `chromium.launch` with an undefined named export. The documented rerun used the ESM entry.
