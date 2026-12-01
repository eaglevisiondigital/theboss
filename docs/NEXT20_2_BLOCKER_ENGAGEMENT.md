# N20-2 Pass A receiving preparation and verification

BOSS is not live and is not processing funds.

All five blockers are **OWNER-SIDE**. N20-1 identified no qualifying return. Pass A checked the current upload inventory and the GitHub return, receipt, evidence and action-ID branch patterns. The inventory held only the engineer bundle, and the scoped ref query returned only the N20-1 round-base ref. The task-local intake has zero artifacts. DT's private delivery, receipt and custodian archives remain unestablished. [N20-1 opening evidence](NEXT20_1_ESTABLISHMENT.md#owner-return-search) · [N20-1 blocker table](NEXT20_1_BLOCKER_TABLE.md) · [Refreshed records](NEXT20_2_NAMED_OWNER_ACTIONS.md)

The engineering work made the Pass A receipt batch addressable at a fixed private destination. Its preparer preserves existing receipts and fills missing slots using the existing templates and receipt writer. The round staged separate private forwarding copies for the five established actions. [Committed preparer](https://github.com/eaglevisiondigital/theboss/blob/07e77be0f42820c51e236a5d5949b49d6a08342d/docs/evidence/prepare_next20_pass_a_intake.py)

## AC1

> The surviving 756-pass record is aggregate. The reported candidate and original named selection or per-test output cannot be sourced from the retrievable record. The custodian’s attributable original is the only input owed.

Prepared `AC1-round3-application-selection/receipt.json` and the forwarding copy. Record the precise locations identifying candidate `6a64675e`, the attributable original run, the named selection or native per-test output and the original invocation and filters. The receipt verifier requires all four elements to cite registered artifacts. Engineering can compare the original scope after the attributable original and exact invocation identify the historical named selection. [Original verification procedure](NEXT16_2_NAMED_OWNER_ACTIONS.md#ac1-original-application-selection) · [Round run](#verification-run)

## AC6

> The attribution reaches the opening brief. The original invocation or selected scope and the two distinct native failure results are absent from the Round 7 owning records and GitHub run search. The source-record owner’s attributable original is the only input owed.

Prepared `AC6-round7-partial-run/receipt.json` and the forwarding copy. Match the invocation or selection and native output to the same opening-brief attribution. Record separate source locators for the two original native test results. Use the following literal lookups with the exact names established by the original, then read the surrounding records to distinguish emitted results from references in diagnostics.

```sh
rg -n -F -- "$first_failure_name" "$native_output"
rg -n -F -- "$second_failure_name" "$native_output"
```

The private recovery fixture preserved an incomplete AC6 receipt unchanged while staging the other four slots, and the receipt review named only the second native failure result as outstanding. [Original verification procedure](NEXT16_2_NAMED_OWNER_ACTIONS.md#ac6-native-failure-results) · [Round run](#verification-run)

## AC13

> The first unmatched historical occurrence needs the unavailable Round 3 source, ordered selection and any original first-match evidence. The pinned comparison side and AC1 pointer route are ready. The custodian’s attributable original is the only input owed.

Prepared `AC13-first-app-delta/receipt.json` and the forwarding copy. A private sibling pointer can reference the AC1 original. Review the file, exact test name, outcome when present and mapped original location of the first historical-only occurrence. Record the independent disposition and any original first-match evidence. The round's synthetic comparator produced a distinct provisional first position. [Ordered original review](#ordered-original-review) · [Round run](#verification-run)

## AC14

> The second unmatched historical occurrence needs the unavailable Round 3 source, ordered selection and any original second-match evidence. The pinned comparison side and AC1 pointer route are ready. The custodian’s attributable original is the only input owed.

Prepared `AC14-second-app-delta/receipt.json` and the forwarding copy. A private sibling pointer can reference the AC1 original. Review the file, exact test name, outcome when present and mapped original location of the second historical-only occurrence. Record the independent disposition and any original second-match evidence. The round's synthetic comparator produced a distinct provisional second position. [Ordered original review](#ordered-original-review) · [Round run](#verification-run)

## AC15

> The third unmatched historical occurrence needs the unavailable Round 3 source, ordered selection and any original third-match evidence. The pinned comparison side and AC1 pointer route are ready. The custodian’s attributable original is the only input owed.

Prepared `AC15-third-app-delta/receipt.json` and the forwarding copy. A private sibling pointer can reference the AC1 original. Review the file, exact test name, outcome when present and mapped original location of the third historical-only occurrence. Record the independent disposition and any original third-match evidence. The round's shorter synthetic selection left the third receipt without a provisional candidate. [Ordered original review](#ordered-original-review) · [Round run](#verification-run)

## Private receiving and verification

From the checkout root, set `private_intake` to DT's access-controlled directory outside the checkout. Prepare the fixed round batch. The same command can fill any missing slots in that batch without overwriting existing receipts. Use the action records as the forwarding copies. [Round preparer](evidence/prepare_next20_pass_a_intake.py) · [Refreshed records](NEXT20_2_NAMED_OWNER_ACTIONS.md)

```sh
umask 077
batch="$private_intake/n20-pass-a"
mkdir -p -m 700 -- "$batch"
python3 -I docs/evidence/prepare_next20_pass_a_intake.py "$batch"
```

Preserve original bytes in the labeled folder and record each batch-relative path and its private source locator in the receipt. If the return points to a Git ref, record its full commit and exact path and preserve those bytes. Create the intake manifest once per received group. This example assumes `original_path` identifies one file relative to the batch and `receipt_manifest` identifies the private manifest for that group. Include the exact paths of all originals in the initial manifest. [Established receipt procedure](NEXT16_2_NAMED_OWNER_ACTIONS.md#private-receiving-records)

```sh
(cd -- "$batch" && sha256sum -- "$original_path" > "$receipt_manifest")
```

Before review, verify the original intake manifest. Record `received_at`, `verified_by`, an artifact key, exact source locator and finding per element. Leave any unverified element incomplete. Set `action` to the corresponding AC ID.

```sh
(cd -- "$batch" && sha256sum --check --strict -- "$receipt_manifest") &&
  python3 -I docs/evidence/verify_next16_pass_a_receipt.py check "$batch" "$action" > "$batch/$action-review.json"
```

Receipt exit `0` indicates readiness for substantive evidence review. Exit `1` identifies the missing elements. Exit `2` identifies an invalid or unreadable receipt or artifact. A manifest mismatch leaves the affected originals pending integrity review. Commit any verified disposition with shareable citations and retain original bytes, receipts and private source locators in the private intake. [Receipt verifier](evidence/verify_next16_pass_a_receipt.py)

## Ordered original review

For AC13–AC15, review any attributable original match evidence against the pinned named inventory. Where original match evidence is absent, set `historical_jsonl` to a private normalized copy of the original selection. Preserve one `[file, exact test name, outcome or null]` entry per occurrence in historical order, including duplicates, with a private map from ordinal to original location. Run the comparison once for that return.

```sh
python3 -I docs/evidence/prepare_app_delta_receipts.py "$historical_jsonl" "$batch"
```

The tool checks the pinned inventory digest and stages the provisional ordered comparison. Resolve earlier partly matched duplicate identities wherever they can affect the target ordinal. Each of the first, second and third positions requires its own original locator and evidence-backed disposition. [Established ordered procedure](NEXT16_2_NAMED_OWNER_ACTIONS.md#ac13ac15-ordered-historical-comparison)

## Verification run

`python3 -I /workspace/work/n20-2-check.py` ran once from the Pass A checkout at `07e77be0f42820c51e236a5d5949b49d6a08342d` with Python 3.12.14 and exited `0`. It prepared the task-local batch and checked zero-artifact receipt states, exact forwarding fields, preservation of a partial synthetic receipt on recovery, and comparison handling of a synthetic selection with too few entries to populate the third position. Only the five empty receiving slots and forwarding copies remain in the task-local private directory. The synthetic recovery and comparison ran in a separate temporary batch.

```text
AC1: created AC1-round3-application-selection/receipt.json
AC6: created AC6-round7-partial-run/receipt.json
AC13: created AC13-first-app-delta/receipt.json
AC14: created AC14-second-app-delta/receipt.json
AC15: created AC15-third-app-delta/receipt.json
5/5 blank private slots have 0700 folders, 0600 receipts, zero artifacts and exactly their expected pending fields (exit 1 each).
5/5 forwarding copies preserve the established owner, exact action, closing condition and return and link the quoted blocker and David package location.
Private recovery fixture: kept the existing AC6 partial receipt byte-for-byte at the same inode, recreated four missing slots, and named only the outstanding second native result (exit 1).
Pinned comparator synthetic two-occurrence selection: AC13/AC14 provisional ordinals 1/2, no AC15 candidate (exit 0).
Pass A preparation complete: 5 private receiving slots, 5 exact forwarding copies, 0 staged owner returns.
```

**NOT RUN.** Verification on the original Round 3 named selection, the original ordered historical comparisons and the original Round 7 partial run awaits the named custodians' originals. The candidate checks and the three standing regression dispositions are assigned to N20-5. [Standing record gaps](NEXT20_1_ESTABLISHMENT.md#standing-record-gaps) · [Regression assignments](NEXT20_1_REGRESSION_TABLE.md)
