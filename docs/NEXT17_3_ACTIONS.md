# N17-3 named-owner actions, advancement pass B

BOSS is not live and is not processing funds.

| Charter form | Count |
| --- | ---: |
| CLOSED ON EVIDENCE | 0 |
| ACTION OUTSTANDING, RESTATED EXACT | 5 |
| CHARTER FAILURE | 0 |

All five entries were staged for receipt and each retains its exact N16 action, owner, return, destination and closing condition. N17-3 committed the source and receiving findings before issuing these records. The blocked input in each row is its original owner packet. The historical source searches explain why that packet cannot be obtained from the retrievable engineering record. Prior forwarding in DT's private channel is unverified. The individual action instructions are ready for DT to forward. [Committed source and receipt evidence](NEXT17_3_PASS_B_NONARRIVAL.md) · [N17-1 exact action table](NEXT17_1_ACTION_TABLE.md) · [N17-1 blocker table](NEXT17_1_BLOCKER_TABLE.md)

**C10 platform preview** is DECIDED, owner-only, for later protected execution under AC3–AC5. **C11 bossplus preview** is DECIDED and separately owner-only. AC4's later target is the one identified by its historical return. AC17 concerns the existing synthetic event only. [N17-1 approvals](NEXT17_1_ESTABLISHMENT.md#approvals-and-approved-decisions)

## AC2

**OUTSTANDING: `AC2-round3-database-replay`, the original Round 3 database replay pack with assertion selection, runnable invocation and synthetic fixture provenance, owed by NAMED OTHER, Round 3 database replay record custodian.**

**FORM 2 · ACTION OUTSTANDING, RESTATED EXACT.**

**Blocker disposition.** NO BLOCKER STATED IN BOSS-NEXT16. The missing 754-assertion selection, invocation and synthetic fixture set cannot be reconstructed from the observed Round 3 count and the later SQL audits. Owner-side private delivery remains unverified. [N17-3 non-arrival evidence](https://github.com/eaglevisiondigital/theboss/blob/d91e47300214f7f56977b8e4be074dcba0639adc/docs/NEXT17_3_PASS_B_NONARRIVAL.md#ac2) · [Assigned blocker](NEXT17_1_BLOCKER_TABLE.md#ac2)

**Historical database replay / Historical DB replay**

**Owner** NAMED OTHER, Round 3 database replay record custodian.

**Action for DT to forward.** Recover the Round 3 database replay pack for the run recorded at 754 assertions. Return its original suite selection or assertion manifest, its exact runnable command or harness, and the synthetic fixtures used by that run. Original assertion-level artifacts qualify if they establish those same runnable inputs and fixture provenance. Send the originals or a pinned ref containing them to DT as a private attachment or access-controlled archive link labeled `AC2-round3-database-replay`.

**Closing condition.** This row closes when DT has original evidence establishing the historical assertion set, invocation and synthetic fixtures. That return enables the single historical selection replay and classification of any measured mismatches. [Issued action][ac2] · [Replay provenance][replay]

**Receiving record.** `AC2-round3-database-replay/receipt.json` in DT's private intake. [Prepare and check the receipt](#private-intake-and-verification).

1. In `original_round3_run`, cite the original Round 3 run recorded at 754 assertions. Reconcile the named suites or assertion IDs from its original selection or assertion-level output in `assertion_selection`. Record the source path and selection filter.
2. In `runnable_invocation`, cite the original exact command or harness entry point, arguments and resolved suite files. Record the supplied command in the private receipt as evidence.
3. In `synthetic_fixture_provenance`, trace each selected suite to the original synthetic fixtures or generators it uses. Cite the pinned source for each. In `same_run_correlation`, cite the original identifiers that link this selection, invocation and fixture set to the same run.

The original packet can satisfy the closing condition before the later single replay. If that replay is later performed, use the verified selection on an isolated local database and record native output and per-assertion differences. [N14-3 verification basis][n14-ac2]

**Exact issued source.** [N16-3 action](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#ac2) · [N17-1 action table](NEXT17_1_ACTION_TABLE.md#ac2)

## AC3

**OUTSTANDING: `AC3-round3-preview-guards`, the original four-case preview guard manifest, expected results, runner and preview configuration, owed by NAMED OTHER, Round 3 preview guard suite record custodian.**

**FORM 2 · ACTION OUTSTANDING, RESTATED EXACT.**

**Blocker disposition.** NO BLOCKER STATED IN BOSS-NEXT16. The historical suite and configuration are absent from the reconstructed baseline, leaving all four original callable cases unavailable. Owner-side private delivery remains unverified. [N17-3 non-arrival evidence](https://github.com/eaglevisiondigital/theboss/blob/d91e47300214f7f56977b8e4be074dcba0639adc/docs/NEXT17_3_PASS_B_NONARRIVAL.md#ac3) · [Assigned blocker](NEXT17_1_BLOCKER_TABLE.md#ac3)

**Historical preview guards**

**Owner** NAMED OTHER, Round 3 preview guard suite record custodian.

**Action for DT to forward.** Recover the Round 3 four-case preview guard suite. Return the original manifest with all four callable case definitions, their exact expected results, and the matching runner and preview configuration. A retrievable original ref with paths to those files is an accepted return. Send the files or ref to DT as a private attachment or access-controlled archive link labeled `AC3-round3-preview-guards`.

**Closing condition.** This row closes when DT has the four original callable cases, exact expected results and compatible runner and configuration. A later suite run requires the authorized, protected platform target under AC7. [Issued action][ac3] · [Guard provenance][guards] · [AC7 authorization path][ac7]

**Receiving record.** `AC3-round3-preview-guards/receipt.json` in DT's private intake. [Prepare and check the receipt](#private-intake-and-verification).

1. In `original_round3_suite`, cite the original source of the four-case manifest.
2. For `guard_case_1` through `guard_case_4`, record each distinct manifest name, its callable definition, exact expected result, matching runner selection and configuration reference. Cite the original entry and definition for each case.
3. In `runner_and_invocation` and `preview_configuration`, cite the runner entry point and exact invocation, and resolve the expected settings and test inputs for all four cases. Record any mismatch against the original expectation by case.

Any later run remains subject to the protected, owner-only platform authorization under AC7. [N14-3 verification basis][n14-ac3]

**Exact issued source.** [N16-3 action](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#ac3) · [N17-1 action table](NEXT17_1_ACTION_TABLE.md#ac3)

## AC4

**OUTSTANDING: `AC4-historical-preview-routes`, the original historical route manifest, expected responses, invocation and emitter-linked home-redirect trace, owed by NAMED OTHER, historical preview route execution record custodian.**

**FORM 2 · ACTION OUTSTANDING, RESTATED EXACT.**

**Blocker disposition.** NO BLOCKER STATED IN BOSS-NEXT16. The reported redirect has no retrievable original trace or emitter identity, and the later selected loopback routes cannot supply the historical manifest or invocation. Owner-side private delivery remains unverified. [N17-3 non-arrival evidence](https://github.com/eaglevisiondigital/theboss/blob/d91e47300214f7f56977b8e4be074dcba0639adc/docs/NEXT17_3_PASS_B_NONARRIVAL.md#ac4) · [Assigned blocker](NEXT17_1_BLOCKER_TABLE.md#ac4)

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

**Exact issued source.** [N16-3 action](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#ac4) · [N17-1 action table](NEXT17_1_ACTION_TABLE.md#ac4)

## AC5

**OUTSTANDING: `AC5-round3-signed-hosted`, the original Round 3/R3-2 signed hosted runner and all nine case definitions, exact roles, expectations and synthetic fixtures, owed by NAMED OTHER, Round 3 signed hosted integration record custodian.**

**FORM 2 · ACTION OUTSTANDING, RESTATED EXACT.**

**Blocker disposition.** NO BLOCKER STATED IN BOSS-NEXT16. The original runner and source revisions cannot be resolved, and the retrievable record contains no original definitions for six of the nine case positions. Owner-side private delivery remains unverified. [N17-3 non-arrival evidence](https://github.com/eaglevisiondigital/theboss/blob/d91e47300214f7f56977b8e4be074dcba0639adc/docs/NEXT17_3_PASS_B_NONARRIVAL.md#ac5) · [Assigned blocker](NEXT17_1_BLOCKER_TABLE.md#ac5)

**Historical signed hosted assertions**

**Owner** NAMED OTHER, Round 3 signed hosted integration record custodian.

**Action for DT to forward.** Recover the source-attributable Round 3/R3-2 signed hosted runner identified by the R7-4 provenance record. Return its nine runnable case definitions with exact roles, expected assertions and synthetic fixtures. Include the reviewed synthetic inputs for the three described workflows, including campaign and Wallet fixtures, and the definitions, roles, expectations and fixtures for the other six cases. Send the originals or pinned runnable source to DT as a private attachment or access-controlled archive link labeled `AC5-round3-signed-hosted`.

**Closing condition.** This row closes when DT has an attributable runner and runnable definitions, expected results and synthetic inputs for all nine cases. Any later execution requires the protected, pinned synthetic target and authorized synthetic sessions under AC7 and AC11. [Issued action][ac5] · [Signed-runner provenance][signed] · [AC7][ac7] · [AC11][ac11]

**Receiving record.** `AC5-round3-signed-hosted/receipt.json` in DT's private intake. [Prepare and check the receipt](#private-intake-and-verification).

1. In `original_round3_r3_2_run`, cite the original Round 3/R3-2 source named by R7-4. In `signed_runner_and_selection`, give the source-attributable runner, entry point and exact case selection for the signed hosted run.
2. For `signed_case_1` through `signed_case_9`, cite each distinct selected runnable definition, exact role, expected assertion and original reviewed synthetic inputs. Trace the dependencies end to end and cite the resolved source for each.
3. In `org_tenant_denial`, `merchant_data_denial` and `financial_separation`, point to the original definitions covering Org A denial of Org B data, merchant denial of guardian, household and youth data, and the separation of proceeds, commissions, platform revenue, refunds, recognition and Wallet value. In `reviewed_campaign_and_wallet_fixtures`, cite the corresponding reviewed synthetic inputs, including both fixture sets. Keep the other six cases individually identified and verified.

Any later execution requires the protected, pinned synthetic target and authorized synthetic sessions under AC7 and AC11. [N14-3 verification basis][n14-ac5]

**Exact issued source.** [N16-3 action](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#ac5) · [N17-1 action table](NEXT17_1_ACTION_TABLE.md#ac5)

## AC17

**OUTSTANDING: `AC17-bossplus-notification-evidence`, the three-original packet for notification configuration, capture and matched delivery for the existing November 29 synthetic submission, owed by NAMED OTHER, bossplus Netlify notification and QA evidence custodian.**

**FORM 2 · ACTION OUTSTANDING, RESTATED EXACT.**

**Blocker disposition.** NO BLOCKER STATED IN BOSS-NEXT16. The pinned form source establishes registration and wiring. The provider notification configuration, captured-event record and matched recipient delivery remain unavailable. Owner-side private delivery remains unverified. [N17-3 non-arrival evidence](https://github.com/eaglevisiondigital/theboss/blob/d91e47300214f7f56977b8e4be074dcba0639adc/docs/NEXT17_3_PASS_B_NONARRIVAL.md#ac17) · [Assigned blocker](NEXT17_1_BLOCKER_TABLE.md#ac17)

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

**Exact issued source.** [N16-3 action](https://github.com/eaglevisiondigital/theboss/blob/632e1208ceec005bc2d9784bd925dc9e789cd613/docs/NEXT16_3_ACTIONS.md#ac17) · [N17-1 action table](NEXT17_1_ACTION_TABLE.md#ac17)

## Private intake and verification

The five labels and their exact checklists are available through the committed batch staging command. A fresh private batch in this task holds all five blank receipts and one forwardable note per action. DT's existing access-controlled intake remains the delivery destination in the action text. To stage the receiving records there, set `private_intake` to the access-controlled directory outside the checkout and run:

```bash
umask 077
python3 -I docs/evidence/prepare_next16_pass_b_intake.py prepare "$private_intake"
```

The command preserves existing receipts. Each action above includes the exact message to forward and the verification steps for the original, task-specific evidence. Keep the returned material private. Record the exact private source locator, receipt time, reviewer, and artifact inventory. For a returned attachment retain a private copy and record the native digest:

```bash
sha256sum -- "$received_file"
```

For returned source in a retrievable repository, use the full source commit and exact path. Read the blob without running it. If a private copy is needed for inspection, write into a fresh private file and hash on successful read only:

```bash
git cat-file blob "$return_sha:$return_path" > "$private_evidence_copy" &&
  sha256sum -- "$private_evidence_copy"
```

For every verified or partial field, enter the citation and observed result from the checklist in the corresponding action entry. Record the cause of any mismatch or the precise missing component. When the original packet is filed, run the offline field check for that receipt:

```bash
python3 -I docs/evidence/prepare_next16_pass_b_intake.py check "$private_intake" --action "$action"
```

The tool reports exit `0` when the fields are complete, `1` with the outstanding fields or metadata, or `2` for invalid or inaccessible input. Close the action only upon inspecting the originals against its exact closing condition. Keep raw originals, private locators and all provider or session material in DT's private intake. Publish only the shareable evidence citation and disposition. [Intake command](evidence/prepare_next16_pass_b_intake.py) · [Receipt schema and offline check](evidence/verify_next15_pass_b_receipt.py)

## Preparation evidence

The offline preparation harness ran as `python3 -I /workspace/work/n17-3-verify-record.py` from the N17-3 checkout and exited `0`. The pilot invocation stopped at the record parser with `KeyError: AC17` before running the fixture commands. The recorded invocation recognizes the final action at end of file. It verifies the five actual blank receipt entries and prepared forwarding copies, and checks partial and complete format-only receipts in a separate temporary directory.

```text
5/5 exact owners, instructions, returns, destinations and closing conditions match N16-3 and N17-1
5/5 forward notes at 0600 match private blank receipt labels; 5/5 cite the preceding non-arrival commit
AC17: 3/4 evidence elements marked verified
Outstanding elements: capture_to_delivery_link (partial)
AC2: 5/5 evidence elements marked verified
AC3: 7/7 evidence elements marked verified
AC4: 7/7 evidence elements marked verified
AC5: 15/15 evidence elements marked verified
AC17: 4/4 evidence elements marked verified
5/5 original receipt files preserved byte-for-byte on preparation of an existing batch
```

The replay and historical or hosted checks that depend on the originals were **NOT RUN**. Provider delivery verification was **NOT RUN**. Candidate checks belong to the assembled head.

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
