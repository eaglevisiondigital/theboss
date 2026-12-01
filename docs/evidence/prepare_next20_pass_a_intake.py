#!/usr/bin/env python3
"""Prepare the five Pass A receipt slots in an existing private batch."""

import argparse
from pathlib import Path
import runpy
import stat


TOOLS = Path(__file__).resolve().parent


def prepare(batch_path):
    checker = runpy.run_path(str(TOOLS / "verify_next16_pass_a_receipt.py"))
    stage_receipt = runpy.run_path(str(TOOLS / "prepare_next16_pass_b_intake.py"))["stage_receipt"]
    batch = checker["private_directory"](batch_path)

    for action, (label, _) in checker["ACTIONS"].items():
        folder = batch / label
        receipt_path = folder / "receipt.json"
        if folder.is_symlink() or receipt_path.is_symlink():
            raise ValueError(f"{action} requires a regular receipt inside the private batch")
        folder.mkdir(mode=0o700, exist_ok=True)
        if stat.S_IMODE(folder.stat().st_mode) & 0o077:
            raise ValueError(f"{action} receipt directory must deny group and other access")
        created = stage_receipt(receipt_path, checker["receipt_template"](action))
        if not receipt_path.is_file() or stat.S_IMODE(receipt_path.stat().st_mode) & 0o077:
            raise ValueError(f"{action} receipt must be a private regular file")
        status = "created" if created else "kept existing"
        print(f"{action}: {status} {label}/receipt.json")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("batch", type=Path, help="existing private intake directory outside the checkout")
    args = parser.parse_args()
    try:
        prepare(args.batch)
    except (OSError, RuntimeError, ValueError) as error:
        parser.exit(2, f"{error}\n")


if __name__ == "__main__":
    main()
