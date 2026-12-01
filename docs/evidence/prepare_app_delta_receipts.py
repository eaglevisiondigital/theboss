#!/usr/bin/env python3
"""Prepare private AC13–AC15 comparison evidence from a normalized original."""

import argparse
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path


COMPARISON_REF = "7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2:docs/ROUND_11_APP_TEST_INVENTORY.jsonl"
COMPARISON_SHA256 = "468f528d38c7e94d1ec47d6e1401498e0f7cf960bc2afa77ab6d71ae987bc5df"
CHECKOUT = Path(__file__).resolve().parents[2]


def prepare(historical, intake):
    if intake.is_relative_to(CHECKOUT):
        raise ValueError("choose an existing private intake directory outside the checkout")
    comparison = subprocess.check_output(["git", "show", COMPARISON_REF], cwd=CHECKOUT)
    if hashlib.sha256(comparison).hexdigest() != COMPARISON_SHA256:
        raise ValueError("pinned comparison inventory digest mismatch")

    report_directory = Path(tempfile.mkdtemp(prefix="n15-application-delta-", dir=intake))
    try:
        historical_copy = report_directory / "round3-normalized.jsonl"
        comparison_copy = report_directory / "round11-comparison.jsonl"
        shutil.copyfile(historical, historical_copy)
        comparison_copy.write_bytes(comparison)
        output = subprocess.check_output([
            sys.executable,
            str(Path(__file__).with_name("compare_app_inventory.py")),
            str(historical_copy),
            str(comparison_copy),
        ])

        report = json.loads(output)
        (report_directory / "ordered-delta.json").write_bytes(output)
        candidates = report["historical_only"]
        receipts = {
            "historical_normalized_sha256": hashlib.sha256(historical_copy.read_bytes()).hexdigest(),
            "comparison_git_object": COMPARISON_REF,
            "comparison_sha256": COMPARISON_SHA256,
            "status": "PROVISIONAL CANDIDATES: confirm each against the original",
            "ambiguous_historical_occurrences": report["ambiguous_historical_occurrences"],
            "action_candidates": {
                action: candidates[index] if index < len(candidates) else None
                for index, action in enumerate(("AC13", "AC14", "AC15"))
            },
        }
        (report_directory / "receipt-candidates.json").write_text(
            json.dumps(receipts, indent=2) + "\n", encoding="utf-8"
        )
    except (OSError, ValueError, subprocess.CalledProcessError):
        shutil.rmtree(report_directory)
        raise
    return report_directory


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("historical", type=Path, help="ordered normalized Round 3 JSONL")
    parser.add_argument("intake", type=Path, help="existing private intake directory")
    args = parser.parse_args()
    try:
        report_directory = prepare(args.historical, args.intake.resolve())
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        parser.exit(2, f"{error}\n")
    print(f"Provisional evidence prepared in {report_directory}")


if __name__ == "__main__":
    main()
