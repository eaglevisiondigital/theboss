# N17-1 named-owner action table

BOSS is not live and is not processing funds.

Ten inherited actions use the owning handoff’s committed N16 exact records below. Each record includes the return and its private destination. [Opening search](NEXT17_1_ESTABLISHMENT.md#owner-return-search) · [Blocker table](NEXT17_1_BLOCKER_TABLE.md)

| Action | Assignment | N17 opening status |
| --- | --- | --- |
| [AC1](#ac1) | N17-2 | RETURN NOT PRESENT |
| [AC2](#ac2) | N17-3 | RETURN NOT PRESENT |
| [AC3](#ac3) | N17-3 | RETURN NOT PRESENT |
| [AC4](#ac4) | N17-3 | RETURN NOT PRESENT |
| [AC5](#ac5) | N17-3 | RETURN NOT PRESENT |
| [AC6](#ac6) | N17-2 | RETURN NOT PRESENT |
| [AC13](#ac13) | N17-2 | RETURN NOT PRESENT |
| [AC14](#ac14) | N17-2 | RETURN NOT PRESENT |
| [AC15](#ac15) | N17-2 | RETURN NOT PRESENT |
| [AC17](#ac17) | N17-3 | RETURN NOT PRESENT |

## Exact N16 action records

## AC1

**OUTSTANDING: the attributable original Round 3 756-pass named selection and exact invocation or original per-test runner output with exact invocation and selection, linked to candidate 6a64675e as `AC1-round3-application-selection`, owed by NAMED OTHER, Round 3 application execution record custodian.**

**Owner** NAMED OTHER, Round 3 application execution record custodian.

**Action for DT to forward.** Recover the application execution records for the Round 3 candidate identified as `6a64675e` in the source. Return the original named file and test selection used in the run recorded at 756 passes, with the exact invocation and filters, or the original per-test runner output with the exact invocation and selection. Include the original run record or archive locator linking the files to the candidate. Send the original files and locator to DT as a private attachment or access-controlled archive link labeled `AC1-round3-application-selection`.

**Closing condition.** This row closes when DT has the attributable original and exact invocation identifying the historical named selection. Engineering can then compare it with the recorded current named scope and document the three individual dispositions under AC13–AC15. [N2-2 M1 and original source](https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m1) · [Recorded comparison inventory](https://github.com/eaglevisiondigital/theboss/blob/7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2/docs/ROUND_11_APP_TEST_INVENTORY.jsonl)

**Private receiving record** `AC1-round3-application-selection/receipt.json` in DT's Pass A intake. [Set up the receipt](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#private-receiving-records) · [Verify the return](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#ac1-original-application-selection)

**N16 issued source** [`build/next16-2` @ `c7fe1f4b3ce8c87e9b27d066f761971c00450f8b`](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#ac1).

**Carry origin** N16 restated [`build/next15-2` @ `e9696a24354d6dfed52511fcb0caa1ba17c99bc4`](https://github.com/eaglevisiondigital/theboss/blob/e9696a24354d6dfed52511fcb0caa1ba17c99bc4/docs/NEXT15_2_NAMED_OWNER_ACTIONS.md#ac1).

**Return status at N17 opening** RETURN NOT PRESENT for `AC1-round3-application-selection` in the received inputs, the five N16 handoff refs and merged-line docs, and the exact GitHub label-term and PR #35/#43–#46 discussion searches. The PR search returned zero results. [Search scope](NEXT17_1_ESTABLISHMENT.md#owner-return-search)

**Assignment** N17-2. [Named blocker](NEXT17_1_BLOCKER_TABLE.md#ac1)

## AC2

**OUTSTANDING: `AC2-round3-database-replay`, the original Round 3 database replay pack with assertion selection, runnable invocation and synthetic fixture provenance, owed by NAMED OTHER, Round 3 database replay record custodian.**

**Owner** NAMED OTHER, Round 3 database replay record custodian.

**Action for DT to forward.** Recover the Round 3 database replay pack for the run recorded at 754 assertions. Return its original suite selection or assertion manifest, its exact runnable command or harness, and the synthetic fixtures used by that run. Original assertion-level artifacts qualify if they establish those same runnable inputs and fixture provenance. Send the originals or a pinned ref containing them to DT as a private attachment or access-controlled archive link labeled `AC2-round3-database-replay`.

**Closing condition.** This row closes when DT has original evidence establishing the historical assertion set, invocation and synthetic fixtures. That return enables the single historical selection replay and classification of any measured mismatches. [Issued action][ac2] · [Replay provenance][replay]

**Receiving record.** `AC2-round3-database-replay/receipt.json` in DT's private intake. [Prepare and check the receipt](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#private-intake-and-verification).

**N16 issued source** [`build/next16-3` @ `632e1208ceec005bc2d9784bd925dc9e789cd613`](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#ac2).

**Carry origin** N16 restated [`build/next15-3` @ `82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a`](https://github.com/eaglevisiondigital/theboss/blob/82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a/docs/NEXT15_3_ACTIONS.md#ac2).

**Return status at N17 opening** RETURN NOT PRESENT for `AC2-round3-database-replay` in the received inputs, the five N16 handoff refs and merged-line docs, and the exact GitHub label-term and PR #35/#43–#46 discussion searches. The PR search returned zero results. [Search scope](NEXT17_1_ESTABLISHMENT.md#owner-return-search)

**Assignment** N17-3. [Named blocker](NEXT17_1_BLOCKER_TABLE.md#ac2)

## AC3

**OUTSTANDING: `AC3-round3-preview-guards`, the original four-case preview guard manifest, expected results, runner and preview configuration, owed by NAMED OTHER, Round 3 preview guard suite record custodian.**

**Owner** NAMED OTHER, Round 3 preview guard suite record custodian.

**Action for DT to forward.** Recover the Round 3 four-case preview guard suite. Return the original manifest with all four callable case definitions, their exact expected results, and the matching runner and preview configuration. A retrievable original ref with paths to those files is an accepted return. Send the files or ref to DT as a private attachment or access-controlled archive link labeled `AC3-round3-preview-guards`.

**Closing condition.** This row closes when DT has the four original callable cases, exact expected results and compatible runner and configuration. A later suite run requires the authorized, protected platform target under AC7. [Issued action][ac3] · [Guard provenance][guards] · [AC7 authorization path][ac7]

**Receiving record.** `AC3-round3-preview-guards/receipt.json` in DT's private intake. [Prepare and check the receipt](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#private-intake-and-verification).

**N16 issued source** [`build/next16-3` @ `632e1208ceec005bc2d9784bd925dc9e789cd613`](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#ac3).

**Carry origin** N16 restated [`build/next15-3` @ `82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a`](https://github.com/eaglevisiondigital/theboss/blob/82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a/docs/NEXT15_3_ACTIONS.md#ac3).

**Return status at N17 opening** RETURN NOT PRESENT for `AC3-round3-preview-guards` in the received inputs, the five N16 handoff refs and merged-line docs, and the exact GitHub label-term and PR #35/#43–#46 discussion searches. The PR search returned zero results. [Search scope](NEXT17_1_ESTABLISHMENT.md#owner-return-search)

**Assignment** N17-3. [Named blocker](NEXT17_1_BLOCKER_TABLE.md#ac3)

## AC4

**OUTSTANDING: `AC4-historical-preview-routes`, the original historical route manifest, expected responses, invocation and emitter-linked home-redirect trace, owed by NAMED OTHER, historical preview route execution record custodian.**

**Owner** NAMED OTHER, historical preview route execution record custodian.

**Action for DT to forward.** Recover the execution records for the historical preview request traced by R8-3. Return the original named route manifest, each expected response, the exact invocation, and the original home-redirect response trace identifying its emitting listener and corresponding configuration. Send the originals to DT as a private attachment or access-controlled archive link labeled `AC4-historical-preview-routes`.

**Closing condition.** This row closes when DT has the attributable manifest, responses, invocation and listener-linked redirect trace. A later equivalence comparison requires the eligible exact served build under AC7 or AC8 as identified by the original record. [Issued action][ac4] · [R8-3 route attribution][routes] · [AC7][ac7] · [AC8][ac8]

**Receiving record.** `AC4-historical-preview-routes/receipt.json` in DT's private intake. [Prepare and check the receipt](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#private-intake-and-verification).

**N16 issued source** [`build/next16-3` @ `632e1208ceec005bc2d9784bd925dc9e789cd613`](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#ac4).

**Carry origin** N16 restated [`build/next15-3` @ `82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a`](https://github.com/eaglevisiondigital/theboss/blob/82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a/docs/NEXT15_3_ACTIONS.md#ac4).

**Return status at N17 opening** RETURN NOT PRESENT for `AC4-historical-preview-routes` in the received inputs, the five N16 handoff refs and merged-line docs, and the exact GitHub label-term and PR #35/#43–#46 discussion searches. The PR search returned zero results. [Search scope](NEXT17_1_ESTABLISHMENT.md#owner-return-search)

**Assignment** N17-3. [Named blocker](NEXT17_1_BLOCKER_TABLE.md#ac4)

## AC5

**OUTSTANDING: `AC5-round3-signed-hosted`, the original Round 3/R3-2 signed hosted runner and all nine case definitions, exact roles, expectations and synthetic fixtures, owed by NAMED OTHER, Round 3 signed hosted integration record custodian.**

**Owner** NAMED OTHER, Round 3 signed hosted integration record custodian.

**Action for DT to forward.** Recover the source-attributable Round 3/R3-2 signed hosted runner identified by the R7-4 provenance record. Return its nine runnable case definitions with exact roles, expected assertions and synthetic fixtures. Include the reviewed synthetic inputs for the three described workflows, including campaign and Wallet fixtures, and the definitions, roles, expectations and fixtures for the other six cases. Send the originals or pinned runnable source to DT as a private attachment or access-controlled archive link labeled `AC5-round3-signed-hosted`.

**Closing condition.** This row closes when DT has an attributable runner and runnable definitions, expected results and synthetic inputs for all nine cases. Any later execution requires the protected, pinned synthetic target and authorized synthetic sessions under AC7 and AC11. [Issued action][ac5] · [Signed-runner provenance][signed] · [AC7][ac7] · [AC11][ac11]

**Receiving record.** `AC5-round3-signed-hosted/receipt.json` in DT's private intake. [Prepare and check the receipt](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#private-intake-and-verification).

**N16 issued source** [`build/next16-3` @ `632e1208ceec005bc2d9784bd925dc9e789cd613`](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#ac5).

**Carry origin** N16 restated [`build/next15-3` @ `82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a`](https://github.com/eaglevisiondigital/theboss/blob/82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a/docs/NEXT15_3_ACTIONS.md#ac5).

**Return status at N17 opening** RETURN NOT PRESENT for `AC5-round3-signed-hosted` in the received inputs, the five N16 handoff refs and merged-line docs, and the exact GitHub label-term and PR #35/#43–#46 discussion searches. The PR search returned zero results. [Search scope](NEXT17_1_ESTABLISHMENT.md#owner-return-search)

**Assignment** N17-3. [Named blocker](NEXT17_1_BLOCKER_TABLE.md#ac5)

## AC6

**OUTSTANDING: the attributable Round 7 90-test partial-run original invocation or exact selection and native output naming both failures and their results, linked to the opening brief as `AC6-round7-partial-run`, owed by NAMED OTHER, Round 7 opening-brief source-record owner.**

**Owner** NAMED OTHER, Round 7 opening-brief source-record owner.

**Action for DT to forward.** Recover the underlying partial run cited in the Round 7 opening brief as the 90-test run. Return the original invocation or exact selected suite/files and test filters, with the native output naming both attributed unit failures and each result. Include the source reference linking the run to the opening-brief attribution. Send that evidence to DT as a private attachment or access-controlled archive link labeled `AC6-round7-partial-run`.

**Closing condition.** This row closes when DT has the attributable native output and exact invocation or selection that identify both failures and their results. Engineering can then record the test, source and cause for each. [N2-2 M6](https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m6) · [R8-2 attribution](https://github.com/eaglevisiondigital/theboss/blob/2d4e884c8214839e109d396dcc555a4278fd390d/docs/ROUND_8_APP_TEST_SCOPE.md#round-7-opening-state)

**Private receiving record** `AC6-round7-partial-run/receipt.json` in DT's Pass A intake. [Set up the receipt](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#private-receiving-records) · [Verify the return](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#ac6-native-failure-results)

**N16 issued source** [`build/next16-2` @ `c7fe1f4b3ce8c87e9b27d066f761971c00450f8b`](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#ac6).

**Carry origin** N16 restated [`build/next15-2` @ `e9696a24354d6dfed52511fcb0caa1ba17c99bc4`](https://github.com/eaglevisiondigital/theboss/blob/e9696a24354d6dfed52511fcb0caa1ba17c99bc4/docs/NEXT15_2_NAMED_OWNER_ACTIONS.md#ac6).

**Return status at N17 opening** RETURN NOT PRESENT for `AC6-round7-partial-run` in the received inputs, the five N16 handoff refs and merged-line docs, and the exact GitHub label-term and PR #35/#43–#46 discussion searches. The PR search returned zero results. [Search scope](NEXT17_1_ESTABLISHMENT.md#owner-return-search)

**Assignment** N17-2. [Named blocker](NEXT17_1_BLOCKER_TABLE.md#ac6)

## AC13

**OUTSTANDING: the Round 3 original named selection or original per-test runner output with exact invocation and selection, in historical order, and any original first-match evidence as `AC13-first-app-delta`, owed by NAMED OTHER, Round 3 application execution record custodian.**

**Owner** NAMED OTHER, Round 3 application execution record custodian.

**Action for DT to forward.** Recover the Round 3 named application selection and exact invocation and filters, or the original named runner output with the exact invocation and selection, retaining the historical order and any recorded per-test result. Point to any original entry that establishes the first unmatched file and test name against the recorded named comparison inventory. Send the source and any existing match evidence to DT privately as `AC13-first-app-delta`. A private pointer to the AC1 return can supply the shared original. [Named comparison inventory](https://github.com/eaglevisiondigital/theboss/blob/7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2/docs/ROUND_11_APP_TEST_INVENTORY.jsonl)

**Closing condition.** This row closes when DT has the returned original that supports identification of the first unmatched file and test in historical order and the evidence-backed individual disposition is recorded. Engineering does the named comparison when the match is absent from the original record. [N2-2 M18](https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m18) · [N2-2 M1](https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m1)

**Private receiving record** `AC13-first-app-delta/receipt.json` in DT's Pass A intake. [Set up the receipt](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#private-receiving-records) · [Verify the return](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#ac13ac15-ordered-historical-comparison)

**N16 issued source** [`build/next16-2` @ `c7fe1f4b3ce8c87e9b27d066f761971c00450f8b`](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#ac13).

**Carry origin** N16 restated [`build/next15-2` @ `e9696a24354d6dfed52511fcb0caa1ba17c99bc4`](https://github.com/eaglevisiondigital/theboss/blob/e9696a24354d6dfed52511fcb0caa1ba17c99bc4/docs/NEXT15_2_NAMED_OWNER_ACTIONS.md#ac13).

**Return status at N17 opening** RETURN NOT PRESENT for `AC13-first-app-delta` in the received inputs, the five N16 handoff refs and merged-line docs, and the exact GitHub label-term and PR #35/#43–#46 discussion searches. The PR search returned only the inventory in PR #35. [Search scope](NEXT17_1_ESTABLISHMENT.md#owner-return-search)

**Assignment** N17-2. [Named blocker](NEXT17_1_BLOCKER_TABLE.md#ac13)

## AC14

**OUTSTANDING: the Round 3 original named selection or original per-test runner output with exact invocation and selection, in historical order, and any original second-match evidence as `AC14-second-app-delta`, owed by NAMED OTHER, Round 3 application execution record custodian.**

**Owner** NAMED OTHER, Round 3 application execution record custodian.

**Action for DT to forward.** Recover the Round 3 named application selection and exact invocation and filters, or the original named runner output with the exact invocation and selection, retaining the historical order and any recorded per-test result. Point to any original entry that establishes the second unmatched file and test name against the recorded named comparison inventory. Send the source and any existing match evidence to DT privately as `AC14-second-app-delta`. A private pointer to the AC1 return can supply the shared original. [Named comparison inventory](https://github.com/eaglevisiondigital/theboss/blob/7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2/docs/ROUND_11_APP_TEST_INVENTORY.jsonl)

**Closing condition.** This row closes when DT has the returned original that supports identification of the second unmatched file and test in historical order and the evidence-backed individual disposition is recorded. Engineering does the named comparison when the match is absent from the original record. [N2-2 M19](https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m19) · [N2-2 M1](https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m1)

**Private receiving record** `AC14-second-app-delta/receipt.json` in DT's Pass A intake. [Set up the receipt](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#private-receiving-records) · [Verify the return](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#ac13ac15-ordered-historical-comparison)

**N16 issued source** [`build/next16-2` @ `c7fe1f4b3ce8c87e9b27d066f761971c00450f8b`](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#ac14).

**Carry origin** N16 restated [`build/next15-2` @ `e9696a24354d6dfed52511fcb0caa1ba17c99bc4`](https://github.com/eaglevisiondigital/theboss/blob/e9696a24354d6dfed52511fcb0caa1ba17c99bc4/docs/NEXT15_2_NAMED_OWNER_ACTIONS.md#ac14).

**Return status at N17 opening** RETURN NOT PRESENT for `AC14-second-app-delta` in the received inputs, the five N16 handoff refs and merged-line docs, and the exact GitHub label-term and PR #35/#43–#46 discussion searches. The PR search returned only the inventory in PR #35. [Search scope](NEXT17_1_ESTABLISHMENT.md#owner-return-search)

**Assignment** N17-2. [Named blocker](NEXT17_1_BLOCKER_TABLE.md#ac14)

## AC15

**OUTSTANDING: the Round 3 original named selection or original per-test runner output with exact invocation and selection, in historical order, and any original third-match evidence as `AC15-third-app-delta`, owed by NAMED OTHER, Round 3 application execution record custodian.**

**Owner** NAMED OTHER, Round 3 application execution record custodian.

**Action for DT to forward.** Recover the Round 3 named application selection and exact invocation and filters, or the original named runner output with the exact invocation and selection, retaining the historical order and any recorded per-test result. Point to any original entry that establishes the third unmatched file and test name against the recorded named comparison inventory. Send the source and any existing match evidence to DT privately as `AC15-third-app-delta`. A private pointer to the AC1 return can supply the shared original. [Named comparison inventory](https://github.com/eaglevisiondigital/theboss/blob/7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2/docs/ROUND_11_APP_TEST_INVENTORY.jsonl)

**Closing condition.** This row closes when DT has the returned original that supports identification of the third unmatched file and test in historical order and the evidence-backed individual disposition is recorded. Engineering does the named comparison when the match is absent from the original record. [N2-2 M20](https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m20) · [N2-2 M1](https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m1)

**Private receiving record** `AC15-third-app-delta/receipt.json` in DT's Pass A intake. [Set up the receipt](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#private-receiving-records) · [Verify the return](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#ac13ac15-ordered-historical-comparison)

**N16 issued source** [`build/next16-2` @ `c7fe1f4b3ce8c87e9b27d066f761971c00450f8b`](https://github.com/eaglevisiondigital/theboss/blob/c7fe1f4b3ce8c87e9b27d066f761971c00450f8b/docs/NEXT16_2_NAMED_OWNER_ACTIONS.md#ac15).

**Carry origin** N16 restated [`build/next15-2` @ `e9696a24354d6dfed52511fcb0caa1ba17c99bc4`](https://github.com/eaglevisiondigital/theboss/blob/e9696a24354d6dfed52511fcb0caa1ba17c99bc4/docs/NEXT15_2_NAMED_OWNER_ACTIONS.md#ac15).

**Return status at N17 opening** RETURN NOT PRESENT for `AC15-third-app-delta` in the received inputs, the five N16 handoff refs and merged-line docs, and the exact GitHub label-term and PR #35/#43–#46 discussion searches. The PR search returned only the inventory in PR #35. [Search scope](NEXT17_1_ESTABLISHMENT.md#owner-return-search)

**Assignment** N17-2. [Named blocker](NEXT17_1_BLOCKER_TABLE.md#ac15)

## AC17

**OUTSTANDING: `AC17-bossplus-notification-evidence`, the three-original packet for notification configuration, capture and matched delivery for the existing November 29 synthetic submission, owed by NAMED OTHER, bossplus Netlify notification and QA evidence custodian.**

**Owner** NAMED OTHER, bossplus Netlify notification and QA evidence custodian.

**Action for DT to forward.** Recover the three original records for `boss-fundraising-interest` and the single authorized November 29 synthetic QA submission. Send DT a private attachment or access-controlled archive link labeled `AC17-bossplus-notification-evidence` with the following evidence:

1. Original provider notification configuration export or dated readback identifying the form and the designated recipient, David.
2. Original provider capture receipt or event ID for that November 29 synthetic submission.
3. Matching recipient receipt or trusted delivery trace tied to the existing captured event.

Use the already recorded synthetic submission for the capture and delivery evidence. Keep provider details and receipt contents in the private return.

**Closing condition.** This row closes when DT has the configuration, capture and matching delivery records and can establish each of those three states from its own artifact. [Issued action][ac17] · [Form finding][form-finding] · [AC17 disposition][form-disposition]

**Receiving record.** `AC17-bossplus-notification-evidence/receipt.json` in DT's private intake. [Prepare and check the receipt](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#private-intake-and-verification).

**N16 issued source** [`build/next16-3` @ `632e1208ceec005bc2d9784bd925dc9e789cd613`](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#ac17).

**Carry origin** N16 restated [`build/next15-3` @ `82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a`](https://github.com/eaglevisiondigital/theboss/blob/82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a/docs/NEXT15_3_ACTIONS.md#ac17).

**Return status at N17 opening** RETURN NOT PRESENT for `AC17-bossplus-notification-evidence` in the received inputs, the five N16 handoff refs and merged-line docs, and the exact GitHub label-term and PR #35/#43–#46 discussion searches. The PR search returned only the inventory in PR #35. [Search scope](NEXT17_1_ESTABLISHMENT.md#owner-return-search)

**Assignment** N17-3. [Named blocker](NEXT17_1_BLOCKER_TABLE.md#ac17)

[ac2]: https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac2
[ac3]: https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac3
[ac4]: https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac4
[ac5]: https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac5
[ac17]: https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac17
[replay]: https://github.com/eaglevisiondigital/theboss/blob/bf234b315f3ae4facd36609342b7b7ebae9711ec/docs/ROUND_13_SQL_REPLAY.md#historical-754-assertion-db-replay
[guards]: https://github.com/eaglevisiondigital/theboss/blob/cacd4f3b253e545f9d27caf8721d9a2e84932108/docs/ROUND_7_PREVIEW_GUARDS.md
[routes]: https://github.com/eaglevisiondigital/theboss/blob/d4325e252c74ac9a85e73319444d237171ccc709/docs/ROUND_8_PREVIEW_ROUTES.md
[signed]: https://github.com/eaglevisiondigital/theboss/blob/ccee2149a5fbf689a0d8a99aa7a0c93c2bc36bde/docs/ROUND_7_SIGNED_HOSTED_ASSERTIONS.md
[ac7]: https://github.com/eaglevisiondigital/theboss/blob/a2bcdb9afe60a3d7cc655631f210ccc015ec8115/docs/NEXT14_1_DAVID_TABLE.md#L9
[ac8]: https://github.com/eaglevisiondigital/theboss/blob/a2bcdb9afe60a3d7cc655631f210ccc015ec8115/docs/NEXT14_1_DAVID_TABLE.md#L17
[ac11]: https://github.com/eaglevisiondigital/theboss/blob/a2bcdb9afe60a3d7cc655631f210ccc015ec8115/docs/NEXT14_1_DAVID_TABLE.md#L41
[form-finding]: https://github.com/eaglevisiondigital/theboss/blob/5d20cc92411ce5ca352a28eef1056032b076fae7/docs/NEXT8_1_ESTABLISHMENT.md#form-notification-finding
[form-disposition]: https://github.com/eaglevisiondigital/theboss/blob/202c4709b7573020886c66e5aaad0c130c7548dc/docs/NEXT12_2_CLOSING_RECORD.md#ac17-bossplus-form-notification
