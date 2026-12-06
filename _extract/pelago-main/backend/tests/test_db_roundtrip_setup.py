"""Unit tests for the disposable database fixture's server-wide role handling."""

import pytest

from tests import test_db_roundtrip


ROLE_DDL = "CREATE ROLE pelago_api LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;"
EXPECTED_FLAGS = (True, False, False, False, False, False, False, -1)


def test_fixture_skips_only_the_duplicate_role_ddl_when_role_exists():
    sql = f"CREATE SCHEMA sample;\n{ROLE_DDL}\nGRANT SELECT ON sample.table TO pelago_api;"

    result = test_db_roundtrip.prepare_schema_sql(sql, EXPECTED_FLAGS)

    assert result == "CREATE SCHEMA sample;\n\nGRANT SELECT ON sample.table TO pelago_api;"


def test_fixture_keeps_role_ddl_when_role_is_absent():
    sql = f"{ROLE_DDL}\nSELECT 1;"

    assert test_db_roundtrip.prepare_schema_sql(sql, None) == sql


def test_fixture_refuses_an_existing_role_with_unexpected_flags():
    sql = f"{ROLE_DDL}\nSELECT 1;"

    with pytest.raises(RuntimeError, match="pelago_api role has unexpected attributes"):
        test_db_roundtrip.prepare_schema_sql(sql, (True, True, False, False, False, False, False, -1))


@pytest.mark.parametrize("sql", ["SELECT 1;", f"{ROLE_DDL}\n{ROLE_DDL}"])
def test_fixture_requires_exactly_one_role_ddl(sql):
    with pytest.raises(RuntimeError, match="expected exactly one pelago_api role statement"):
        test_db_roundtrip.prepare_schema_sql(sql, EXPECTED_FLAGS)
