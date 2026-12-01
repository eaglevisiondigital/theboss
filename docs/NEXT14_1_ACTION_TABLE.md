# N14-1 action table

BOSS is not live and is not processing funds.

The action text, return instructions and closing conditions below reproduce the issued records verbatim. The owner names are the exact custodians recorded in N13-2. Each action went from the identically numbered boss-next12 row to a named-owner action in boss-next13. [N13-2 actions][issued] · [N13-1 carry origins][work] · [N12-5 closing inventory][n125]

## Return search at round open

For each row the search covered the received Next14 bundle and sent ruling, N12-2 gap/owner records, N13-1 through N13-5 committed records, exact return labels in the N12 and N13 branch documents and repository issue/PR search, and the GitHub discussions on PRs #19 and #35–#40. All seven discussions were empty and all ten exact-label issue/PR searches returned zero matches. The Git exact-label matches were the issued N13-2 records in its own branch and the successor candidate. The opening branch read found no separate Next14 or return-labeled branch. The predecessor task transcript was unavailable as described in the [establishment](NEXT14_1_ESTABLISHMENT.md#inputs-and-scope). The search outcome applies to retrievable records.

The application-selection custodian and the related application-scope source are grouped in N14-2. N14-3 handles the other five owner actions and the separate PR #19 execution.

| Row | Advancement handoff | Return at round open |
| --- | --- | --- |
| [AC1](#ac1) | N14-2 | RETURN NOT PRESENT |
| [AC2](#ac2) | N14-3 | RETURN NOT PRESENT |
| [AC3](#ac3) | N14-3 | RETURN NOT PRESENT |
| [AC4](#ac4) | N14-3 | RETURN NOT PRESENT |
| [AC5](#ac5) | N14-3 | RETURN NOT PRESENT |
| [AC6](#ac6) | N14-2 | RETURN NOT PRESENT |
| [AC13](#ac13) | N14-2 | RETURN NOT PRESENT |
| [AC14](#ac14) | N14-2 | RETURN NOT PRESENT |
| [AC15](#ac15) | N14-2 | RETURN NOT PRESENT |
| [AC17](#ac17) | N14-3 | RETURN NOT PRESENT |

## Issued actions and exact returns

### AC1

**Carry origin.** Boss-next12 AC1 (AB1 / AA1 / Z1 / Y1 / X1 / W1 / V1 / U1 / T1 / M1 → AC1). [Source row][work]

**Return status at open.** RETURN NOT PRESENT. Exact search label `AC1-round3-application-selection`. Row-specific records searched: R11 named comparison inventory and N12-2 historical gap review. Neither contains the original Round 3 selection or per-test output with invocation.

**Issued source.** [`build/next13-2` @ `36e6c756ef33f39c1437e381d1621979771f9b97`](https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac1).

**Full application scope**

**Owner** NAMED OTHER, Round 3 application execution record custodian.

**Action for DT to forward.** Recover the application execution records for the Round 3 candidate identified as `6a64675e` in the source. Return the original named file and test selection used in the run recorded at 756 passes, with the exact invocation and filters, or the original per-test runner output with the exact invocation and selection. Include the original run record or archive locator linking the files to the candidate. Send the original files and locator to DT as a private attachment or access-controlled archive link labeled `AC1-round3-application-selection`.

**Closing condition.** This row closes when DT has the attributable original and exact invocation identifying the historical named selection. Engineering can then compare it with the recorded current named scope and document the three individual dispositions under AC13–AC15. [N2-2 M1 and original source][m1] · [Recorded comparison inventory][inventory]

### AC2

**Carry origin.** Boss-next12 AC2 (AB2 / AA2 / Z2 / Y2 / X2 / W2 / V2 / U2 / T2 / M2 → AC2). [Source row][work]

**Return status at open.** RETURN NOT PRESENT. Exact search label `AC2-round3-database-replay`. Row-specific records searched: R13 SQL replay audit and N12-2 historical gap review. The original 754-assertion selection, runnable invocation and synthetic fixtures are absent.

**Issued source.** [`build/next13-2` @ `36e6c756ef33f39c1437e381d1621979771f9b97`](https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac2).

**Historical database replay / Historical DB replay**

**Owner** NAMED OTHER, Round 3 database replay record custodian.

**Action for DT to forward.** Recover the Round 3 database replay pack for the run recorded at 754 assertions. Return its original suite selection or assertion manifest, its exact runnable command or harness, and the synthetic fixtures used by that run. Original assertion-level artifacts qualify if they establish those same runnable inputs and fixture provenance. Send the originals or a pinned ref containing them to DT as a private attachment or access-controlled archive link labeled `AC2-round3-database-replay`.

**Closing condition.** This row closes when DT has original evidence establishing the historical assertion set, invocation and synthetic fixtures. That return enables the single historical selection replay and classification of any measured mismatches. [N2-2 M2][m2] · [Round 13 replay source audit][replay]

### AC3

**Carry origin.** Boss-next12 AC3 (AB3 / AA3 / Z3 / Y3 / X3 / W3 / V3 / U3 / T3 / M3 → AC3). [Source row][work]

**Return status at open.** RETURN NOT PRESENT. Exact search label `AC3-round3-preview-guards`. Row-specific records searched: R7 preview guard suite discovery and N12-2 historical gap review. The original callable four-case manifest and runner/configuration are absent.

**Issued source.** [`build/next13-2` @ `36e6c756ef33f39c1437e381d1621979771f9b97`](https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac3).

**Historical preview guards**

**Owner** NAMED OTHER, Round 3 preview guard suite record custodian.

**Action for DT to forward.** Recover the Round 3 four-case preview guard suite. Return the original manifest with all four callable case definitions, their exact expected results, and the matching runner and preview configuration. A retrievable original ref with paths to those files is an accepted return. Send the files or ref to DT as a private attachment or access-controlled archive link labeled `AC3-round3-preview-guards`.

**Closing condition.** This row closes when DT has the four original callable cases, exact expected results and compatible runner and configuration. A later suite run requires the authorized, protected platform target under AC7. [N2-2 M3][m3] · [Original guard discovery][guards]

### AC4

**Carry origin.** Boss-next12 AC4 (AB4 / AA4 / Z4 / Y4 / X4 / W4 / V4 / U4 / T4 / M4 → AC4). [Source row][work]

**Return status at open.** RETURN NOT PRESENT. Exact search label `AC4-historical-preview-routes`. Row-specific records searched: R8 preview route attribution and N12-2 historical gap review. The original combined manifest, invocation and emitter-linked redirect trace are absent.

**Issued source.** [`build/next13-2` @ `36e6c756ef33f39c1437e381d1621979771f9b97`](https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac4).

**Preview route set / Current route set and historical route equivalence**

**Owner** NAMED OTHER, historical preview route execution record custodian.

**Action for DT to forward.** Recover the execution records for the historical preview request traced by R8-3. Return the original named route manifest, each expected response, the exact invocation, and the original home-redirect response trace identifying its emitting listener and corresponding configuration. Send the originals to DT as a private attachment or access-controlled archive link labeled `AC4-historical-preview-routes`.

**Closing condition.** This row closes when DT has the attributable manifest, responses, invocation and listener-linked redirect trace. A later equivalence comparison requires the eligible exact served build under AC7 or AC8 as identified by the original record. [N2-2 M4][m4] · [Route attribution][routes]

### AC5

**Carry origin.** Boss-next12 AC5 (AB5 / AA5 / Z5 / Y5 / X5 / W5 / V5 / U5 / T5 / M5 → AC5). [Source row][work]

**Return status at open.** RETURN NOT PRESENT. Exact search label `AC5-round3-signed-hosted`. Row-specific records searched: R7 signed hosted assertions provenance and N12-2 historical gap review. Original runnable definitions and attributable synthetic inputs for all nine cases are absent.

**Issued source.** [`build/next13-2` @ `36e6c756ef33f39c1437e381d1621979771f9b97`](https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac5).

**Historical signed hosted assertions**

**Owner** NAMED OTHER, Round 3 signed hosted integration record custodian.

**Action for DT to forward.** Recover the source-attributable Round 3/R3-2 signed hosted runner identified by the R7-4 provenance record. Return its nine runnable case definitions with exact roles, expected assertions and synthetic fixtures. Include the reviewed synthetic inputs for the three described workflows, including campaign and Wallet fixtures, and the definitions, roles, expectations and fixtures for the other six cases. Send the originals or pinned runnable source to DT as a private attachment or access-controlled archive link labeled `AC5-round3-signed-hosted`.

**Closing condition.** This row closes when DT has an attributable runner and runnable definitions, expected results and synthetic inputs for all nine cases. Any later execution requires the protected, pinned synthetic target and authorized synthetic sessions under AC7 and AC11. [N2-2 M5][m5] · [Original signed-runner provenance][signed]

### AC6

**Carry origin.** Boss-next12 AC6 (AB6 / AA6 / Z6 / Y6 / X6 / W6 / V6 / U6 / T6 / M6 → AC6). [Source row][work]

**Return status at open.** RETURN NOT PRESENT. Exact search label `AC6-round7-partial-run`. Row-specific records searched: R8 application test-scope attribution and N12-2 historical gap review. The original 90-test selection or invocation with native output naming both failures is absent.

**Issued source.** [`build/next13-2` @ `36e6c756ef33f39c1437e381d1621979771f9b97`](https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac6).

**Other remainders**

**Owner** NAMED OTHER, Round 7 opening-brief source-record owner.

**Action for DT to forward.** Recover the underlying partial run cited in the Round 7 opening brief as the 90-test run. Return the original invocation or exact selected suite/files and test filters, with the native output naming both attributed unit failures and each result. Include the source reference linking the run to the opening-brief attribution. Send that evidence to DT as a private attachment or access-controlled archive link labeled `AC6-round7-partial-run`.

**Closing condition.** This row closes when DT has the attributable native output and exact invocation or selection that identify both failures and their results. Engineering can then record the test, source and cause for each. [N2-2 M6][m6] · [R8-2 attribution][attribution]

### AC13

**Carry origin.** Boss-next12 AC13 (AB13 / AA13 / Z13 / Y13 / X13 / W13 / V18 / U18 / T18 / M18 → AC13). [Source row][work]

**Return status at open.** RETURN NOT PRESENT. Exact search label `AC13-first-app-delta`. Row-specific records searched: R11 named comparison inventory and N12-2 historical gap review. The requisite AC1 original and evidence identifying the first unmatched historical file/test were absent.

**Issued source.** [`build/next13-2` @ `36e6c756ef33f39c1437e381d1621979771f9b97`](https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac13).

**App delta, First**

**Owner** NAMED OTHER, Round 3 application execution record custodian.

**Action for DT to forward.** Recover the Round 3 named application selection and exact invocation and filters, or the original named runner output with the exact invocation and selection, retaining the historical order and any recorded per-test result. Point to any original entry that establishes the first unmatched file and test name against the recorded named comparison inventory. Send the source and any existing match evidence to DT privately as `AC13-first-app-delta`. A private pointer to the AC1 return can supply the shared original. [Named comparison inventory][inventory]

**Closing condition.** This row closes when DT has the returned original that supports identification of the first unmatched file and test in historical order and the evidence-backed individual disposition is recorded. Engineering does the named comparison when the match is absent from the original record. [N2-2 M18][m18] · [N2-2 M1][m1]

### AC14

**Carry origin.** Boss-next12 AC14 (AB14 / AA14 / Z14 / Y14 / X14 / W14 / V19 / U19 / T19 / M19 → AC14). [Source row][work]

**Return status at open.** RETURN NOT PRESENT. Exact search label `AC14-second-app-delta`. Row-specific records searched: R11 named comparison inventory and N12-2 historical gap review. The requisite AC1 original and evidence identifying the second unmatched historical file/test were absent.

**Issued source.** [`build/next13-2` @ `36e6c756ef33f39c1437e381d1621979771f9b97`](https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac14).

**App delta, Second**

**Owner** NAMED OTHER, Round 3 application execution record custodian.

**Action for DT to forward.** Recover the Round 3 named application selection and exact invocation and filters, or the original named runner output with the exact invocation and selection, retaining the historical order and any recorded per-test result. Point to any original entry that establishes the second unmatched file and test name against the recorded named comparison inventory. Send the source and any existing match evidence to DT privately as `AC14-second-app-delta`. A private pointer to the AC1 return can supply the shared original. [Named comparison inventory][inventory]

**Closing condition.** This row closes when DT has the returned original that supports identification of the second unmatched file and test in historical order and the evidence-backed individual disposition is recorded. Engineering does the named comparison when the match is absent from the original record. [N2-2 M19][m19] · [N2-2 M1][m1]

### AC15

**Carry origin.** Boss-next12 AC15 (AB15 / AA15 / Z15 / Y15 / X15 / W15 / V20 / U20 / T20 / M20 → AC15). [Source row][work]

**Return status at open.** RETURN NOT PRESENT. Exact search label `AC15-third-app-delta`. Row-specific records searched: R11 named comparison inventory and N12-2 historical gap review. The requisite AC1 original and evidence identifying the third unmatched historical file/test were absent.

**Issued source.** [`build/next13-2` @ `36e6c756ef33f39c1437e381d1621979771f9b97`](https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac15).

**App delta, Third**

**Owner** NAMED OTHER, Round 3 application execution record custodian.

**Action for DT to forward.** Recover the Round 3 named application selection and exact invocation and filters, or the original named runner output with the exact invocation and selection, retaining the historical order and any recorded per-test result. Point to any original entry that establishes the third unmatched file and test name against the recorded named comparison inventory. Send the source and any existing match evidence to DT privately as `AC15-third-app-delta`. A private pointer to the AC1 return can supply the shared original. [Named comparison inventory][inventory]

**Closing condition.** This row closes when DT has the returned original that supports identification of the third unmatched file and test in historical order and the evidence-backed individual disposition is recorded. Engineering does the named comparison when the match is absent from the original record. [N2-2 M20][m20] · [N2-2 M1][m1]

### AC17

**Carry origin.** Boss-next12 AC17 (AB17 / AA17 / Z17 / Y18 / New in N8. X / W / V / U / T / M: none. → AC17). [Source row][work]

**Return status at open.** RETURN NOT PRESENT. Exact search label `AC17-bossplus-notification-evidence`. Row-specific records searched: N12-2 AC17 disposition and N13-5 closing inventory. Registration and intake wiring and the conflicting dated claim are present, while provider configuration, capture and matching delivery artifacts for the recorded synthetic event are absent.

**Issued source.** [`build/next13-2` @ `36e6c756ef33f39c1437e381d1621979771f9b97`](https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md#ac17).

**bossplus form notification**

**Owner** NAMED OTHER, bossplus Netlify notification and QA evidence custodian.

**Action for DT to forward.** Recover the three original records for `boss-fundraising-interest` and the single authorized November 29 synthetic QA submission. Send DT a private attachment or access-controlled archive link labeled `AC17-bossplus-notification-evidence` with the following evidence:

1. Original provider notification configuration export or dated readback identifying the form and the designated recipient, David.
2. Original provider capture receipt or event ID for that November 29 synthetic submission.
3. Matching recipient receipt or trusted delivery trace tied to the existing captured event.

Use the already recorded synthetic submission for the capture and delivery evidence. Keep provider details and receipt contents in the private return.

**Closing condition.** This row closes when DT has the configuration, capture and matching delivery records and can establish each of those three states from its own artifact. [N8-1 original finding][n8-form] · [N12-2 AC17 disposition][n12-form]

[issued]: https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md
[work]: https://github.com/eaglevisiondigital/theboss/blob/85d822c0e98a170a6f9df21b20b2614b4393dbb0/docs/NEXT13_1_WORK_TABLE.md#carry-chain-and-assignments
[n125]: https://github.com/eaglevisiondigital/theboss/blob/9b6b2fb40497b3290da799832e480c30fb8d2298/docs/NEXT12_5_CLOSING_STATEMENT.md
[m1]: https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m1
[m2]: https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m2
[m3]: https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m3
[m4]: https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m4
[m5]: https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m5
[m6]: https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m6
[m18]: https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m18
[m19]: https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m19
[m20]: https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#m20
[inventory]: https://github.com/eaglevisiondigital/theboss/blob/7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2/docs/ROUND_11_APP_TEST_INVENTORY.jsonl
[replay]: https://github.com/eaglevisiondigital/theboss/blob/bf234b315f3ae4facd36609342b7b7ebae9711ec/docs/ROUND_13_SQL_REPLAY.md#historical-754-assertion-db-replay
[guards]: https://github.com/eaglevisiondigital/theboss/blob/cacd4f3b253e545f9d27caf8721d9a2e84932108/docs/ROUND_7_PREVIEW_GUARDS.md
[routes]: https://github.com/eaglevisiondigital/theboss/blob/d4325e252c74ac9a85e73319444d237171ccc709/docs/ROUND_8_PREVIEW_ROUTES.md
[signed]: https://github.com/eaglevisiondigital/theboss/blob/ccee2149a5fbf689a0d8a99aa7a0c93c2bc36bde/docs/ROUND_7_SIGNED_HOSTED_ASSERTIONS.md
[attribution]: https://github.com/eaglevisiondigital/theboss/blob/2d4e884c8214839e109d396dcc555a4278fd390d/docs/ROUND_8_APP_TEST_SCOPE.md#round-7-opening-state
[n8-form]: https://github.com/eaglevisiondigital/theboss/blob/5d20cc92411ce5ca352a28eef1056032b076fae7/docs/NEXT8_1_ESTABLISHMENT.md#form-notification-finding
[n12-form]: https://github.com/eaglevisiondigital/theboss/blob/202c4709b7573020886c66e5aaad0c130c7548dc/docs/NEXT12_2_CLOSING_RECORD.md#ac17-bossplus-form-notification
