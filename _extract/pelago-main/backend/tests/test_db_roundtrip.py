"""Round trip into a THROWAWAY PostgreSQL/PostGIS (never a shared or real database).

Set PELAGO_TEST_ADMIN_URL to a superuser URL of a disposable server (for example a postgis/postgis:16-3.7 container bound to
127.0.0.1). Each test run creates its own database TEMPLATE template0, applies backend/db/schema.sql, and drops it again.
Without the variable these tests are skipped; set PELAGO_REQUIRE_DB=1 to make a missing variable a failure instead.
The URL is never printed. `pelago_api` is server-wide, so the fixture reuses only a role with expected flags and never drops roles.
"""
import os
import secrets
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import psycopg
import pytest
from psycopg import sql

from ingest import pipeline
from ingest.db import Writer
from ingest.fetchers.base import FetchError, Row
from ingest.grid import cell_id
from tests.helpers import ok_rows
from tests.test_pipeline import FakeSource, factory_for

SCHEMA = Path(__file__).resolve().parent.parent / "db" / "schema.sql"
ADMIN = os.environ.get("PELAGO_TEST_ADMIN_URL")
UTC = timezone.utc
RUN = date(2026, 11, 26)
API_ROLE_STATEMENT = "CREATE ROLE pelago_api LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;"
API_ROLE_FLAGS = (True, False, False, False, False, False, False, -1)

pytestmark = pytest.mark.skipif(not ADMIN and not os.environ.get("PELAGO_REQUIRE_DB"), reason="PELAGO_TEST_ADMIN_URL not set")


def prepare_schema_sql(schema_sql: str, api_role_flags: tuple[bool, bool, bool, bool, bool, bool, bool, int] | None) -> str:
    """Avoid recreating the server-wide API role, while refusing a pre-existing role with weaker flags."""
    if schema_sql.count(API_ROLE_STATEMENT) != 1:
        raise RuntimeError("expected exactly one pelago_api role statement")
    if api_role_flags is None:
        return schema_sql
    if api_role_flags != API_ROLE_FLAGS:
        raise RuntimeError("pelago_api role has unexpected attributes")
    return schema_sql.replace(API_ROLE_STATEMENT, "", 1)


@pytest.fixture
def db():
    assert ADMIN, "PELAGO_REQUIRE_DB is set but PELAGO_TEST_ADMIN_URL is not"
    name = "pelago_ingest_t_" + secrets.token_hex(4)
    with psycopg.connect(ADMIN, autocommit=True) as admin:
        api_role_flags = admin.execute("""SELECT rolcanlogin, rolsuper, rolcreatedb, rolcreaterole, rolinherit, rolbypassrls,
                                                  rolreplication, rolconnlimit
                                          FROM pg_catalog.pg_roles WHERE rolname = 'pelago_api'""").fetchone()
        schema_sql = prepare_schema_sql(SCHEMA.read_text(encoding="utf-8"), api_role_flags)
        admin.execute(sql.SQL("CREATE DATABASE {} TEMPLATE template0").format(sql.Identifier(name)))
    try:
        info = psycopg.conninfo.conninfo_to_dict(ADMIN)
        info["dbname"] = name
        conn = psycopg.connect(**info, autocommit=True)
        conn.execute(schema_sql)
        yield conn
        conn.close()
    finally:
        with psycopg.connect(ADMIN, autocommit=True) as admin:
            admin.execute(sql.SQL("DROP DATABASE IF EXISTS {} WITH (FORCE)").format(sql.Identifier(name)))


def one(conn, q, *a):
    return conn.execute(q, a).fetchone()[0]


def full_sources(area, **override):
    t = datetime(2026, 11, 24, 9, 0, tzinfo=UTC)
    cells = area.cell_ids()
    sst = [Row(c, 29.5 + i * 0.01, t, "erddap_mur_sst", None, {"grad_c_per_km": 0.02}) for i, c in enumerate(cells)]
    sst[0] = Row(cells[0], None, None, "erddap_mur_sst", None, {"grad_c_per_km": None})          # a cell with no SST
    chl = [Row(c, 0.6, t, "erddap_viirs_chl", "daily") for c in cells]
    chl[1] = Row(cells[1], None, None, "erddap_viirs_chl")
    depth = [Row(c, 12.5, None, "erddap_etopo_depth") for c in cells]
    depth[2] = Row(cells[2], None, None, "erddap_etopo_depth")                                  # land: no depth, NOT 0
    ww = [Row(c, 0.4, datetime(2026, 11, 26, 7, 0, tzinfo=UTC), "open_meteo_marine", None, {"wind_kmh": 18.0}) for c in cells]
    ww[3] = Row(cells[3], 0.4, ww[3].observed_at, "open_meteo_marine", None, {"wind_kmh": None})  # wind missing, wave present
    srcs = {"erddap_mur_sst": FakeSource("erddap_mur_sst", [sst]), "erddap_viirs_chl": FakeSource("erddap_viirs_chl", [chl]),
            "erddap_etopo_depth": FakeSource("erddap_etopo_depth", [depth]), "open_meteo_marine": FakeSource("open_meteo_marine", [ww])}
    srcs.update(override)
    return srcs


def test_round_trip_writes_the_grid_with_nulls_not_zeros(db, make_area):
    area = make_area([100.7, 12.2, 100.8, 12.3])
    c = area.cell_ids()
    out = pipeline.run_ingest(area, RUN, Writer(db), factory_for(full_sources(area)), sleep=lambda s: None)
    assert [r.status for r in out] == ["success"] * 4
    assert one(db, "SELECT count(*) FROM pelago.grid_daily") == 4
    assert one(db, "SELECT sst_c IS NULL AND sst_observed_at IS NULL AND sst_source IS NULL FROM pelago.grid_daily WHERE cell_id=%s", c[0])
    assert one(db, "SELECT count(*) FROM pelago.grid_daily WHERE sst_c = 0 OR chl_mg_m3 = 0 OR depth_m = 0 OR wave_window_max_m = 0") == 0
    assert one(db, "SELECT depth_m IS NULL FROM pelago.grid_daily WHERE cell_id=%s", c[2])
    assert one(db, "SELECT wind_window_max_kmh IS NULL AND wave_window_max_m IS NOT NULL FROM pelago.grid_daily WHERE cell_id=%s", c[3])
    assert one(db, "SELECT sst_observed_at FROM pelago.grid_daily WHERE cell_id=%s", c[1]) == datetime(2026, 11, 24, 9, 0, tzinfo=UTC)
    assert one(db, "SELECT chl_product FROM pelago.grid_daily WHERE cell_id=%s", c[0]) == "daily"
    assert one(db, "SELECT config_sha256 FROM pelago.regions") == area.sha256 and one(db, "SELECT run_date FROM pelago.grid_daily LIMIT 1") == RUN


def test_python_cell_ids_equal_the_sql_function(db, make_area):
    area = make_area()                                              # all 200 Chonburi cells
    pipeline.run_ingest(area, RUN, Writer(db), factory_for({
        "erddap_mur_sst": FakeSource("a", [ok_rows(area, "sst", 29.0, source="erddap_mur_sst", extra={"grad_c_per_km": 0.1})]),
        "erddap_viirs_chl": FakeSource("b", [ok_rows(area, "chl", 0.5, source="erddap_viirs_chl")]),
        "erddap_etopo_depth": FakeSource("c", [ok_rows(area, "depth", 9.0, t=None, source="erddap_etopo_depth")]),
        "open_meteo_marine": FakeSource("d", [ok_rows(area, "wave_wind", 0.3, source="open_meteo_marine", extra={"wind_kmh": 9.0})])}),
        sleep=lambda s: None)
    assert one(db, "SELECT count(*) FROM pelago.grid_daily") == 200
    # grid_daily.lat/lon are GENERATED from the cell id by SQL; feeding them back through pelago.cell_id() must return the id
    assert one(db, "SELECT count(*) FROM pelago.grid_daily WHERE pelago.cell_id(lat, lon) <> cell_id") == 0
    for lat, lon in [(12.306, 100.924), (12.3, 100.7), (12.2999, 100.7), (0, 0), (-0.0001, -0.0001), (-90, -180), (89.9999, 179.9999)]:
        assert one(db, "SELECT pelago.cell_id(%s::numeric, %s::numeric)", lat, lon) == cell_id(lat, lon)


def test_job_runs_hold_only_codes_and_counts_and_reruns_get_a_new_attempt(db, make_area):
    area = make_area([100.7, 12.2, 100.8, 12.3])
    leak = RuntimeError("https://u:pw@host.example/?token=SECRETTOKEN")
    srcs = full_sources(area, erddap_mur_sst=FakeSource("a", [leak]))
    out = pipeline.run_ingest(area, RUN, Writer(db), factory_for(srcs), sleep=lambda s: None)
    assert out[0].status == "failed"
    dump = str(db.execute("SELECT to_jsonb(j) FROM pelago.job_runs j").fetchall())
    for needle in ("SECRETTOKEN", "pw@", "://", "host.example"):
        assert needle not in dump
    assert one(db, "SELECT error_code FROM pelago.job_runs WHERE variable='sst'") == "internal_error"
    pipeline.run_ingest(area, RUN, Writer(db), factory_for(full_sources(area)), sleep=lambda s: None)    # same date again
    assert one(db, "SELECT max(attempt) FROM pelago.job_runs WHERE variable='sst'") == 2
    assert one(db, "SELECT count(*) FROM pelago.grid_daily") == 4                                          # upsert, no duplicates
    assert one(db, "SELECT count(*) FROM pelago.job_runs WHERE status = 'running'") == 0


def test_carry_forward_reads_yesterday_from_the_database(db, make_area):
    area = make_area([100.7, 12.2, 100.8, 12.3])
    w = Writer(db)
    pipeline.run_ingest(area, date(2026, 11, 25), w, factory_for(full_sources(area)), sleep=lambda s: None)
    down = {"erddap_mur_sst": FakeSource("a", [FetchError("timeout")]), "erddap_viirs_chl": FakeSource("b", [FetchError("timeout")]),
            "erddap_viirs_n20_chl": FakeSource("b2", [FetchError("timeout")]), "erddap_etopo_depth": FakeSource("c", [FetchError("timeout")]),
            "open_meteo_marine": FakeSource("d", [FetchError("timeout")])}
    out = pipeline.run_ingest(area, RUN, w, factory_for(down), sleep=lambda s: None)
    assert [r.status for r in out] == ["partial", "partial", "partial", "failed"]
    # carried SST keeps its ORIGINAL observation time (24 Nov), so its age shows as 2 days at the new run date
    assert one(db, "SELECT sst_observed_at FROM pelago.grid_daily WHERE run_date=%s AND sst_c IS NOT NULL LIMIT 1", RUN) \
        == datetime(2026, 11, 24, 9, 0, tzinfo=UTC)
    assert one(db, "SELECT count(*) FROM pelago.grid_daily WHERE run_date=%s AND wave_window_max_m IS NOT NULL", RUN) == 0
    assert one(db, "SELECT count(*) FROM pelago.job_runs WHERE run_date=%s AND status='partial' AND error_code='timeout'", RUN) == 3
    assert w.latest_before(area.area_id, RUN, "wave_wind") == []            # the writer refuses to hand out a wave/wind history


def test_the_database_itself_rejects_what_the_ingest_must_never_send(db, make_area):
    area = make_area([100.7, 12.2, 100.8, 12.3])
    w = Writer(db)
    w.ensure_region(area)
    run_id, _ = w.start_run(area.area_id, RUN, "sst", "erddap_mur_sst", "primary")
    t = datetime(2026, 11, 24, 9, 0, tzinfo=UTC)
    for bad in (float("nan"), float("inf"), 99.0):
        with pytest.raises(psycopg.errors.CheckViolation):
            w.write_rows(area.area_id, RUN, "sst", [Row(area.cell_ids()[0], bad, t, "erddap_mur_sst")], run_id)
    with pytest.raises(psycopg.errors.CheckViolation):          # a value without its observation time
        db.execute("INSERT INTO pelago.grid_daily (region_id, run_date, cell_id, sst_c) VALUES (%s,%s,%s,29)",
                   (area.area_id, RUN, area.cell_ids()[0]))
    w.finish_run(run_id, "failed", 0, None, "http://x?token=abc", {})      # the writer replaces a non-code by 'error'
    assert one(db, "SELECT error_code FROM pelago.job_runs WHERE run_id=%s", run_id) == "error"
    with pytest.raises(psycopg.errors.CheckViolation):          # and the database refuses a URL as an error_code anyway
        db.execute("UPDATE pelago.job_runs SET error_code = 'http://x'")


def test_api_reads_real_postgis_without_write_privileges(db, make_area):
    """Exercise the API adapter and routes against an isolated PostGIS database."""
    import asyncio

    import httpx

    from api.main import create_app
    from api.repository import PostgresRepository

    area = make_area()
    Writer(db).ensure_region(area)
    conninfo = psycopg.conninfo.make_conninfo(ADMIN, dbname=db.info.dbname)
    repository = PostgresRepository(conninfo)

    assert repository.health() is True
    with pytest.raises(psycopg.errors.ReadOnlySqlTransaction):
        repository._query("CREATE TABLE api_write_probe (id integer)")
    assert one(db, "SELECT to_regclass('public.api_write_probe') IS NULL") is True

    app = create_app(repository, cors_origins=("http://localhost:8000",))

    async def get(path):
        transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            return await client.get(path)

    async def exercise():
        assert (await get("/v1/health")).status_code == 200
        listing = await get("/v1/areas")
        assert listing.status_code == 200
        assert listing.json()["areas"][0]["verification_level"] == "trial"
        detail = await get(f"/v1/areas/{area.area_id}")
        assert detail.status_code == 200
        assert detail.json()["verification"]["level"] == "trial"
        freshness = await get(f"/v1/areas/{area.area_id}/freshness")
        assert freshness.status_code == 200
        assert {source["variable"] for source in freshness.json()["sources"]} == {"sst", "chl", "depth", "wave_wind"}
        spots = await get(f"/v1/areas/{area.area_id}/spots?date={RUN.isoformat()}")
        assert spots.status_code == 200
        assert spots.json()["status"] == "no_run"
        assert spots.json()["spots"] == []

        no_data_run_date = RUN - timedelta(days=1)
        db.execute(
            """INSERT INTO pelago.job_runs (job_kind, region_id, run_date, status, started_at, finished_at)
               VALUES ('pick', %s, %s, 'success', now() - interval '2 minutes', now() - interval '1 minute')""",
            (area.area_id, no_data_run_date),
        )
        no_data_response = await get(f"/v1/areas/{area.area_id}/spots?date={no_data_run_date.isoformat()}")
        assert no_data_response.status_code == 200
        assert no_data_response.json()["status"] == "no_data"
        assert no_data_response.json()["spots"] == []

        from tests.test_fsi_db import run as run_fsi, seed as seed_fsi

        cells = seed_fsi(db, area, chl_everywhere=True)
        assert run_fsi(db, area).status == "success"
        target = cells[10]
        db.execute(
            """UPDATE pelago.grid_daily SET wave_window_max_m = 0.4, wind_window_max_kmh = 15,
                      wx_issued_at = %s, wx_source = 'open_meteo_marine'
               WHERE region_id = %s AND run_date = %s AND cell_id = %s""",
            (datetime(2026, 11, 26, 7, tzinfo=UTC), area.area_id, RUN, target),
        )
        db.execute(
            """INSERT INTO pelago.cell_mask_daily (region_id, run_date, boat_class, cell_id, is_water,
                      eez_ok, legal_status, forecast_ok, sea_state_level, sea_reason_code,
                      legal_unknown_allowed, eligible)
               VALUES (%s, %s, 'small', %s, true, true, 'incomplete', true, 'green', 'calm', true, true)""",
            (area.area_id, RUN, target),
        )
        pick_run = db.execute(
            """INSERT INTO pelago.job_runs (job_kind, region_id, run_date, status, started_at, finished_at, detail)
               VALUES ('pick', %s, %s, 'success', now() - interval '1 minute', now(), %s::jsonb) RETURNING run_id""",
            (area.area_id, RUN, '{"model_version":"fsi-v1.0.0"}'),
        ).fetchone()[0]
        expected_fsi_confidence = db.execute(
            "SELECT confidence FROM pelago.fsi_daily WHERE region_id = %s AND run_date = %s AND cell_id = %s",
            (area.area_id, RUN, target),
        ).fetchone()[0]
        assert expected_fsi_confidence == "medium"
        db.execute(
            """INSERT INTO pelago.recommendations (region_id, run_date, boat_class, model_version, pick_rank,
                      cell_id, fsi, confidence, legal_status, run_id)
               SELECT region_id, run_date, 'small', model_version, 1, cell_id, fsi, 'low', 'incomplete', %s
               FROM pelago.fsi_daily WHERE region_id = %s AND run_date = %s AND cell_id = %s""",
            (pick_run, area.area_id, RUN, target),
        )
        freshness_after_run = await get(f"/v1/areas/{area.area_id}/freshness")
        assert freshness_after_run.status_code == 200
        assert freshness_after_run.json()["compute"]["pick"]["run_date"] == RUN.isoformat()
        spot_response = await get(f"/v1/areas/{area.area_id}/spots?date={RUN.isoformat()}")
        assert spot_response.status_code == 200
        body = spot_response.json()
        assert body["status"] == "ok"
        assert len(body["spots"]) == 1
        assert body["spots"][0]["cell_id"] == target
        assert body["spots"][0]["confidence"] == expected_fsi_confidence
        assert body["spots"][0]["confidence_cap"] == "no_verified_catch_logs"
        assert body["spots"][0]["observations"]["sst"]["value"] is not None
        assert body["spots"][0]["observations"]["sst"]["age_days"] == 1
        assert len(str(body["spots"][0]["position"]["lat"]).partition(".")[2]) <= 4

        # Area sea state on the real database (F-32). A pick may only exist for an ELIGIBLE mask row (foreign key) and a red
        # cell can never be eligible (CHECK), so each case re-seeds the mask row and the weather, and puts the pick back only
        # when the cell is eligible. Green and yellow cells still give "ok" with the spot; red cells give "withheld_sea_red".
        def put_pick():
            db.execute(
                """INSERT INTO pelago.recommendations (region_id, run_date, boat_class, model_version, pick_rank,
                          cell_id, fsi, confidence, legal_status, run_id)
                   SELECT region_id, run_date, 'small', model_version, 1, cell_id, fsi, 'low', 'incomplete', %s
                   FROM pelago.fsi_daily WHERE region_id = %s AND run_date = %s AND cell_id = %s""",
                (pick_run, area.area_id, RUN, target),
            )

        def drop_picks():
            db.execute("DELETE FROM pelago.recommendations WHERE region_id = %s AND run_date = %s", (area.area_id, RUN))

        sea_state_cases = (
            (0.4, 15, "green", "calm", "ok"),
            (1.0, 15, "yellow", "wave_caution", "ok"),
            (0.4, 20, "yellow", "wind_caution", "ok"),
            (1.0, 20, "yellow", "wave_wind_caution", "ok"),
            (1.5, 15, "red", "wave_danger", "withheld_sea_red"),
            (0.4, 30, "red", "wind_danger", "withheld_sea_red"),
            (1.5, 30, "red", "wave_wind_danger", "withheld_sea_red"),
        )
        for wave, wind, mask_level, reason_code, status in sea_state_cases:
            drop_picks()
            db.execute(
                "UPDATE pelago.grid_daily SET wave_window_max_m = %s, wind_window_max_kmh = %s "
                "WHERE region_id = %s AND run_date = %s AND cell_id = %s",
                (wave, wind, area.area_id, RUN, target),
            )
            db.execute(
                "UPDATE pelago.cell_mask_daily SET sea_state_level = %s, sea_reason_code = %s, eligible = (%s <> 'red') "
                "WHERE region_id = %s AND run_date = %s AND boat_class = 'small' AND cell_id = %s",
                (mask_level, reason_code, mask_level, area.area_id, RUN, target),
            )
            if mask_level != "red":
                put_pick()
            state_response = await get(f"/v1/areas/{area.area_id}/spots?date={RUN.isoformat()}")
            state_body = state_response.json()
            assert state_response.status_code == 200
            assert state_body["status"] == status
            assert state_body["area_sea_state"]["level"] == mask_level
            assert state_body["area_sea_state"]["reason_code"] == reason_code
            assert len(state_body["spots"]) == (0 if mask_level == "red" else 1)

        drop_picks()
        db.execute(
            "UPDATE pelago.cell_mask_daily SET sea_state_level = 'green', sea_reason_code = 'calm', eligible = false "
            "WHERE region_id = %s AND run_date = %s AND boat_class = 'small' AND cell_id = %s",
            (area.area_id, RUN, target),
        )
        no_eligible_response = await get(f"/v1/areas/{area.area_id}/spots?date={RUN.isoformat()}")
        assert no_eligible_response.status_code == 200
        assert no_eligible_response.json()["status"] == "no_eligible_cells"
        assert no_eligible_response.json()["spots"] == []

    asyncio.run(exercise())
