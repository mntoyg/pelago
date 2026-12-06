"""No-database tests for strict database-test gating."""

from __future__ import annotations

import ast
from pathlib import Path

import pytest

from tests.db_test_gate import should_skip_missing_db


@pytest.mark.parametrize(
    ("admin_url", "require_db", "expected_skip"),
    [
        (None, None, True),
        ("", "", True),
        (None, "1", False),
        ("", "1", False),
        ("test-dsn", None, False),
        ("test-dsn", "1", False),
    ],
)
def test_strict_database_mode_never_skips_for_missing_admin_url(
    admin_url: str | None,
    require_db: str | None,
    expected_skip: bool,
) -> None:
    assert should_skip_missing_db(admin_url, require_db) is expected_skip  # noqa: S101


def test_f42_lock_module_uses_the_tested_skip_gate() -> None:
    module_path = Path(__file__).with_name("test_jobs_lock_db.py")
    tree = ast.parse(module_path.read_text(encoding="utf-8"))
    pytestmark = next(
        node.value
        for node in tree.body
        if isinstance(node, ast.Assign)
        and any(
            isinstance(target, ast.Name) and target.id == "pytestmark"
            for target in node.targets
        )
    )
    skipif_target = (
        isinstance(pytestmark, ast.Call)
        and isinstance(pytestmark.func, ast.Attribute)
        and pytestmark.func.attr == "skipif"
        and isinstance(pytestmark.func.value, ast.Attribute)
        and pytestmark.func.value.attr == "mark"
        and isinstance(pytestmark.func.value.value, ast.Name)
        and pytestmark.func.value.value.id == "pytest"
    )
    condition = pytestmark.args[0] if skipif_target and pytestmark.args else None
    gate_is_condition = (
        isinstance(condition, ast.Call)
        and isinstance(condition.func, ast.Name)
        and condition.func.id == "should_skip_missing_db"
        and [ast.unparse(argument) for argument in condition.args]
        == ["ADMIN", "os.environ.get('PELAGO_REQUIRE_DB')"]
    )
    assert skipif_target and gate_is_condition, (
        "F-42 pytestmark must use pytest.mark.skipif with the tested strict DB gate"
    )  # noqa: S101
