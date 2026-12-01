# N16-3 named-owner actions, advancement pass B

BOSS is not live and is not processing funds.

AC2, AC3, AC4, AC5 and AC17 each exit **ACTION OUTSTANDING, RESTATED EXACT**. N16-1 established that the five owner packets were absent at opening, and none arrived during N16-3. The existing delivery labels and exact closing conditions govern the five private receiving records. N16-3 adds one command to stage all five receipts under those labels and check each receipt against its action's evidence fields. [N16-1 action table](NEXT16_1_ACTION_TABLE.md) · [Opening return search](NEXT16_1_ESTABLISHMENT.md#owner-return-search)

The platform preview designation is **DECIDED, OWNER-ONLY** for the later protected execution gates under AC3–AC5. [N16-1 approvals](NEXT16_1_ESTABLISHMENT.md#approvals-and-approved-decisions)

The bossplus preview designation is **DECIDED, OWNER-ONLY** as a separate preview. AC4 uses the eligible target identified by its eventual return, and AC17 concerns the existing synthetic event. [N16-1 approvals](NEXT16_1_ESTABLISHMENT.md#approvals-and-approved-decisions)

| Charter form | Count |
| --- | ---: |
| CLOSED ON EVIDENCE | 0 |
| ACTION OUTSTANDING, RESTATED EXACT | 5 |
| CHARTER FAILURE | 0 |

## AC2

**OUTSTANDING: `AC2-round3-database-replay`, the original Round 3 database replay pack with assertion selection, runnable invocation and synthetic fixture provenance, owed by NAMED OTHER, Round 3 database replay record custodian.**

**FORM 2 · ACTION OUTSTANDING, RESTATED EXACT.**

**Historical database replay / Historical DB replay**

**Owner** NAMED OTHER, Round 3 database replay record custodian.

**Action for DT to forward.** Recover the Round 3 database replay pack for the run recorded at 754 assertions. Return its original suite selection or assertion manifest, its exact runnable command or harness, and the synthetic fixtures used by that run. Original assertion-level artifacts qualify if they establish those same runnable inputs and fixture provenance. Send the originals or a pinned ref containing them to DT as a private attachment or access-controlled archive link labeled `AC2-round3-database-replay`.

**Closing condition.** This row closes when DT has original evidence establishing the historical assertion set, invocation and synthetic fixtures. That return enables the single historical selection replay and classification of any measured mismatches. [Issued action][ac2] · [Replay provenance][replay]

**Receiving record.** `AC2-round3-database-replay/receipt.json` in DT's private intake. [Prepare and check the receipt](#private-intake-and-verification).

1. In `original_round3_run`, cite the original Round 3 run recorded at 754 assertions. Reconcile the named suites or assertion IDs from its original selection or assertion-level output in `assertion_selection`. Record the source path and selection filter.
2. In `runnable_invocation`, cite the original exact command or harness entry point, arguments and resolved suite files. Record the supplied command in the private receipt as evidence.
3. In `synthetic_fixture_provenance`, trace each selected suite to the original synthetic fixtures or generators it uses. Cite the pinned source for each. In `same_run_correlation`, cite the original identifiers that link this selection, invocation and fixture set to the same run.

The original packet can satisfy the closing condition before the later single replay. If that replay is later performed, use the verified selection on an isolated local database and record native output and per-assertion differences. [N14-3 verification basis][n14-ac2]

**Return at N16 close.** RETURN NOT PRESENT. [N16-1 action establishment](NEXT16_1_ACTION_TABLE.md#ac2) · [Issued N15 action](https://github.com/eaglevisiondigital/theboss/blob/82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a/docs/NEXT15_3_ACTIONS.md#ac2)


## AC3

**OUTSTANDING: `AC3-round3-preview-guards`, the original four-case preview guard manifest, expected results, runner and preview configuration, owed by NAMED OTHER, Round 3 preview guard suite record custodian.**

**FORM 2 · ACTION OUTSTANDING, RESTATED EXACT.**

**Historical preview guards**

**Owner** NAMED OTHER, Round 3 preview guard suite record custodian.

**Action for DT to forward.** Recover the Round 3 four-case preview guard suite. Return the original manifest with all four callable case definitions, their exact expected results, and the matching runner and preview configuration. A retrievable original ref with paths to those files is an accepted return. Send the files or ref to DT as a private attachment or access-controlled archive link labeled `AC3-round3-preview-guards`.

**Closing condition.** This row closes when DT has the four original callable cases, exact expected results and compatible runner and configuration. A later suite run requires the authorized, protected platform target under AC7. [Issued action][ac3] · [Guard provenance][guards] · [AC7 authorization path][ac7]

**Receiving record.** `AC3-round3-preview-guards/receipt.json` in DT's private intake. [Prepare and check the receipt](#private-intake-and-verification).

1. In `original_round3_suite`, cite the original source of the four-case manifest.
2. For `guard_case_1` through `guard_case_4`, record each distinct manifest name, its callable definition, exact expected result, matching runner selection and configuration reference. Cite the original entry and definition for each case.
3. In `runner_and_invocation` and `preview_configuration`, cite the runner entry point and exact invocation, and resolve the expected settings and test inputs for all four cases. Record any mismatch against the original expectation by case.

Any later run remains subject to the protected, owner-only platform authorization under AC7. [N14-3 verification basis][n14-ac3]

**Return at N16 close.** RETURN NOT PRESENT. [N16-1 action establishment](NEXT16_1_ACTION_TABLE.md#ac3) · [Issued N15 action](https://github.com/eaglevisiondigital/theboss/blob/82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a/docs/NEXT15_3_ACTIONS.md#ac3)


## AC4

**OUTSTANDING: `AC4-historical-preview-routes`, the original historical route manifest, expected responses, invocation and emitter-linked home-redirect trace, owed by NAMED OTHER, historical preview route execution record custodian.**

**FORM 2 · ACTION OUTSTANDING, RESTATED EXACT.**

**Preview route set / Current route set and historical route equivalence**

**Owner** NAMED OTHER, historical preview route execution record custodian.

**Action for DT to forward.** Recover the execution records for the historical preview request traced by R8-3. Return the original named route manifest, each expected response, the exact invocation, and the original home-redirect response trace identifying its emitting listener and corresponding configuration. Send the originals to DT as a private attachment or access-controlled archive link labeled `AC4-historical-preview-routes`.

**Closing condition.** This row closes when DT has the attributable manifest, responses, invocation and listener-linked redirect trace. A later equivalence comparison requires the eligible exact served build under AC7 or AC8 as identified by the original record. [Issued action][ac4] · [R8-3 route attribution][routes] · [AC7][ac7] · [AC8][ac8]

**Receiving record.** `AC4-historical-preview-routes/receipt.json` in DT's private intake. [Prepare and check the receipt](#private-intake-and-verification).

1. In `original_r8_3_request`, cite the original evidence linking the packet to the request examined in R8-3. In `named_route_manifest` and `expected_responses`, join each named method and path to its original expected status and any originally asserted response or redirect details.
2. In `exact_invocation`, cite the recorded command or harness and arguments. Reconcile its route selection, target reference and redirect handling with the manifest and trace.
3. In `home_redirect_trace`, cite the original request, status and redirect location. In `emitting_listener_and_configuration`, cite the trace identifier and the configuration showing the listener that emitted that historical response.
4. In `eligible_target_line`, record the original artifact's target evidence for a later exact served-build comparison under AC7 or AC8. Identify any trace or target correlation missing from a partial return.

The platform and bossplus previews are each owner-only. [N14-3 verification basis][n14-ac4]

**Return at N16 close.** RETURN NOT PRESENT. [N16-1 action establishment](NEXT16_1_ACTION_TABLE.md#ac4) · [Issued N15 action](https://github.com/eaglevisiondigital/theboss/blob/82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a/docs/NEXT15_3_ACTIONS.md#ac4)


## AC5

**OUTSTANDING: `AC5-round3-signed-hosted`, the original Round 3/R3-2 signed hosted runner and all nine case definitions, exact roles, expectations and synthetic fixtures, owed by NAMED OTHER, Round 3 signed hosted integration record custodian.**

**FORM 2 · ACTION OUTSTANDING, RESTATED EXACT.**

**Historical signed hosted assertions**

**Owner** NAMED OTHER, Round 3 signed hosted integration record custodian.

**Action for DT to forward.** Recover the source-attributable Round 3/R3-2 signed hosted runner identified by the R7-4 provenance record. Return its nine runnable case definitions with exact roles, expected assertions and synthetic fixtures. Include the reviewed synthetic inputs for the three described workflows, including campaign and Wallet fixtures, and the definitions, roles, expectations and fixtures for the other six cases. Send the originals or pinned runnable source to DT as a private attachment or access-controlled archive link labeled `AC5-round3-signed-hosted`.

**Closing condition.** This row closes when DT has an attributable runner and runnable definitions, expected results and synthetic inputs for all nine cases. Any later execution requires the protected, pinned synthetic target and authorized synthetic sessions under AC7 and AC11. [Issued action][ac5] · [Signed-runner provenance][signed] · [AC7][ac7] · [AC11][ac11]

**Receiving record.** `AC5-round3-signed-hosted/receipt.json` in DT's private intake. [Prepare and check the receipt](#private-intake-and-verification).

1. In `original_round3_r3_2_run`, cite the original Round 3/R3-2 source named by R7-4. In `signed_runner_and_selection`, give the source-attributable runner, entry point and exact case selection for the signed hosted run.
2. For `signed_case_1` through `signed_case_9`, cite each distinct selected runnable definition, exact role, expected assertion and original reviewed synthetic inputs. Trace the dependencies end to end and cite the resolved source for each.
3. In `org_tenant_denial`, `merchant_data_denial` and `financial_separation`, point to the original definitions covering Org A denial of Org B data, merchant denial of guardian, household and youth data, and the separation of proceeds, commissions, platform revenue, refunds, recognition and Wallet value. In `reviewed_campaign_and_wallet_fixtures`, cite the corresponding reviewed synthetic inputs, including both fixture sets. Keep the other six cases individually identified and verified.

Any later execution requires the protected, pinned synthetic target and authorized synthetic sessions under AC7 and AC11. [N14-3 verification basis][n14-ac5]

**Return at N16 close.** RETURN NOT PRESENT. [N16-1 action establishment](NEXT16_1_ACTION_TABLE.md#ac5) · [Issued N15 action](https://github.com/eaglevisiondigital/theboss/blob/82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a/docs/NEXT15_3_ACTIONS.md#ac5)


## AC17

**OUTSTANDING: `AC17-bossplus-notification-evidence`, the three-original packet for notification configuration, capture and matched delivery for the existing November 29 synthetic submission, owed by NAMED OTHER, bossplus Netlify notification and QA evidence custodian.**

**FORM 2 · ACTION OUTSTANDING, RESTATED EXACT.**

**bossplus form notification**

**Owner** NAMED OTHER, bossplus Netlify notification and QA evidence custodian.

**Action for DT to forward.** Recover the three original records for `boss-fundraising-interest` and the single authorized November 29 synthetic QA submission. Send DT a private attachment or access-controlled archive link labeled `AC17-bossplus-notification-evidence` with the following evidence:

1. Original provider notification configuration export or dated readback identifying the form and the designated recipient, David.
2. Original provider capture receipt or event ID for that November 29 synthetic submission.
3. Matching recipient receipt or trusted delivery trace tied to the existing captured event.

Use the already recorded synthetic submission for the capture and delivery evidence. Keep provider details and receipt contents in the private return.

**Closing condition.** This row closes when DT has the configuration, capture and matching delivery records and can establish each of those three states from its own artifact. [Issued action][ac17] · [Form finding][form-finding] · [AC17 disposition][form-disposition]

**Receiving record.** `AC17-bossplus-notification-evidence/receipt.json` in DT's private intake. [Prepare and check the receipt](#private-intake-and-verification).

1. In `provider_notification_configuration`, cite the dated original configuration evidence for the form `boss-fundraising-interest` and designated recipient David.
2. In `existing_synthetic_capture`, cite the original provider capture or retrievable event record for that form and the authorized November 29 synthetic submission. Record its event identifier and time in the private receipt.
3. In `matching_recipient_delivery`, cite the original recipient receipt or trusted trace establishing delivery to the designated recipient. In `capture_to_delivery_link`, record the original correlation reference or trusted trace tying delivery to the same captured event.

Use the existing event for the entire verification. [N14-3 verification basis][n14-ac17]

**Return at N16 close.** RETURN NOT PRESENT. [N16-1 action establishment](NEXT16_1_ACTION_TABLE.md#ac17) · [Issued N15 action](https://github.com/eaglevisiondigital/theboss/blob/82c23ffdf9f2783d9ff2df9f916e7877d0d9af6a/docs/NEXT15_3_ACTIONS.md#ac17)

## Private intake and verification

Use DT's existing access-controlled intake outside the checkout. Run the N16-3 tool from the checkout to prepare all five receipts. It derives the directory names and evidence fields from the issued Pass B checker and uses the existing receipt format, so a receipt already prepared in N15 is preserved.

```sh
python3 -I docs/evidence/prepare_next16_pass_b_intake.py prepare "$private_intake"
python3 -I docs/evidence/prepare_next16_pass_b_intake.py check "$private_intake"
```

Add `--action AC2`, `--action AC3`, `--action AC4`, `--action AC5` or `--action AC17` to operate on one record. Preparation creates new receipt directories with mode `0700` and installs completed templates with mode `0600`. An existing receipt is preserved.

When the owner packet reaches DT, keep the attachment or exact immutable ref and private paths in the intake. Record receipt time, the private source locator and verifier in the receipt. In the artifact inventory, record each received filename and SHA-256 or the full source commit and exact paths. For received files, run `sha256sum -- "$received_file"`. For a Git return, inspect original blobs as data with `git cat-file blob "$return_sha:$return_path"`. The action-specific steps above determine which original evidence to cite against each field. Record an exact source citation and the finding for every `verified` or `partial` field. Give the precise absent element for a `missing` field and the exact remainder for each `partial` field.

Run `check` for the updated receipt. Exit `0` means the receipt fields are complete. Exit `1` lists the pending fields or receipts, and exit `2` identifies unavailable or invalid input. The reviewer closes an action on the cited originals and recorded findings against the unchanged closing condition. For a partial return, record the specific shortfall for each affected element and re-issue the action with that exact missing remainder. Use a shareable citation and disposition in the branch record. Keep originals, private locators, provider records and any session material in DT's private intake. The check reads receipt records offline. [N16 receipt command](evidence/prepare_next16_pass_b_intake.py) · [Inherited evidence schema and checker](evidence/verify_next15_pass_b_receipt.py)

## Preparation evidence

The offline format-only driver ran as `python3 -I /workspace/work/n16-3-prep-check.py` from the N16-3 checkout and exited `0`. It checked the issued text against N16-1 and the N15 action record. It invoked the new `prepare` and `check` commands with a temporary private intake, tested the five blank receipts and their modes, and exercised pending, complete and invalid inputs. The positive receipt contains format-only strings, so it establishes checker behavior for a complete receipt.

```text
AC3: receipt has not been prepared
AC2: created AC2-round3-database-replay/receipt.json
AC3: created AC3-round3-preview-guards/receipt.json
AC4: created AC4-historical-preview-routes/receipt.json
AC5: created AC5-round3-signed-hosted/receipt.json
AC17: created AC17-bossplus-notification-evidence/receipt.json
5/5 issued owner, action, outstanding line and closing condition matched both source records.
5/5 synthetic receipts matched the inherited schema and used modes 0700 / 0600.
AC2: 0/5 evidence elements marked verified
AC3: 0/7 evidence elements marked verified
AC4: 0/7 evidence elements marked verified
AC5: 0/15 evidence elements marked verified
AC17: 0/4 evidence elements marked verified
Repeat preparation preserved the populated AC17 receipt byte for byte.
AC17: 3/4 evidence elements marked verified
Outstanding elements: capture_to_delivery_link (partial)
AC17: 4/4 evidence elements marked verified
Receipt fields complete. The cited originals and verifier's findings govern closure.
AC17: action or delivery label differs from the template
AC3: receipt directory and file must not be symbolic links
Checkout intake rejected with exit 2.
N16-3 preparation check passed.
```

AC2's historical PostgreSQL replay, AC3's preview guard suite, AC4's served-build route equivalence, AC5's signed hosted assertions and AC17's provider configuration, capture and delivery verification are **NOT RUN**. Their original owner packets did not arrive. The receipt checks used format-only synthetic records. The platform candidate's four local checks are sequenced to N16-5.

[n14-ac2]: https://github.com/eaglevisiondigital/theboss/blob/d7a5c9b7dbed3ba77a20737d661745ee6533e242/docs/NEXT14_3_ACTIONS.md#ac2
[n14-ac3]: https://github.com/eaglevisiondigital/theboss/blob/d7a5c9b7dbed3ba77a20737d661745ee6533e242/docs/NEXT14_3_ACTIONS.md#ac3
[n14-ac4]: https://github.com/eaglevisiondigital/theboss/blob/d7a5c9b7dbed3ba77a20737d661745ee6533e242/docs/NEXT14_3_ACTIONS.md#ac4
[n14-ac5]: https://github.com/eaglevisiondigital/theboss/blob/d7a5c9b7dbed3ba77a20737d661745ee6533e242/docs/NEXT14_3_ACTIONS.md#ac5
[n14-ac17]: https://github.com/eaglevisiondigital/theboss/blob/d7a5c9b7dbed3ba77a20737d661745ee6533e242/docs/NEXT14_3_ACTIONS.md#ac17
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
