# N14-3 named-owner action records

BOSS is not live and is not processing funds.

AC2, AC3, AC4, AC5 and AC17 each exit **ACTION OUTSTANDING, RESTATED EXACT**. N14-1's opening search found no returns in the received inputs, committed branch records or relevant GitHub discussions and issue/PR searches. No corresponding return appeared in the task inputs during this handoff. Each section is ready for DT to forward and provides the receiving entry and verification procedure for the one named return. [Round-base action table][table] · [Original issued actions][issued]

## Receiving procedure

DT receives each return in a private attachment or access-controlled archive under its exact label below. For a pinned source, DT records the full commit SHA, original file paths and private source locator. For a file return, DT preserves the original bytes and records the SHA-256 of the exact file with `sha256sum -- "$received_file"`. DT records the receipt date, provenance pointing to the original run or event, file names and the evidence location for each checklist item in the corresponding private receiving entry. These entries start empty. The published round record can cite a shareable evidence locator and the per-element disposition. Private provider details, credentials, receipt contents and session material stay in the private return.

Start with the original artifacts before inspecting the per-action checklist. For a Git return, `git show "$return_sha:$return_path"` reads the pinned file without invoking the returned runner. Inspect any returned command, configuration and fixture sources as data. For each item, record `VERIFIED` with its original path and line, run identifier or receipt locator, or identify the exact missing evidence. When every checklist item verifies, record the receipt against its closing condition. A partial return leaves the named missing remainder outstanding. Post-receipt runs, where relevant, follow the authorization and fixture requirements in the issued closing condition. Historical and hosted runs were **NOT RUN** in this handoff because the original returns are absent.

The platform preview is **DECIDED, OWNER-ONLY** under C10. AC3, AC4 and AC5 retain the applicable protected-target gates for future execution. The separate bossplus preview is **DECIDED, OWNER-ONLY** under C11. AC4 retains the applicable AC8 gate, and AC17 is an evidence return about the existing synthetic event. [Approvals and designation record][approvals]

## AC2

**OUTSTANDING: `AC2-round3-database-replay`, the original Round 3 database replay pack with assertion selection, runnable invocation and synthetic fixture provenance, owed by NAMED OTHER, Round 3 database replay record custodian.**

**Historical database replay / Historical DB replay**

**Owner** NAMED OTHER, Round 3 database replay record custodian.

**Action for DT to forward.** Recover the Round 3 database replay pack for the run recorded at 754 assertions. Return its original suite selection or assertion manifest, its exact runnable command or harness, and the synthetic fixtures used by that run. Original assertion-level artifacts qualify if they establish those same runnable inputs and fixture provenance. Send the originals or a pinned ref containing them to DT as a private attachment or access-controlled archive link labeled `AC2-round3-database-replay`.

**Closing condition.** This row closes when DT has original evidence establishing the historical assertion set, invocation and synthetic fixtures. That return enables the single historical selection replay and classification of any measured mismatches. [Issued action][ac2] · [Replay provenance][replay]

**Receiving entry** `AC2-round3-database-replay`, awaiting attachment or pinned source. Record the historical execution locator, assertion manifest locator, resolved command or harness entry point and fixture locator.

1. Match the original run locator to the Round 3 database replay recorded at 754 assertions. Read the original selection or enumerate the named assertions in the assertion-level evidence. Record the assertion IDs and exact selection that reconcile to the original run.
2. Resolve the exact historical invocation to the supplied harness and its arguments or filters. Check each selected file or suite resolves to the preserved source. Record the command verbatim in the private receiving entry.
3. Follow the selected suites' fixture references to the original fixture files or generators and prove their synthetic provenance from the return. Record each source or pinned path used by the command.
4. Check the assertion set, invocation and fixtures jointly describe the same run. Once received and verified, any later single replay uses the verified command and original synthetic selection on an isolated local database, saves native output and classifies any mismatch by assertion.

## AC3

**OUTSTANDING: `AC3-round3-preview-guards`, the original four-case preview guard manifest, expected results, runner and preview configuration, owed by NAMED OTHER, Round 3 preview guard suite record custodian.**

**Historical preview guards**

**Owner** NAMED OTHER, Round 3 preview guard suite record custodian.

**Action for DT to forward.** Recover the Round 3 four-case preview guard suite. Return the original manifest with all four callable case definitions, their exact expected results, and the matching runner and preview configuration. A retrievable original ref with paths to those files is an accepted return. Send the files or ref to DT as a private attachment or access-controlled archive link labeled `AC3-round3-preview-guards`.

**Closing condition.** This row closes when DT has the four original callable cases, exact expected results and compatible runner and configuration. A later suite run requires the authorized, protected platform target under AC7. [Issued action][ac3] · [Guard provenance][guards] · [AC7 authorization path][ac7]

**Receiving entry** `AC3-round3-preview-guards`, awaiting attachment or pinned source. Record the original manifest locator, four case entries, runner entry point and preview configuration locator.

1. Match the source to the Round 3 guard suite. Read the manifest and enumerate its four original case names, callable definition paths and exact expected outcomes with line or entry anchors.
2. For each case, resolve the definition from the runner's selection mechanism and identify the corresponding preview configuration and test inputs. Compare the runner's expectation to the case's original expected outcome and record any unresolved definition or configuration reference.
3. Confirm all four cases have callable definitions, exact expectations and matching runner/configuration on the original ref. Record the complete invocation and required configuration keys privately, leaving the authorized runtime target under AC7 for the later suite run.

## AC4

**OUTSTANDING: `AC4-historical-preview-routes`, the original historical route manifest, expected responses, invocation and emitter-linked home-redirect trace, owed by NAMED OTHER, historical preview route execution record custodian.**

**Preview route set / Current route set and historical route equivalence**

**Owner** NAMED OTHER, historical preview route execution record custodian.

**Action for DT to forward.** Recover the execution records for the historical preview request traced by R8-3. Return the original named route manifest, each expected response, the exact invocation, and the original home-redirect response trace identifying its emitting listener and corresponding configuration. Send the originals to DT as a private attachment or access-controlled archive link labeled `AC4-historical-preview-routes`.

**Closing condition.** This row closes when DT has the attributable manifest, responses, invocation and listener-linked redirect trace. A later equivalence comparison requires the eligible exact served build under AC7 or AC8 as identified by the original record. [Issued action][ac4] · [R8-3 route attribution][routes] · [AC7][ac7] · [AC8][ac8]

**Receiving entry** `AC4-historical-preview-routes`, awaiting the original records. Record the historical run locator, manifest and expected-response locators, invocation and redirect trace/configuration locator.

1. Match the packet to the historical preview request examined in R8-3. Join each original manifest route to its exact expected response in the return. Record method, path, status and any originally asserted response or redirect detail.
2. Read the recorded invocation and resolve its route selection, target reference and redirect-handling mode against those same original artifacts. Record its exact command or harness plus arguments.
3. Locate the home-redirect response in the original trace and match its request, response status and redirect location with the emitting listener identification and corresponding configuration. Cite the original context proving which listener emitted that historical response. R8-3's separate local observations are context for this source check.
4. Record which eligible exact served build the original identifies, under AC7 or AC8, for the later authorized comparison.

## AC5

**OUTSTANDING: `AC5-round3-signed-hosted`, the original Round 3/R3-2 signed hosted runner and all nine case definitions, exact roles, expectations and synthetic fixtures, owed by NAMED OTHER, Round 3 signed hosted integration record custodian.**

**Historical signed hosted assertions**

**Owner** NAMED OTHER, Round 3 signed hosted integration record custodian.

**Action for DT to forward.** Recover the source-attributable Round 3/R3-2 signed hosted runner identified by the R7-4 provenance record. Return its nine runnable case definitions with exact roles, expected assertions and synthetic fixtures. Include the reviewed synthetic inputs for the three described workflows, including campaign and Wallet fixtures, and the definitions, roles, expectations and fixtures for the other six cases. Send the originals or pinned runnable source to DT as a private attachment or access-controlled archive link labeled `AC5-round3-signed-hosted`.

**Closing condition.** This row closes when DT has an attributable runner and runnable definitions, expected results and synthetic inputs for all nine cases. Any later execution requires the protected, pinned synthetic target and authorized synthetic sessions under AC7 and AC11. [Issued action][ac5] · [Signed-runner provenance][signed] · [AC7][ac7] · [AC11][ac11]

**Receiving entry** `AC5-round3-signed-hosted`, awaiting attachment or pinned runnable source. Record the original hosted run and runner locators, invocation and nine case identifiers with exact role, expectation and fixture locators.

1. Trace the original runner and test selection to the Round 3/R3-2 signed hosted run identified in R7-4. Record the original hosted runner entry point, selection and proof of provenance. R7-4 also describes a distinct local SQL replay.
2. Enumerate all nine original case definitions loaded by that runner. For each case, resolve the original role and expected assertion to the precise runner/definition location. Resolve its input references to the original reviewed synthetic fixtures and record their provenance.
3. Inspect the three workflows at their original case locations: the Org A denial of Org B data, the merchant denial of guardian, household and youth data, and the separation of proceeds, commissions, platform revenue, refunds, recognition and Wallet value. Check the reviewed synthetic inputs, including campaign and Wallet fixtures, and verify that the other six also have their own attributable runnable definitions, roles, expectations and synthetic fixtures.
4. Confirm the runner, all nine definitions, assertions and their synthetic inputs resolve end to end from the received sources. Keep the later hosted execution gated on the protected pinned target and authorized synthetic sessions under AC7 and AC11.

## AC17

**OUTSTANDING: `AC17-bossplus-notification-evidence`, the three-original packet for notification configuration, capture and matched delivery for the existing November 29 synthetic submission, owed by NAMED OTHER, bossplus Netlify notification and QA evidence custodian.**

**bossplus form notification**

**Owner** NAMED OTHER, bossplus Netlify notification and QA evidence custodian.

**Action for DT to forward.** Recover the three original records for `boss-fundraising-interest` and the single authorized November 29 synthetic QA submission. Send DT a private attachment or access-controlled archive link labeled `AC17-bossplus-notification-evidence` with the following evidence:

1. Original provider notification configuration export or dated readback identifying the form and the designated recipient, David.
2. Original provider capture receipt or event ID for that November 29 synthetic submission.
3. Matching recipient receipt or trusted delivery trace tied to the existing captured event.

Use the already recorded synthetic submission for the capture and delivery evidence. Keep provider details and receipt contents in the private return.

**Closing condition.** This row closes when DT has the configuration, capture and matching delivery records and can establish each of those three states from its own artifact. [Issued action][ac17] · [Form finding][form-finding] · [AC17 disposition][form-disposition]

**Receiving entry** `AC17-bossplus-notification-evidence`, awaiting the three originals via the private return. Record a separate private verification locator for configuration, capture and delivery, and the linkage from capture to delivery. Source registration and intake wiring are pinned at `2956a394c6025009560ce969d75fea8e5d5f4f03`. [Form registration][form-source] · [Intake source][form-intake]

1. Read the original provider notification configuration export or dated readback. Confirm the form is `boss-fundraising-interest` and the provider record names David as the designated recipient. Record the exact private artifact locator and date.
2. Read the original provider capture receipt or event ID. Confirm it identifies the same form and the existing authorized November 29 synthetic QA submission. Record its private event locator and timestamp.
3. Read the original recipient receipt or trusted delivery trace. Confirm delivery to the designated recipient and join it to the captured event using the original correlation reference or trusted trace linkage. Record that linkage privately.
4. Record a distinct outcome and source locator for each of the three states. Use the existing event for the entire verification. No new form submission, provider setting change or hosted check was performed in this handoff.

## Record check

A local comparison on the N14-1 round base used `git show` on the N13-2 source and checked that the five original owner and action paragraphs and closing conditions appear verbatim, with the exact outstanding package and a receiving entry in each section. The check exited `0` and reported:

```text
AC2: original owner, action and condition matched; outstanding package and receiving entry present
AC3: original owner, action and condition matched; outstanding package and receiving entry present
AC4: original owner, action and condition matched; outstanding package and receiving entry present
AC5: original owner, action and condition matched; outstanding package and receiving entry present
AC17: original owner, action and condition matched; outstanding package and receiving entry present
```

[table]: https://github.com/eaglevisiondigital/theboss/blob/a2bcdb9afe60a3d7cc655631f210ccc015ec8115/docs/NEXT14_1_ACTION_TABLE.md
[approvals]: https://github.com/eaglevisiondigital/theboss/blob/a2bcdb9afe60a3d7cc655631f210ccc015ec8115/docs/NEXT14_1_ESTABLISHMENT.md#L80
[issued]: https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md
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
[form-source]: https://github.com/eaglevisiondigital/theboss/blob/2956a394c6025009560ce969d75fea8e5d5f4f03/public/__forms.html#L16
[form-intake]: https://github.com/eaglevisiondigital/theboss/blob/2956a394c6025009560ce969d75fea8e5d5f4f03/app/fundraising/get-started/Intake.tsx#L12
