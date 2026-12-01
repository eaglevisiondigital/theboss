# N20-3 Pass B receiving preparation

BOSS is not live and is not processing funds.

N20-1 found no qualifying owner returns in the scoped GitHub and task input records. Pass B staged each exact receipt label and forwarding copy in a task-local private intake outside the checkout. The five blank receipts and their expected exit statuses are recorded below. DT's operational intake is the return destination. Delivery to the custodians and receipt in that intake are unestablished. [Opening return search](NEXT20_1_ESTABLISHMENT.md#owner-return-search) · [Exact N20 action records](NEXT20_3_ACTIONS.md)

## AC2

The prospective recipient checks the original run, assertion selection, invocation and synthetic fixture evidence against the same recorded Round 3 run. The intake exercise included exact-looking selection, invocation and fixture references with a mismatch in their run identity. The checker left `same_run_correlation` partial. The original replay packet from the Round 3 database replay record custodian is the one return owed. [Blocker and owner attribution](NEXT20_1_BLOCKER_TABLE.md#ac2) · [Native check](#n20-3-intake-run)

## AC3

The prospective recipient checks the expected result for each of four distinct callable cases against its runner selection and original preview configuration. The intake exercise supplied an expectation for the fourth case with a different configuration reference. The checker left `guard_case_4` partial. The original four-case suite with expectations, runner and configuration from the Round 3 preview guard suite record custodian is the one return owed. [Blocker and owner attribution](NEXT20_1_BLOCKER_TABLE.md#ac3) · [Native check](#n20-3-intake-run)

## AC4

The prospective recipient checks the original home redirect against its emitting listener and corresponding configuration. The intake exercise supplied a redirect and a configuration referencing different listeners. The checker left `emitting_listener_and_configuration` partial. The historical preview route execution record custodian's original manifest, responses, invocation and emitter-linked redirect trace constitute the one return owed. [Blocker and owner attribution](NEXT20_1_BLOCKER_TABLE.md#ac4) · [Native check](#n20-3-intake-run)

## AC5

The prospective recipient checks all nine distinct runnable definitions and their original roles, assertions and synthetic fixtures. The intake exercise supplied a fixture for the ninth case with a different selection reference. The checker left `signed_case_9` partial. The original runnable packet from the Round 3 signed hosted integration record custodian is the one return owed. [Blocker and owner attribution](NEXT20_1_BLOCKER_TABLE.md#ac5) · [Native check](#n20-3-intake-run)

## AC17

> The pinned form source establishes registration and wiring. The provider notification configuration, captured-event record and matched recipient delivery remain unavailable.

**EXTERNAL · STANDING EXTERNAL.** The action owner is NAMED OTHER, bossplus Netlify notification and QA evidence custodian. The Netlify site administrator or provider holds the original notification configuration and capture record. The provider holds the trusted delivery trace. Designated recipient David holds the matched receipt if the provider trace is unavailable. The one return owed is the three-original packet for the single authorized November 29 synthetic submission. [Blocker and external evidence holders](NEXT20_1_BLOCKER_TABLE.md#ac17) · [Exact action](NEXT20_3_ACTIONS.md#ac17)

N19's pinned source established the declaration of `boss-fundraising-interest` with `data-netlify` and the corresponding POST to `/__forms.html` at `2956a394c6025009560ce969d75fea8e5d5f4f03`. N19's capability record identifies form- or project-scoped provider reads and no exact matching read for an event without a capture ID. The committed November 29 record supplies the target date and form name. The capture ID or a source that attributes it, the notification configuration readback, and the matched delivery original remain with the named evidence holders. [Static registration](https://github.com/eaglevisiondigital/theboss/blob/2956a394c6025009560ce969d75fea8e5d5f4f03/public/__forms.html#L16) · [POST wiring](https://github.com/eaglevisiondigital/theboss/blob/2956a394c6025009560ce969d75fea8e5d5f4f03/app/fundraising/get-started/Intake.tsx#L11-L12) · [N19 lookup capability](https://github.com/eaglevisiondigital/theboss/blob/65902d043cf9fda75b7a8436d3363b407b889a35/docs/NEXT19_3_PASS_B_INTAKE.md#ac17)

In the private receipt, give each evidence element its own source locator, original filename or pinned source path, and corresponding checked manifest entry. Attach the native capture ID to the verified November 29 submission. Use the original trusted trace or recipient evidence to link delivery to that capture. If the delivery record uses a different identifier namespace, cite the original trace or attributable mapping that connects the two identifiers. A matching date, form and recipient with a different or unconnected capture ID leaves `capture_to_delivery_link` partial. Configuration, capture and delivery can each have valid integrity separately while their common-event link remains partial. The synthetic exercise used same-day records with the same form and recipient to check this boundary. [Private intake and verification](#private-intake-and-verification) · [Native check](#n20-3-intake-run)

## Private intake and verification

From the checkout root, set `private_intake` to DT's access-controlled absolute path outside the checkout. Prepare the action-specific receivers with the existing intake tool. It preserves an existing receipt. Use the exact issued action section as the private forwarding copy under its delivery label. [Exact action records](NEXT20_3_ACTIONS.md) · [Receipt preparation tool](evidence/prepare_next16_pass_b_intake.py)

```sh
umask 077
mkdir -p -- "$private_intake"
python3 -I docs/evidence/prepare_next16_pass_b_intake.py prepare "$private_intake"
```

Keep the received originals or the exact bytes from each cited pinned source in the private action directory. Give each original a distinct filename, record the original sender or exact source ref and path, and preserve the bytes. Set `receipt_dir` to the private action directory and assign the exact filenames to the shell's positional arguments. For each group of initially received files, create a SHA-256 manifest as shown below. Give a later supplement its own manifest. Retain the recorded filenames and all manifests in the private intake.

```sh
(cd -- "$receipt_dir" && set -C && sha256sum -- "$@" > originals.sha256)
```

For each receipt, reconcile `artifact_inventory` against the original filenames and manifest entries. Verify the manifests against the received copies. Record the attributable original, locator and observed result for every required element using the steps in the action section. Mark incomplete elements `partial` with the exact shortfall and leave unreceived elements `missing`. Before accepting a receipt, run the integrity and field checks from the checkout root. Set `action` to the action ID and repeat the manifest check for any independent supplement, using its corresponding manifest name.

```sh
(cd -- "$receipt_dir" && sha256sum --check --strict -- originals.sha256) &&
  python3 -I docs/evidence/verify_next15_pass_b_receipt.py check "$action" "$receipt_dir/receipt.json"
```

A native integrity failure blocks verification of the affected originals. The receipt checker exits 0 for complete fields, 1 for missing or partial elements or metadata, and 2 for an invalid receipt. A complete field check supports the DT review against the action's closing condition. The review relies on attributable originals and their substantive findings. [Receipt checker and slot definitions](evidence/verify_next15_pass_b_receipt.py)

## N20-3 intake run

`python3 -I /workspace/work/n20-3-private/exercise_intake.py` ran from the Pass B checkout at round base `f75bcc887277a11a1155a5097032ca4cc4539af9` with the refreshed working-tree action record and exited 0. The initial scratch run prepared the five blank receipts and four forwarding copies, then encountered a parser boundary error at the final blocker heading. The corrected scratch harness preserved existing receipts and checked all five forwarding copies, then ran the synthetic receipt exercise. The blank receipt check used a separate task-local batch outside the checkout with 0700 action directories and 0600 files. The synthetic exercise hashed each original copy before running the existing receipt checker. Its conclusions concern the receipt structure and recorded partial fields. [Exact action records](NEXT20_3_ACTIONS.md) · [Receipt checker](evidence/verify_next15_pass_b_receipt.py)

```text
AC2: kept existing AC2-round3-database-replay/receipt.json
AC3: kept existing AC3-round3-preview-guards/receipt.json
AC4: kept existing AC4-historical-preview-routes/receipt.json
AC5: kept existing AC5-round3-signed-hosted/receipt.json
AC17: kept existing AC17-bossplus-notification-evidence/receipt.json
AC2: 0/5 evidence elements marked verified (blank receipt, exit 1, private forwarding ready)
AC3: 0/7 evidence elements marked verified (blank receipt, exit 1, private forwarding ready)
AC4: 0/7 evidence elements marked verified (blank receipt, exit 1, private forwarding ready)
AC5: 0/15 evidence elements marked verified (blank receipt, exit 1, private forwarding ready)
AC17: 0/4 evidence elements marked verified (blank receipt, exit 1, private forwarding ready)
5/5 exact inherited outstanding lines, owners, instructions, closing conditions and receiving steps matched.
5/5 exact blockers matched the N20-1 table.
AC2 AC2: 3/3 native manifest entries OK
AC2: 4/5 evidence elements marked verified
Outstanding elements: same_run_correlation (partial)
AC3 AC3: 2/2 native manifest entries OK
AC3: 6/7 evidence elements marked verified
Outstanding elements: guard_case_4 (partial)
AC4 AC4: 2/2 native manifest entries OK
AC4: 6/7 evidence elements marked verified
Outstanding elements: emitting_listener_and_configuration (partial)
AC5 AC5: 2/2 native manifest entries OK
AC5: 14/15 evidence elements marked verified
Outstanding elements: signed_case_9 (partial)
AC17 other-capture: 3/3 native manifest entries OK
AC17: 3/4 evidence elements marked verified
Outstanding elements: capture_to_delivery_link (partial)
AC17 same-capture: 3/3 native manifest entries OK
AC17: 4/4 evidence elements marked verified
Receipt fields complete. The cited originals and verifier's findings govern closure.
```

**NOT RUN** · The historical database replay, historical preview guard suite, historical route equivalence, historical signed hosted assertions and AC17's provider configuration, capture and delivery verification require their scoped original records. Candidate checks are assigned separately to N20-5. [Standing record gaps](NEXT20_1_ESTABLISHMENT.md#standing-record-gaps) · [Regression assignment](NEXT20_1_REGRESSION_TABLE.md)
