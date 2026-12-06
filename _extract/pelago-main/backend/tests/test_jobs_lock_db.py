"""F-42: two daily runs for one area and date must not overlap (REVIEW-019, written by the PM, not an independent review).

Needs PELAGO_TEST_ADMIN_URL of a THROWAWAY PostGIS (same rules as test_db_roundtrip.py). No network: the ingest sources are
replaced by a factory that fails the test if it is ever called, so removing the lock cannot reach a real source.
"""
import os
from datetime import date

import psycopg
import pytest

from ingest.db import Writer
from ingest.pipeline import run_ingest
from jobs.run_daily import run_daily
from tests.db_test_gate import should_skip_missing_db
from tests.test_db_roundtrip import ADMIN, db  # noqa: F401 - pytest fixture

pytestmark = pytest.mark.skipif(
    should_skip_missing_db(ADMIN, os.environ.get("PELAGO_REQUIRE_DB")),
    reason="PELAGO_TEST_ADMIN_URL not set",
)
RUN = date(2026, 11, 28)


def _second_connection(first):
    info = psycopg.conninfo.conninfo_to_dict(ADMIN)
    info["dbname"] = first.info.dbname
    return psycopg.connect(**info, autocommit=True)


def test_second_runner_is_refused_while_the_first_holds_the_ingest_lock(db, make_area):
    area = make_area()
    Writer(db).ensure_region(area)
    first = _second_connection(db)          # runner 1's session: holds the lock like the daily CLI does for the whole run
    try:
        assert Writer(first).try_lock(area.area_id, RUN) is True
        called = []

        def no_fetchers(*args, **kwargs):
            called.append("fetchers")
            raise AssertionError("fetchers must not be built while another ingest holds the lock")

        result = run_daily(area, RUN, db, ingest_runner=lambda a, d, c: run_ingest(a, d, Writer(c), factory=no_fetchers),
                           compute_pipeline=lambda *a: called.append("compute"), fsi_runner=lambda *a: called.append("fsi"))
        assert result.status == "failed"
        assert result.error_code == "ingest_failed"       # RuntimeError("another ingest ... is running"), caught by run_daily
        assert called == []                               # no fetcher, no FSI, no compute
        n_jobs = db.execute("SELECT count(*) FROM pelago.job_runs WHERE region_id = %s AND run_date = %s",
                            (area.area_id, RUN)).fetchone()[0]
        assert n_jobs == 0                                # the refused runner wrote no job rows
    finally:
        first.close()


def test_lock_is_released_when_the_first_session_closes(db, make_area):
    area = make_area()
    Writer(db).ensure_region(area)
    first = _second_connection(db)
    assert Writer(first).try_lock(area.area_id, RUN) is True
    assert Writer(db).try_lock(area.area_id, RUN) is False   # held while the first session lives, across statements
    first.close()
    assert Writer(db).try_lock(area.area_id, RUN) is True    # free after close: a crashed runner does not block forever


def test_session_lock_survives_other_stage_locks_on_the_same_connection(db, make_area):
    """One connection runs ingest, fsi, mask and pick in turn (the daily CLI). The ingest lock must still be held at the end."""
    area = make_area()
    Writer(db).ensure_region(area)
    assert Writer(db).try_lock(area.area_id, RUN) is True
    for stage in ("fsi", "mask", "pick"):
        db.execute("SELECT pg_try_advisory_lock(hashtextextended(%s, 0))", (f"{stage}:{area.area_id}:{RUN}",))
    other = _second_connection(db)
    try:
        assert Writer(other).try_lock(area.area_id, RUN) is False
    finally:
        other.close()
