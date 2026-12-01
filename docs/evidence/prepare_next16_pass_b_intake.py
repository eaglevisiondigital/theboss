#!/usr/bin/env python3
"""Stage or check the five Pass B receipts in DT's private intake."""

import argparse
import json
import os
from pathlib import Path
import runpy
import tempfile


CHECKER = Path(__file__).resolve().with_name("verify_next15_pass_b_receipt.py")
CHECKOUT = CHECKER.parents[2]


def stage_receipt(receipt_path, receipt):
    temporary = tempfile.NamedTemporaryFile(
        mode="w", encoding="utf-8", dir=receipt_path.parent, delete=False
    )
    temporary_path = Path(temporary.name)
    try:
        with temporary:
            json.dump(receipt, temporary, indent=2)
            temporary.write("\n")
        os.link(temporary_path, receipt_path)
    except FileExistsError:
        return False
    finally:
        temporary_path.unlink()
    return True


def main():
    checker = runpy.run_path(str(CHECKER))
    actions = checker["ACTIONS"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("prepare", "check"))
    parser.add_argument("private_intake", type=Path)
    parser.add_argument("--action", choices=actions, help="process only this receipt")
    args = parser.parse_args()
    private_intake = args.private_intake.resolve()
    if private_intake == CHECKOUT or CHECKOUT in private_intake.parents:
        parser.error("Use a private intake outside the checkout.")

    result = 0
    for action in (args.action,) if args.action else actions:
        receipt = checker["template"](action)
        receipt_dir = private_intake / receipt["label"]
        receipt_path = receipt_dir / "receipt.json"
        try:
            if receipt_dir.is_symlink() or receipt_path.is_symlink():
                raise ValueError("receipt directory and file must not be symbolic links")
            if args.command == "prepare":
                receipt_dir.mkdir(mode=0o700, exist_ok=True)
                if stage_receipt(receipt_path, receipt):
                    print(f"{action}: created {receipt['label']}/receipt.json")
                elif receipt_path.is_file():
                    print(f"{action}: kept existing {receipt['label']}/receipt.json")
                else:
                    raise ValueError("existing receipt path is not a file")
            elif not receipt_path.exists():
                print(f"{action}: receipt has not been prepared")
                result = max(result, 1)
            elif receipt_path.is_file():
                with receipt_path.open(encoding="utf-8") as source:
                    result = max(result, checker["inspect"](json.load(source), action))
            else:
                raise ValueError("receipt path is not a file")
        except (OSError, UnicodeError, json.JSONDecodeError):
            print(f"{action}: private intake is unavailable or the receipt is unreadable")
            result = 2
        except ValueError as error:
            print(f"{action}: {error}")
            result = 2
    return result


if __name__ == "__main__":
    raise SystemExit(main())
