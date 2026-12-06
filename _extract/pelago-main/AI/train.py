"""Train the landing estimate model from local files and print how it compares with the baselines.

    python -X utf8 AI/train.py --data AI/Data --out backend/landing/model.json

The input files and the model stay on this machine: both are ignored by git until their licence is confirmed.
"""
from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from landing.data import DataError, read_dir  # noqa: E402
from landing.model import ModelError, save_model, train  # noqa: E402


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--data", type=Path, default=ROOT / "AI" / "Data", help="folder with landing_*.csv/.xlsx")
    parser.add_argument("--out", type=Path, default=ROOT / "backend" / "landing" / "model.json")
    parser.add_argument("--test-year", type=int, default=2023, help="CE year that is never used for fitting")
    args = parser.parse_args(argv)
    try:
        rows, hashes = read_dir(args.data)
        document = train(rows, args.test_year, hashes)
        save_model(document, args.out)
    except (DataError, ModelError, OSError) as exc:
        print(f"training failed: {exc}", file=sys.stderr)
        return 1
    keys = Counter((r.year, r.month, r.gear, r.province, r.species) for r in rows)
    print(json.dumps({
        "rows": len(rows),
        "rows_per_year": dict(sorted(Counter(r.year for r in rows).items())),
        "repeated_keys_after_aliases": sum(n - 1 for n in keys.values() if n > 1),
        "served_series": len(document["series"]),
        "served_method": document["chosen"],
        "test": document["test"],
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
