"""Contract between the read API and the browser client (backend/API_CONTRACT.md sections 4 and 8).

The API body is built by the real app on a fake repository with ILLUSTRATIVE values and read by the real
src/services/api.js. A renamed field or a new status value on either side fails here. No database, no network.
"""
import ast
import json
import re
import shutil
import subprocess
from datetime import datetime, timezone
from pathlib import Path

import pytest

from seastate import REASONS
from tests.test_api_http import SpotsRepository, client

ROOT = Path(__file__).resolve().parents[2]
API_JS = (ROOT / "src" / "services" / "api.js").read_text(encoding="utf-8")
ADAPTER = ROOT / "tools" / "guards" / "adapt-api-body.mjs"
AT = datetime(2026, 11, 29, 20, 0, tzinfo=timezone.utc)
URL = "/v1/areas/th-chonburi-coast/spots?boat_class=small&date=2026-11-30"


def js_list(name):
    block = re.search(rf"const {name} = \[(.*?)\];", API_JS, re.S)
    assert block, f"{name} not found in src/services/api.js"
    return set(re.findall(r"'([^']+)'", block.group(1)))


def api_status_values():
    tree = ast.parse((ROOT / "backend" / "api" / "main.py").read_text(encoding="utf-8"))
    for node in ast.walk(tree):
        if isinstance(node, ast.Assign) and any(getattr(t, "id", None) == "status_details" for t in node.targets):
            return {key.value for key in node.value.keys}
    raise AssertionError("status_details not found in backend/api/main.py")


def spot_row():
    row = {
        "pick_rank": 1, "cell_id": "c_illustrative", "lat": 12.875, "lon": 100.775, "fsi": 71.4,
        "confidence": "low", "confidence_cap": "medium", "confidence_reasons": [], "model_version": "fsi-v1.0.0",
        "computed_at": AT, "sst_c": 29.1, "sst_observed_at": AT, "sst_source": "erddap_mur_sst",
        "sst_grad_c_per_km": 0.012, "chl_mg_m3": None, "chl_observed_at": None, "chl_source": None,
        "chl_product": None, "depth_m": 22.0, "depth_source": "erddap_etopo_depth", "wave_window_max_m": 0.4,
        "wind_window_max_kmh": 15.0, "wx_issued_at": AT, "wx_source": "open_meteo_marine",
        "sea_state_level": "green", "sea_reason_code": "calm", "mask_legal_status": "incomplete", "eligible": True,
        "is_water": True, "eez_ok": True, "disputed_ok": None, "protected_ok": None, "closure_ok": None,
        "boat_zone_ok": None, "forecast_ok": True, "legal_unknown_allowed": True, "legal_status": "incomplete",
    }
    for key in ("sst", "front", "chl", "depth", "moon", "season"):
        row[f"s_{key}"], row[f"a_{key}"] = 0.5, 1.0
    return row


def api_body():
    bundle = {"status": "ok", "job": {"run_id": "run-illustrative", "finished_at": AT}, "scored": 1, "eligible": 1,
              "water": 1, "red": 0, "yellow": 0, "no_forecast": 0, "max_wave_m": 0.4, "max_wind_kmh": 15.0,
              "config_sha256": None, "sources": [], "spots": [spot_row()]}
    response = client(repository=SpotsRepository(bundle)).get(URL)
    assert response.status_code == 200, response.text
    return response.json()


def test_front_end_knows_exactly_the_api_statuses():
    assert js_list("STATUSES") == api_status_values()


def test_front_end_confidences_and_sea_levels_match_the_contract():
    assert js_list("CONFIDENCES") == {"high", "medium", "low"}
    assert js_list("SEA_LEVELS") == {"green", "yellow", "red"}


def test_sea_reason_codes_pass_the_front_end_pattern():
    pattern = re.search(r"/(\^\[a-z_\]\{1,40\}\$)/\.test\(sea\.reason_code\)", API_JS)
    assert pattern, "the reason_code check in src/services/api.js changed"
    assert all(re.match(pattern.group(1), code) for code in REASONS)


@pytest.mark.skipif(shutil.which("node") is None, reason="node is not installed")
def test_an_ok_api_body_is_accepted_by_the_browser_client(tmp_path):
    body = api_body()
    assert body["status"] == "ok" and len(body["spots"]) == 1
    path = tmp_path / "body.json"
    path.write_text(json.dumps(body), encoding="utf-8")
    run = subprocess.run([shutil.which("node"), str(ADAPTER), str(path)], capture_output=True, text=True,
                         encoding="utf-8", timeout=60)
    assert run.returncode == 0, run.stderr
    result = json.loads(run.stdout)
    assert result["kind"] == "ok", result
    assert result["seaState"] == {"level": "green", "reasonCode": "calm"}
    assert result["dataDate"] == "2026-11-30"
    spot = result["spots"][0]
    assert spot["coord"] == [100.775, 12.875] and spot["fsi"] == 71
    assert spot["api"]["rank"] == 1 and spot["api"]["confidence"] == "low"
    assert spot["signal"]["sst"] == 29.1 and spot["signal"]["chl"] is None and spot["signal"]["depth"] == 22
