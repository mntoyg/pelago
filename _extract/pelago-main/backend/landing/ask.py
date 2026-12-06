"""Check raw user input, then answer from the model or say plainly that the input is invalid.

The model knows only commercial landings by province and month, so anything else is refused, never guessed.
The user's text is never echoed back.
"""
from __future__ import annotations

from .model import LandingModel

INVALID = "invalid input"
HELP = "This model only answers about commercial fish landings. Give a Thai province name and a month number from 1 to 12."


def invalid(reason: str) -> dict:
    return {"ok": False, "error": INVALID, "reason": reason, "help": HELP}


def _month(value: object) -> int | None:
    if type(value) is str:
        text = value.strip()
        if not (len(text) <= 2 and text.isascii() and text.isdigit()):
            return None
        value = int(text)
    return value if type(value) is int and 1 <= value <= 12 else None


def ask(model: LandingModel, province: object, month: object) -> dict:
    """`{"ok": True, ...estimate}` for a known province and a month 1..12, otherwise `{"ok": False, ...}`."""
    name = " ".join(province.split()) if isinstance(province, str) else ""
    if not name:
        return invalid("province_missing")
    if name not in model.provinces():
        return invalid("unknown_province")
    number = _month(month)
    if number is None:
        return invalid("month_not_1_to_12")
    return {"ok": True, **model.estimate(name, number)}
