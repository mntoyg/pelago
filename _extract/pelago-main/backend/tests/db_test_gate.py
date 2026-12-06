"""Shared skip decision for tests that require a disposable database."""

from __future__ import annotations


def should_skip_missing_db(admin_url: str | None, require_db: str | None) -> bool:
    return not admin_url and not require_db
