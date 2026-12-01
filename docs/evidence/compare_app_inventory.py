#!/usr/bin/env python3
"""Compare two ordered, named application test inventories as data."""

import argparse
import json
from collections import Counter
from pathlib import Path


def load_inventory(path):
    rows = []
    with path.open(encoding="utf-8") as inventory:
        for number, line in enumerate(inventory, start=1):
            try:
                row = json.loads(line)
            except ValueError as error:
                raise ValueError(f"{path}:{number}: invalid JSON") from error
            if isinstance(row, dict) and "summary" in row:
                continue
            if not (
                isinstance(row, list)
                and len(row) == 3
                and all(isinstance(value, str) and value for value in row[:2])
                and (row[2] is None or isinstance(row[2], str))
            ):
                raise ValueError(f"{path}:{number}: expected [file, exact test name, outcome or null]")
            file, name, outcome = row
            rows.append((file, name, outcome))
    if not rows:
        raise ValueError(f"{path}: no named tests")
    return rows


def unmatched(rows, other_counts):
    remaining = other_counts.copy()
    difference = []
    for ordinal, (file, name, outcome) in enumerate(rows, start=1):
        identity = (file, name)
        if remaining[identity]:
            remaining[identity] -= 1
        else:
            difference.append({"ordinal": ordinal, "file": file, "name": name, "outcome": outcome})
    return difference


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("historical", type=Path)
    parser.add_argument("comparison", type=Path)
    args = parser.parse_args()
    try:
        historical = load_inventory(args.historical)
        comparison = load_inventory(args.comparison)
    except (OSError, ValueError) as error:
        parser.exit(2, f"{error}\n")

    historical_counts = Counter(row[:2] for row in historical)
    comparison_counts = Counter(row[:2] for row in comparison)
    historical_only = unmatched(historical, comparison_counts)
    print(json.dumps({
        "historical_rows": len(historical),
        "comparison_rows": len(comparison),
        "matched_occurrences": len(historical) - len(historical_only),
        "historical_only": historical_only,
        "comparison_only": unmatched(comparison, historical_counts),
        "ambiguous_historical_occurrences": [
            {"file": file, "name": name}
            for (file, name), count in historical_counts.items()
            if 0 < comparison_counts[file, name] < count
        ],
    }, indent=2))


if __name__ == "__main__":
    main()
