#!/usr/bin/env python3
"""Prepare and check a private N15 Pass B evidence receipt offline."""

import argparse
import json
from pathlib import Path


ACTIONS = {
    "AC2": ("AC2-round3-database-replay", (
        "original_round3_run", "assertion_selection", "runnable_invocation",
        "synthetic_fixture_provenance", "same_run_correlation",
    )),
    "AC3": ("AC3-round3-preview-guards", (
        "original_round3_suite", "runner_and_invocation", "preview_configuration",
        *(f"guard_case_{number}" for number in range(1, 5)),
    )),
    "AC4": ("AC4-historical-preview-routes", (
        "original_r8_3_request", "named_route_manifest", "expected_responses",
        "exact_invocation", "home_redirect_trace", "emitting_listener_and_configuration",
        "eligible_target_line",
    )),
    "AC5": ("AC5-round3-signed-hosted", (
        "original_round3_r3_2_run", "signed_runner_and_selection",
        *(f"signed_case_{number}" for number in range(1, 10)),
        "org_tenant_denial", "merchant_data_denial", "financial_separation",
        "reviewed_campaign_and_wallet_fixtures",
    )),
    "AC17": ("AC17-bossplus-notification-evidence", (
        "provider_notification_configuration", "existing_synthetic_capture",
        "matching_recipient_delivery", "capture_to_delivery_link",
    )),
}
RECEIPT_FIELDS = ("received_at", "source_locator", "artifact_inventory", "verifier")
EVIDENCE_FIELDS = {"status", "citation", "detail"}


def template(action):
    label, checks = ACTIONS[action]
    receipt = {"action": action, "label": label}
    receipt.update(dict.fromkeys(RECEIPT_FIELDS, ""))
    receipt["evidence"] = {
        check: {"status": "missing", "citation": "", "detail": ""}
        for check in checks
    }
    return receipt


def inspect(receipt, action):
    expected = template(action)
    if not isinstance(receipt, dict) or receipt.keys() != expected.keys():
        raise ValueError("receipt fields differ from the template")
    if receipt["action"] != action or receipt["label"] != expected["label"]:
        raise ValueError("action or delivery label differs from the template")

    for field in RECEIPT_FIELDS:
        if not isinstance(receipt[field], str):
            raise ValueError(f"{field} must be text")

    evidence = receipt["evidence"]
    if not isinstance(evidence, dict) or evidence.keys() != expected["evidence"].keys():
        raise ValueError("evidence elements differ from the template")

    outstanding = []
    for name in expected["evidence"]:
        item = evidence[name]
        if not isinstance(item, dict) or item.keys() != EVIDENCE_FIELDS:
            raise ValueError(f"{name} fields differ from the template")
        if not all(isinstance(value, str) for value in item.values()):
            raise ValueError(f"{name} fields must be text")
        status = item["status"]
        if status not in {"missing", "partial", "verified"}:
            raise ValueError(f"{name} has an invalid status")
        if status in {"partial", "verified"} and not (item["citation"].strip() and item["detail"].strip()):
            raise ValueError(f"{name} requires a citation and a verification detail")
        if status != "verified":
            outstanding.append(f"{name} ({status})")

    absent_metadata = [field for field in RECEIPT_FIELDS if not receipt[field].strip()]
    count = len(evidence)
    print(f"{action}: {count - len(outstanding)}/{count} evidence elements marked verified")
    if outstanding:
        print(f"Outstanding elements: {', '.join(outstanding)}")
    if absent_metadata:
        print(f"Pending receipt metadata: {', '.join(absent_metadata)}")
    if outstanding or absent_metadata:
        return 1
    print("Receipt fields complete. The cited originals and verifier's findings govern closure.")
    return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    create = commands.add_parser("template", help="print one blank receipt")
    create.add_argument("action", choices=ACTIONS)
    check = commands.add_parser("check", help="inspect the receipt fields and report pending elements")
    check.add_argument("action", choices=ACTIONS)
    check.add_argument("receipt", type=Path)
    args = parser.parse_args()

    if args.command == "template":
        print(json.dumps(template(args.action), indent=2))
        return 0

    try:
        with args.receipt.open(encoding="utf-8") as source:
            receipt = json.load(source)
        return inspect(receipt, args.action)
    except (OSError, UnicodeError, json.JSONDecodeError):
        parser.exit(2, f"{args.action}: private receipt is unreadable or invalid JSON\n")
    except ValueError as error:
        parser.exit(2, f"{args.action}: {error}\n")


if __name__ == "__main__":
    raise SystemExit(main())
