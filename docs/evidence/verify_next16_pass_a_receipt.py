#!/usr/bin/env python3
"""Stage and inspect private N16 Pass A evidence as local data."""

import argparse
import hashlib
import json
import stat
import tempfile
from pathlib import Path


CHECKOUT = Path(__file__).resolve().parents[2]
DELTA_CHECKS = (
    "original_round3_evidence",
    "exact_invocation_and_ordered_named_selection",
    "historical_occurrence_and_match_evidence",
    "individual_disposition",
)
ACTIONS = {
    "AC1": ("AC1-round3-application-selection", (
        "round3_candidate_6a64675e",
        "original_756_pass_run",
        "original_named_selection_or_per_test_output",
        "exact_invocation_and_filters_or_selection",
    )),
    "AC6": ("AC6-round7-partial-run", (
        "round7_opening_brief_and_90_test_attribution",
        "exact_invocation_or_suite_files_and_filters",
        "native_output_from_attributed_run",
        "first_original_failure_identity_and_result",
        "second_original_failure_identity_and_result",
    )),
    "AC13": ("AC13-first-app-delta", DELTA_CHECKS),
    "AC14": ("AC14-second-app-delta", DELTA_CHECKS),
    "AC15": ("AC15-third-app-delta", DELTA_CHECKS),
}
RECEIPT_FIELDS = ("received_at", "verified_by")
ELEMENT_FIELDS = ("artifact", "locator", "finding")


def has_text(value):
    return isinstance(value, str) and bool(value.strip())


def private_directory(path):
    path = path.resolve(strict=True)
    if path.is_relative_to(CHECKOUT) or not path.is_dir():
        raise ValueError("use a private intake directory outside the checkout")
    if stat.S_IMODE(path.stat().st_mode) & 0o077:
        raise ValueError("the intake directory must deny group and other access")
    return path


def receipt_template(action):
    label, checks = ACTIONS[action]
    return {
        "action": action,
        "label": label,
        "received_at": "",
        "verified_by": "",
        "artifacts": {},
        "elements": {check: dict.fromkeys(ELEMENT_FIELDS, "") for check in checks},
    }


def create_receipts(intake):
    batch = Path(tempfile.mkdtemp(prefix="n16-pass-a-", dir=intake))
    for action, (label, _) in ACTIONS.items():
        folder = batch / label
        folder.mkdir(mode=0o700)
        (folder / "receipt.json").write_text(
            json.dumps(receipt_template(action), indent=2) + "\n", encoding="utf-8",
        )
    return batch


def artifact_inventory(batch, artifacts):
    if not isinstance(artifacts, dict):
        raise ValueError("artifacts must be keyed by the private batch-relative path")
    inventory = {}
    for path, source in artifacts.items():
        if not (has_text(path) and has_text(source)) or Path(path).is_absolute():
            raise ValueError("each artifact requires a batch-relative path and source locator")
        resolved = (batch / path).resolve(strict=True)
        if not resolved.is_relative_to(batch) or not resolved.is_file():
            raise ValueError("each artifact must be a regular file inside the private batch")
        with resolved.open("rb") as artifact:
            inventory[path] = {
                "source": source,
                "sha256": hashlib.file_digest(artifact, "sha256").hexdigest(),
            }
    return inventory


def inspect_receipt(batch, action):
    label, checks = ACTIONS[action]
    receipt_path = (batch / label / "receipt.json").resolve(strict=True)
    if not receipt_path.is_relative_to(batch) or not receipt_path.is_file():
        raise ValueError("receipt must be a regular file inside the private batch")
    receipt = json.loads(receipt_path.read_text(encoding="utf-8"))
    expected = receipt_template(action)
    if not isinstance(receipt, dict) or receipt.keys() != expected.keys():
        raise ValueError("receipt fields differ from the action template")
    if receipt["action"] != action or receipt["label"] != label:
        raise ValueError("receipt action or delivery label does not match")

    inventory = artifact_inventory(batch, receipt["artifacts"])
    elements = receipt["elements"]
    if not isinstance(elements, dict) or elements.keys() != expected["elements"].keys():
        raise ValueError("evidence elements differ from the action template")

    pending = [field for field in RECEIPT_FIELDS if not has_text(receipt[field])]
    cited = {}
    for name in checks:
        element = elements[name]
        if not isinstance(element, dict) or element.keys() != expected["elements"][name].keys():
            raise ValueError(f"{name} requires artifact, locator and finding fields")
        if not all(isinstance(value, str) for value in element.values()):
            raise ValueError(f"{name} fields must be text")
        if not all(has_text(value) for value in element.values()):
            pending.append(name)
            continue
        if element["artifact"] not in inventory:
            raise ValueError(f"{name} must cite a registered artifact")
        cited[name] = element

    return {
        "action": action,
        "status": "PENDING EVIDENCE" if pending else "READY FOR EVIDENCE REVIEW",
        "missing_or_incomplete": pending,
        "artifacts": inventory,
        "cited_elements": cited,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    create = commands.add_parser("init", help="create the five private receipt folders")
    create.add_argument("intake", type=Path)
    check = commands.add_parser("check", help="fingerprint returned artifacts and inspect cited elements")
    check.add_argument("batch", type=Path)
    check.add_argument("action", choices=ACTIONS)
    args = parser.parse_args()

    try:
        if args.command == "init":
            print(create_receipts(private_directory(args.intake)))
            return 0
        report = inspect_receipt(private_directory(args.batch), args.action)
    except (OSError, RuntimeError, ValueError) as error:
        parser.exit(2, f"{error}\n")
    print(json.dumps(report, indent=2))
    return 1 if report["missing_or_incomplete"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
