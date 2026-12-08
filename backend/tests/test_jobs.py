from datetime import date, datetime, timezone
import pytest
import sys
from types import ModuleType, SimpleNamespace

from ingest.config import load_area

from jobs.run_daily import run_daily


def result(status, error_code=None):
    return SimpleNamespace(status=status, error_code=error_code)


def test_daily_runner_stops_before_compute_after_ingest_failure(monkeypatch):
    import jobs.run_daily as runner

    monkeypatch.setattr(runner, "_already_completed", lambda *args, **kwargs: False)
    calls = []

    def ingest(area, run_date, conn):
        return [result("success"), result("failed", "timeout")]

    def compute(*args, **kwargs):
        calls.append("compute")
        raise AssertionError("compute must not run after an ingest failure")

    daily = run_daily(load_area("th-chonburi-coast"), date(2026, 11, 27), object(),
                      ingest_runner=ingest, compute_pipeline=compute)
    assert daily.status == "failed"
    assert daily.error_code == "timeout"
    assert calls == []


def _ingest_results(**statuses):
    """One result per ingest variable; a variable not named is a success."""
    out = []
    for variable in ("sst", "chl", "depth", "wave_wind"):
        status = statuses.get(variable, "success")
        out.append(SimpleNamespace(variable=variable, status=status, error_code="no_recent_data" if status == "failed" else None))
    return out


def _run_with_ingest(monkeypatch, ingest_results):
    import jobs.run_daily as runner

    monkeypatch.setattr(runner, "_already_completed", lambda *args, **kwargs: False)
    calls = []

    def compute(*args, **kwargs):
        calls.append("compute")
        return SimpleNamespace(status="success", mask=result("success"), fsi=result("success"), pick=result("success"))

    daily = run_daily(load_area("th-chonburi-coast"), date(2026, 11, 27), object(),
                      ingest_runner=lambda *args: ingest_results, compute_pipeline=compute)
    return daily, calls


@pytest.mark.parametrize("failed", [("chl",), ("depth",), ("chl", "depth")])
def test_failed_chlorophyll_or_depth_does_not_stop_the_day(monkeypatch, failed):
    """F-37 / owner decision 15 (b): FSI runs with those inputs empty and low confidence; the day is partial, not failed."""
    daily, calls = _run_with_ingest(monkeypatch, _ingest_results(**{name: "failed" for name in failed}))
    assert calls == ["compute"]
    assert daily.status == "partial"
    assert daily.error_code is None
    assert [item.status for item in daily.ingest if item.variable in failed] == ["failed"] * len(failed)


@pytest.mark.parametrize("variable", ["sst", "wave_wind"])
def test_failed_sst_or_wave_wind_still_stops_the_day(monkeypatch, variable):
    """No SST means no recommendation and no forecast means no recommendation, so these two still stop the day."""
    daily, calls = _run_with_ingest(monkeypatch, _ingest_results(**{variable: "failed"}))
    assert calls == []
    assert daily.status == "failed"
    assert daily.error_code == "no_recent_data"


def test_a_failed_optional_variable_does_not_hide_a_failed_required_one(monkeypatch):
    daily, calls = _run_with_ingest(monkeypatch, _ingest_results(chl="failed", sst="failed"))
    assert calls == []
    assert daily.status == "failed"
    assert daily.error_code == "no_recent_data"


def test_daily_runner_skips_all_steps_when_date_is_already_complete(monkeypatch):
    import jobs.run_daily as runner

    monkeypatch.setattr(runner, "_already_completed", lambda *args, **kwargs: "partial")
    calls = []

    def unexpected(*args, **kwargs):
        calls.append("called")
        raise AssertionError("a completed date must be read-only on rerun")

    daily = run_daily(load_area("th-chonburi-coast"), date(2026, 11, 27), object(),
                      ingest_runner=unexpected, compute_pipeline=unexpected)
    assert daily.status == "partial"
    assert daily.already_complete is True
    assert calls == []


def test_daily_runner_reports_failed_compute_and_keeps_its_error_code(monkeypatch):
    import jobs.run_daily as runner

    monkeypatch.setattr(runner, "_already_completed", lambda *args, **kwargs: False)

    def ingest(area, run_date, conn):
        return [result("success")]

    compute_result = SimpleNamespace(status="failed", mask=result("failed", "mask_failed"), fsi=None, pick=None)
    daily = run_daily(load_area("th-chonburi-coast"), date(2026, 11, 27), object(),
                      ingest_runner=ingest, compute_pipeline=lambda *args, **kwargs: compute_result)
    assert daily.status == "failed"
    assert daily.error_code == "mask_failed"


def test_default_runner_resolves_and_calls_the_merged_compute_pipeline(monkeypatch):
    import jobs.run_daily as runner

    monkeypatch.setattr(runner, "_already_completed", lambda *args, **kwargs: None)
    calls = []

    def ingest(area, run_date, conn):
        return [result("success")]

    def merged_pipeline(area, run_date, conn, boat_classes):
        calls.append((area.area_id, run_date, boat_classes))
        return SimpleNamespace(status="success", mask=result("success"), fsi=result("success"), pick=result("success"))

    monkeypatch.setattr(runner, "_load_compute_pipeline", lambda: merged_pipeline)
    daily = run_daily(load_area("th-chonburi-coast"), date(2026, 11, 27), object(), ingest_runner=ingest)
    assert daily.status == "success"
    assert daily.hook_status == "ran"
    assert calls == [("th-chonburi-coast", date(2026, 11, 27), ("small",))]


def test_compute_resolver_points_to_the_pipeline_merged_on_main():
    from compute.pipeline import run_compute
    from jobs.run_daily import _load_compute_pipeline

    assert _load_compute_pipeline() is run_compute


def test_cli_module_is_importable_from_repository_root():
    import os
    import subprocess
    import sys
    from pathlib import Path

    project_root = Path(__file__).resolve().parents[2]
    env = os.environ.copy()
    env.pop("DATABASE_URL_INGEST", None)
    process = subprocess.run(
        [sys.executable, "-m", "backend.jobs.run_daily", "--area", "th-chonburi-coast", "--date", "2026-11-27"],
        cwd=project_root, env=env, capture_output=True, text=True, timeout=15,
    )
    assert process.returncode == 2
    assert "DATABASE_URL_INGEST is not set" in process.stderr
    assert "Traceback" not in process.stderr


def test_daily_cli_rejects_bad_area_and_date_without_database_access(monkeypatch, capsys):
    import jobs.run_daily as runner

    monkeypatch.setenv("DATABASE_URL_INGEST", "unused")
    assert runner.main(["--area", "not-an-area", "--date", "2026-11-27"]) == 2
    assert "invalid area or date" in capsys.readouterr().err
    assert runner.main(["--area", "th-chonburi-coast", "--date", "not-a-date"]) == 2
    assert "invalid area or date" in capsys.readouterr().err


def test_daily_cli_missing_database_url_returns_two(monkeypatch, capsys):
    import jobs.run_daily as runner

    monkeypatch.delenv("DATABASE_URL_INGEST", raising=False)
    assert runner.main(["--area", "th-chonburi-coast", "--date", "2026-11-27"]) == 2
    assert "DATABASE_URL_INGEST is not set" in capsys.readouterr().err


def test_daily_cli_returns_nonzero_for_failed_result_and_never_prints_dsn(monkeypatch, capsys):
    import jobs.run_daily as runner

    dsn = "postgresql://demo:never-print@localhost/pelago"

    class Connection:
        def __enter__(self): return self
        def __exit__(self, *args): return False

    psycopg = ModuleType("psycopg")
    psycopg.connect = lambda *args, **kwargs: Connection()
    monkeypatch.setitem(sys.modules, "psycopg", psycopg)
    monkeypatch.setenv("DATABASE_URL_INGEST", dsn)
    monkeypatch.setattr(runner, "run_daily", lambda *args: SimpleNamespace(
        status="failed", ingest=(), fsi=None, compute=None, already_complete=False, error_code="job_failed"))

    assert runner.main(["--area", "th-chonburi-coast", "--date", "2026-11-27"]) == 1
    captured = capsys.readouterr()
    output = captured.out + captured.err
    assert dsn not in output


def test_daily_cli_hides_dsn_when_database_connection_fails(monkeypatch, capsys):
    import jobs.run_daily as runner

    dsn = "postgresql://demo:never-print@localhost/pelago"
    psycopg = ModuleType("psycopg")
    psycopg.connect = lambda *args, **kwargs: (_ for _ in ()).throw(RuntimeError(dsn))
    monkeypatch.setitem(sys.modules, "psycopg", psycopg)
    monkeypatch.setenv("DATABASE_URL_INGEST", dsn)

    assert runner.main(["--area", "th-chonburi-coast", "--date", "2026-11-27"]) == 1
    captured = capsys.readouterr()
    output = captured.out + captured.err
    assert "daily job failed (RuntimeError)" in output
    assert dsn not in output


def test_already_completed_requires_matching_area_config_hash():
    area = load_area("th-chonburi-coast")
    conn = _completion_connection(area.sha256 + "x", _complete_ingest_rows(), _complete_compute_rows())
    _assert_daily_retries(area, conn)


def test_already_completed_requires_compute_newer_than_latest_ingest():
    area = load_area("th-chonburi-coast")
    ingested = datetime(2026, 11, 27, 12, tzinfo=timezone.utc)
    computed = datetime(2026, 11, 27, 11, tzinfo=timezone.utc)
    conn = _completion_connection(area.sha256, _complete_ingest_rows(ingested), _complete_compute_rows(computed))
    _assert_daily_retries(area, conn)


def test_already_completed_refuses_a_failed_ingest_row():
    area = load_area("th-chonburi-coast")
    ingest_rows = list(_complete_ingest_rows())
    ingest_rows[0] = (ingest_rows[0][0], "failed", ingest_rows[0][2])
    conn = _completion_connection(area.sha256, ingest_rows, _complete_compute_rows())
    _assert_daily_retries(area, conn)


def test_fsi_failure_marks_mask_and_pick_skipped(monkeypatch):
    import jobs.run_daily as runner

    monkeypatch.setattr(runner, "_already_completed", lambda *args, **kwargs: None)
    skipped = []
    monkeypatch.setattr(runner, "_record_skipped", lambda conn, kind, area_id, run_date, reason:
                        skipped.append((kind, reason)))
    daily = run_daily(
        load_area("th-chonburi-coast"), date(2026, 11, 27), object(),
        ingest_runner=lambda *args: [result("success")], compute_pipeline=None,
        fsi_runner=lambda *args: result("failed", "model_failed"),
    )
    assert daily.status == "failed"
    assert daily.error_code == "model_failed"
    assert skipped == [("mask", "fsi_failed"), ("pick", "fsi_failed")]


def test_fsi_only_fallback_is_available_when_compute_is_absent(monkeypatch):
    import jobs.run_daily as runner

    monkeypatch.setattr(runner, "_already_completed", lambda *args, **kwargs: None)
    skipped = []
    monkeypatch.setattr(runner, "_record_skipped", lambda conn, kind, area_id, run_date, reason:
                        skipped.append((kind, reason)))
    daily = run_daily(
        load_area("th-chonburi-coast"), date(2026, 11, 27), object(),
        ingest_runner=lambda *args: [result("success")], compute_pipeline=None,
        fsi_runner=lambda *args: result("success"),
    )
    assert daily.status == "success"
    assert daily.hook_status == "skipped_not_built"
    assert skipped == [("mask", "not_built"), ("pick", "not_built")]


def _complete_ingest_rows(finished_at=None):
    finished_at = finished_at or datetime(2026, 11, 27, 10, tzinfo=timezone.utc)
    return [(variable, "success", finished_at) for variable in ("sst", "chl", "depth", "wave_wind")]


def _complete_compute_rows(finished_at=None):
    finished_at = finished_at or datetime(2026, 11, 27, 11, tzinfo=timezone.utc)
    return [(kind, "success", finished_at, {}) for kind in ("mask", "fsi", "pick")]


def _assert_daily_retries(area, conn):
    calls = []

    def ingest(*args):
        calls.append("ingest")
        return [result("success") for _ in ("sst", "chl", "depth", "wave_wind")]

    def compute(*args):
        calls.append("compute")
        return SimpleNamespace(status="success", mask=result("success"), fsi=result("success"),
                               pick=result("success"))

    daily = run_daily(area, date(2026, 11, 27), conn, ingest_runner=ingest, compute_pipeline=compute)
    assert daily.status == "success"
    assert daily.already_complete is False
    assert calls == ["ingest", "compute"]


def _completion_connection(config_sha256, ingest_rows, compute_rows):
    class QueryResult:
        def __init__(self, one=None, many=()):
            self.one, self.many = one, many

        def fetchone(self): return self.one
        def fetchall(self): return list(self.many)

    class Connection:
        def execute(self, query, params):
            if "FROM pelago.regions" in query:
                return QueryResult((config_sha256,))
            if "job_kind = 'ingest'" in query:
                return QueryResult(many=ingest_rows)
            return QueryResult(many=compute_rows)

    return Connection()


@pytest.mark.parametrize("hangs,exits", [(True, [1]), (False, [])])
def test_daily_cli_aborts_a_run_that_outlives_its_deadline(monkeypatch, capsys, hangs, exits):
    """The HTTP timeout is per socket read, so a trickling source could hold a run open for ever with no failed state."""
    import threading
    import time

    import jobs.run_daily as runner

    dsn = "postgresql://demo:never-print@localhost/pelago"
    aborted, codes = threading.Event(), []

    class Connection:
        def __enter__(self): return self
        def __exit__(self, *args): return False

    def slow_or_quick(*args):
        if hangs:
            aborted.wait(3)
        return SimpleNamespace(status="success", ingest=(), fsi=None, compute=None, already_complete=False,
                               error_code=None)

    psycopg = ModuleType("psycopg")
    psycopg.connect = lambda *args, **kwargs: Connection()
    monkeypatch.setitem(sys.modules, "psycopg", psycopg)
    monkeypatch.setenv("DATABASE_URL_INGEST", dsn)
    monkeypatch.setattr(runner, "run_daily", slow_or_quick)
    monkeypatch.setattr(runner, "RUN_DEADLINE_S", 0.2, raising=False)
    monkeypatch.setattr(runner.os, "_exit", lambda code: (codes.append(code), aborted.set()))

    runner.main(["--area", "th-chonburi-coast", "--date", "2026-11-27"])
    time.sleep(0.4)                                    # a watchdog left running after a finished run would fire here

    captured = capsys.readouterr()
    assert codes == exits
    assert ("error=run_deadline_exceeded" in captured.err) is hangs
    assert dsn not in captured.out + captured.err
