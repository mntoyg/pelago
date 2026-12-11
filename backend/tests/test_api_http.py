import asyncio

import httpx
import pytest

from api.main import RateLimiter, create_app
from api.repository import DatabaseUnavailable


class FakeRepository:
    def __init__(self):
        self.verification_level = "trial"

    def health(self):
        return True

    def region_verification(self, area_id):
        return {"verification_level": self.verification_level, "verified_trips": 0}

    def list_regions_verification(self):
        return {"th-chonburi-coast": {"region_id": "th-chonburi-coast", "verification_level": self.verification_level,
                                       "verified_trips": 0}}

    def freshness_rows(self, area_id):
        return {"success": [], "attempts": [], "compute": []}

    def spots_bundle(self, area_id, run_date, boat_class, model_version, verification_level, licence_route, limit):
        return {"status": "no_run", "job": None, "scored": 0, "eligible": 0, "water": 0, "red": 0,
                "yellow": 0, "no_forecast": 0, "max_wave_m": None, "max_wind_kmh": None,
                "config_sha256": None, "sources": [], "spots": []}


class SpotsRepository(FakeRepository):
    def __init__(self, bundle):
        super().__init__()
        self.bundle = bundle

    def spots_bundle(self, area_id, run_date, boat_class, model_version, verification_level, licence_route, limit):
        return self.bundle


class APITestClient:
    def __init__(self, rate_limit=60, repository=None):
        self.app = create_app(repository or FakeRepository(), cors_origins=("http://localhost:8000",), rate_limit=rate_limit)

    async def _send(self, method, path, headers=None):
        transport = httpx.ASGITransport(app=self.app, raise_app_exceptions=False)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            return await client.request(method, path, headers=headers)

    def request(self, method, path, headers=None):
        return asyncio.run(self._send(method, path, headers))

    def get(self, path, headers=None):
        return self.request("GET", path, headers)


def client(rate_limit=60, repository=None):
    return APITestClient(rate_limit=rate_limit, repository=repository)


def test_health_returns_utc_and_required_headers():
    response = client().get("/v1/health")
    assert response.status_code == 200
    assert response.json()["time"].endswith("Z")
    assert response.headers["cache-control"] == "no-store"
    assert response.headers["x-request-id"]
    assert response.headers["x-content-type-options"] == "nosniff"


def test_area_detail_exposes_incomplete_legal_trial_label():
    response = client().get("/v1/areas/th-chonburi-coast")
    assert response.status_code == 200
    body = response.json()
    assert body["legal"]["status"] == "incomplete"
    assert body["label"] == "trial: legal layers incomplete"
    assert body["verification"]["level"] == "trial"
    assert body["legal"]["label"] == "trial: legal layers incomplete"
    assert all({"variable", "source_id", "role", "provider", "dataset_id", "route_allowed"} <= set(source)
               for source in body["sources"])


def test_area_list_exposes_contract_summary_fields():
    response = client().get("/v1/areas")
    assert response.status_code == 200
    area = response.json()["areas"][0]
    assert {"area_id", "name", "country_code", "bbox", "timezone", "legal_status", "verification_level"} <= set(area)


def test_unknown_area_and_unknown_path_use_problem_details():
    unknown = client().get("/v1/areas/th-not-configured")
    assert unknown.status_code == 404
    assert unknown.json()["code"] == "area_not_found"
    assert unknown.headers["content-type"].startswith("application/problem+json")
    missing = client().get("/v1/not-an-endpoint")
    assert missing.status_code == 404
    assert missing.json()["code"] == "not_found"


def test_unicode_path_and_oversized_target_are_422_not_500():
    unicode_path = client().get("/v1/areas/th-caf%C3%A9")
    assert unicode_path.status_code == 422
    assert unicode_path.json()["errors"][0]["code"] == "invalid_format"
    too_long = client().get("/v1/areas/" + "a" * 2100)
    assert too_long.status_code == 422


def test_health_database_errors_are_safe_and_retryable():
    class DownRepository(FakeRepository):
        def health(self):
            raise DatabaseUnavailable("dsn=postgresql://user:private@database.invalid/db")

    response = client(repository=DownRepository()).get("/v1/health")
    assert response.status_code == 503
    assert response.headers["retry-after"] == "5"
    assert "private" not in response.text and "database.invalid" not in response.text
    assert "Traceback" not in response.text


def test_spots_rejects_unknown_and_repeated_parameters():
    unknown = client().get("/v1/areas/th-chonburi-coast/spots?boatclass=small")
    assert unknown.status_code == 422
    assert unknown.json()["errors"][0]["code"] == "unknown_parameter"
    duplicate = client().get("/v1/areas/th-chonburi-coast/spots?date=2026-11-27&date=2026-11-26")
    assert duplicate.status_code == 422
    assert duplicate.json()["errors"][0]["code"] == "invalid_format"
    unicode_value = client().get("/v1/areas/th-chonburi-coast/spots?boat_class=small%E2%9D%A4")
    assert unicode_value.status_code == 422
    assert unicode_value.json()["errors"][0]["code"] == "invalid_format"


def test_empty_spots_is_a_contract_200_with_no_run_status():
    response = client().get("/v1/areas/th-chonburi-coast/spots")
    assert response.status_code == 200
    assert response.json()["status"] == "no_run"
    assert response.json()["spots"] == []


def test_freshness_response_has_all_source_slots_and_compute_jobs():
    response = client().get("/v1/areas/th-chonburi-coast/freshness")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "down"
    assert {item["variable"] for item in body["sources"]} == {"sst", "chl", "depth", "wave_wind"}
    assert set(body["compute"]) == {"mask", "fsi", "pick"}


def test_unknown_area_freshness_returns_problem_details():
    response = client().get("/v1/areas/th-not-configured/freshness")
    assert response.status_code == 404
    assert response.headers["content-type"].startswith("application/problem+json")
    assert response.json()["code"] == "area_not_found"
    assert response.json()["status"] == 404


@pytest.mark.parametrize("wave,wind,level,reason,status", [
    (0.4, 15, "green", "calm", "no_eligible_cells"),
    (1.0, 15, "yellow", "wave_caution", "no_eligible_cells"),
    (0.4, 20, "yellow", "wind_caution", "no_eligible_cells"),
    (1.0, 20, "yellow", "wave_wind_caution", "no_eligible_cells"),
    (1.5, 15, "red", "wave_danger", "withheld_sea_red"),
    (0.4, 30, "red", "wind_danger", "withheld_sea_red"),
    (1.5, 30, "red", "wave_wind_danger", "withheld_sea_red"),
])
def test_spots_expose_area_sea_state_and_withhold_red(wave, wind, level, reason, status):
    red = int(level == "red")
    bundle = {"status": "success", "job": None, "scored": 1, "eligible": 1, "water": 1, "red": red,
              "yellow": int(level == "yellow"), "no_forecast": 0, "max_wave_m": wave,
              "max_wind_kmh": wind, "config_sha256": None, "sources": [], "spots": []}
    response = client(repository=SpotsRepository(bundle)).get("/v1/areas/th-chonburi-coast/spots")
    body = response.json()
    assert response.status_code == 200
    assert body["status"] == status
    assert body["area_sea_state"]["level"] == level
    assert body["area_sea_state"]["reason_code"] == reason


@pytest.mark.parametrize("water,no_forecast,wave,wind,level,reason", [
    (10, 1, 0.4, 15, "yellow", "forecast_missing"),     # one cell unknown, the rest calm: never green
    (10, 9, 0.4, 15, "yellow", "forecast_missing"),
    (10, 10, None, None, "yellow", "forecast_missing"),
    (0, 0, None, None, "yellow", "forecast_missing"),
    (10, 3, 0.4, 25, "yellow", "wind_caution"),         # a measured caution keeps its own reason
    (10, 3, 1.7, 15, "red", "wave_danger"),             # a measured danger is never softened
    (10, 0, 0.4, 15, "green", "calm"),
])
def test_area_sea_state_is_never_green_while_a_water_cell_has_no_usable_forecast(water, no_forecast, wave, wind, level, reason):
    bundle = {"status": "success", "job": None, "scored": 1, "eligible": 0, "water": water, "red": int(level == "red"),
              "yellow": no_forecast, "no_forecast": no_forecast, "max_wave_m": wave, "max_wind_kmh": wind,
              "config_sha256": None, "sources": [], "spots": []}
    sea = client(repository=SpotsRepository(bundle)).get("/v1/areas/th-chonburi-coast/spots").json()["area_sea_state"]
    assert (sea["level"], sea["reason_code"]) == (level, reason)


def test_spots_report_no_eligible_cells_when_mask_has_no_eligible_rows():
    bundle = {"status": "success", "job": None, "scored": 1, "eligible": 0, "water": 1, "red": 0,
              "yellow": 0, "no_forecast": 0, "max_wave_m": 0.4, "max_wind_kmh": 15,
              "config_sha256": None, "sources": [], "spots": []}
    response = client(repository=SpotsRepository(bundle)).get("/v1/areas/th-chonburi-coast/spots")
    assert response.status_code == 200
    assert response.json()["status"] == "no_eligible_cells"


def test_etag_is_deterministic_and_conditional_get_returns_304():
    test_client = client()
    first = test_client.get("/v1/areas/th-chonburi-coast")
    second = test_client.get("/v1/areas/th-chonburi-coast")
    assert first.headers["etag"] == second.headers["etag"]
    cached = test_client.get("/v1/areas/th-chonburi-coast", headers={"If-None-Match": first.headers["etag"]})
    assert cached.status_code == 304
    assert cached.content == b""


def test_etag_changes_when_the_response_body_changes():
    repository = FakeRepository()
    test_client = client(repository=repository)
    trial = test_client.get("/v1/areas/th-chonburi-coast")
    repository.verification_level = "beta"
    beta = test_client.get("/v1/areas/th-chonburi-coast")
    assert trial.json()["verification"]["level"] == "trial"
    assert beta.json()["verification"]["level"] == "beta"
    assert trial.headers["etag"] != beta.headers["etag"]


def test_cors_only_echoes_allowlisted_origin():
    test_client = client()
    allowed = test_client.get("/v1/health", headers={"Origin": "http://localhost:8000"})
    assert allowed.headers["access-control-allow-origin"] == "http://localhost:8000"
    denied = test_client.get("/v1/health", headers={"Origin": "https://attacker.invalid"})
    assert "access-control-allow-origin" not in denied.headers


def test_cors_preflight_and_head_are_supported_without_body():
    test_client = client()
    preflight = test_client.request("OPTIONS", "/v1/health", headers={
        "Origin": "http://localhost:8000", "Access-Control-Request-Method": "GET",
    })
    assert preflight.status_code == 200
    head = test_client.request("HEAD", "/v1/health")
    assert head.status_code == 200
    assert head.content == b""


def test_wildcard_cors_configuration_fails_closed():
    try:
        create_app(FakeRepository(), cors_origins=("*",))
    except ValueError as exc:
        assert "explicit" in str(exc)
    else:
        raise AssertionError("wildcard CORS origin must be rejected")


def test_non_read_method_is_rejected_with_problem_details():
    response = client().request("POST", "/v1/health")
    assert response.status_code == 405
    assert response.json()["code"] == "method_not_allowed"


def test_rate_limit_is_bounded_and_returns_retry_after():
    test_client = client(rate_limit=1)
    assert test_client.get("/v1/health").status_code == 200
    limited = test_client.get("/v1/health", headers={"X-Forwarded-For": "198.51.100.25"})
    assert limited.status_code == 429
    assert limited.json()["code"] == "rate_limited"
    assert int(limited.headers["retry-after"]) >= 1
    assert set(test_client.app.state.limiter._buckets) == {"127.0.0.1"}


def test_behind_a_trusted_proxy_each_visitor_has_its_own_limit(monkeypatch):
    monkeypatch.setenv("TRUSTED_PROXY_HOPS", "1")
    test_client = client(rate_limit=1)
    first = {"X-Forwarded-For": "198.51.100.1"}
    assert test_client.get("/v1/health", headers=first).status_code == 200
    assert test_client.get("/v1/health", headers={"X-Forwarded-For": "198.51.100.2"}).status_code == 200
    assert test_client.get("/v1/health", headers=first).status_code == 429


def test_a_visitor_cannot_escape_the_limit_by_adding_entries_to_the_forwarded_header(monkeypatch):
    """Only the entry the trusted proxy appended (counted from the right) is believed."""
    monkeypatch.setenv("TRUSTED_PROXY_HOPS", "1")
    test_client = client(rate_limit=1)
    assert test_client.get("/v1/health", headers={"X-Forwarded-For": "203.0.113.9, 198.51.100.1"}).status_code == 200
    again = test_client.get("/v1/health", headers={"X-Forwarded-For": "203.0.113.10, 198.51.100.1"})
    assert again.status_code == 429
    assert set(test_client.app.state.limiter._buckets) == {"198.51.100.1"}


def test_a_request_with_fewer_entries_than_the_trusted_hops_falls_back_to_the_peer(monkeypatch):
    monkeypatch.setenv("TRUSTED_PROXY_HOPS", "2")
    test_client = client(rate_limit=1)
    assert test_client.get("/v1/health", headers={"X-Forwarded-For": "198.51.100.1"}).status_code == 200
    assert set(test_client.app.state.limiter._buckets) == {"127.0.0.1"}


@pytest.mark.parametrize("value", ["-1", "11", "one", "1.5"])
def test_an_invalid_trusted_hop_count_is_refused_at_start(monkeypatch, value):
    monkeypatch.setenv("TRUSTED_PROXY_HOPS", value)
    with pytest.raises(ValueError):
        client()


def test_rate_limiter_bounds_distinct_client_keys_and_reclaims_expired_windows():
    limiter = RateLimiter(limit=10, window_seconds=10, max_keys=2)
    assert limiter.allow("client-a", now=1)[0] is True
    assert limiter.allow("client-b", now=1)[0] is True
    assert limiter.allow("client-c", now=1)[0] is False
    assert len(limiter._buckets) == 2
    assert limiter.allow("client-c", now=21)[0] is True
    assert len(limiter._buckets) == 1
