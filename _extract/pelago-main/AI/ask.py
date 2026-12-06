"""Ask the trained landing model about one province and month.

    python -X utf8 AI/ask.py ชลบุรี 12

Prints JSON. Exit code 0: an answer. Exit code 2: invalid input. Exit code 1: there is no usable model file.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from landing.ask import ask, invalid  # noqa: E402
from landing.model import ModelError, load_model  # noqa: E402


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("words", nargs="*", help="province name, then month number 1-12")
    parser.add_argument("--model", type=Path, default=ROOT / "backend" / "landing" / "model.json")
    args, unknown = parser.parse_known_args(argv)
    try:
        model = load_model(args.model)
    except ModelError as exc:
        print(f"the model file cannot be used: {exc}", file=sys.stderr)
        return 1
    if model is None:
        print("the model is not trained yet: run AI/train.py first", file=sys.stderr)
        return 1
    if unknown or len(args.words) != 2:
        answer = invalid("expected_a_province_and_a_month")
    else:
        answer = ask(model, *args.words)
    print(json.dumps(answer, ensure_ascii=False, indent=2))
    return 0 if answer["ok"] else 2


if __name__ == "__main__":
    sys.exit(main())
