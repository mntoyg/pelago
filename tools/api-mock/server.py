#!/usr/bin/env python3
"""Mock of the Pelago backend API (backend/API_CONTRACT.md, section 4) for front-end development and tests.

EVERY VALUE IT RETURNS IS ILLUSTRATIVE (copied in shape from the contract's example). It is not real data, not a
model output and not a recommendation. Never deploy it, never point a public page at it. It binds to loopback only.

Python standard library only. Examples:

    python tools/api-mock/server.py                       # scenario "ok" on http://127.0.0.1:8010
    python tools/api-mock/server.py --scenario empty:no_run
    python tools/api-mock/server.py --list

Then set API_BASE_URL = 'http://127.0.0.1:8010' in frontend/src/config.js (do not commit that change).
"""
import argparse
import hashlib
import json
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs

AREA_ID = "th-chonburi-coast"
STATUSES = ["no_run", "no_data", "no_eligible_cells", "withheld_sea_red", "withheld_legal_incomplete"]

SCENARIOS = {
    "ok": "200, status ok, three spots (one without chlorophyll, so lower confidence)",
    "ok-red": "200 ok with spots, but area_sea_state.level is red (the UI must show it before the spots)",
    "ok-hostile": "200 ok, but free-text fields hold HTML and unknown keys: the UI must not echo them",
    "empty:<status>": "200 with no spots; <status> is one of " + ", ".join(STATUSES) + ", or any other word (unknown status)",
    "etag": "200 with a strong ETag; answers 304 (no body) when If-None-Match matches",
    "http:<code>": "that HTTP status with a problem+json body, for example http:500, http:503, http:404, http:429",
    "badjson": "200 whose body is not JSON",
    "badshape": "200 JSON that does not match the contract (no spots array)",
    "fsinull": "200 ok where one spot has fsi null (violates the contract)",
    "drop": "closes the connection without answering (a network error)",
    "slow:<seconds>": "answers a valid 200 after that many seconds (timeout test)",
}


def spot(rank, cell_id, lat, lon, fsi, confidence, chl_value, reasons):
    chl_ts = "2026-11-28T00:00:00Z" if chl_value is not None else None
    return {
        "rank": rank, "cell_id": cell_id, "position": {"lat": lat, "lon": lon}, "fsi": fsi,
        "subscores": {k: {"score": 0.5, "weight": 0.1, "freshness": 1.0} for k in ("sst", "front", "chl", "depth", "moon", "season")},
        "confidence": confidence, "confidence_cap": "no_verified_catch_logs", "confidence_reasons": reasons,
        "model_version": "fsi-v1.0.0",
        "observations": {
            "sst": {"value": 29.31, "observed_at": "2026-11-30T09:00:00Z", "age_days": 1, "source_id": "erddap_mur_sst", "product": None},
            "front": {"value": 0.021, "observed_at": "2026-11-30T09:00:00Z", "age_days": 1, "source_id": "erddap_mur_sst", "product": None},
            "chl": {"value": chl_value, "observed_at": chl_ts, "age_days": 3 if chl_value is not None else None,
                    "source_id": "erddap_viirs_chl", "product": "daily" if chl_value is not None else None},
            "depth": {"value": 31, "observed_at": None, "age_days": None, "source_id": "erddap_etopo_depth", "product": None},
            "wave": {"value": 0.74, "issued_at": "2026-11-30T18:00:00Z", "age_hours": 3, "window_local": ["04:00", "14:00"], "source_id": "open_meteo_marine"},
            "wind": {"value": 17, "issued_at": "2026-11-30T18:00:00Z", "age_hours": 3, "window_local": ["04:00", "14:00"], "source_id": "open_meteo_marine"},
            "moon": {"phase": 0.31, "age_days": 9.2, "illumination": 0.38},
        },
        "sea_state": {"level": "green", "reason_code": "calm", "reason": "ILLUSTRATIVE", "boat_class": "small"},
        "legal_status": "incomplete", "notices": [],
    }


def envelope(status, spots, detail="ILLUSTRATIVE MOCK DATA, not real, not a recommendation."):
    return {
        "api_version": "1.0", "area_id": AREA_ID, "date": "2026-12-01", "boat_class": "small",
        "status": status, "status_detail": detail, "generated_at": "2026-11-30T21:14:05Z",
        "run_id": None if status == "no_run" else "00000000-0000-0000-0000-000000000000",
        "model_version": "fsi-v1.0.0", "config_hash": "0123456789ab", "verification_level": "trial", "confidence_ceiling": "medium",
        "legal": {"status": "incomplete", "layers_checked": ["land", "eez_buffer_5km"],
                  "layers_missing": ["disputed", "protected", "seasonal_closure", "boat_class_zones"], "incomplete_policy": "label"},
        "area_sea_state": {"level": "yellow", "reason_code": "wave_caution", "reason": "ILLUSTRATIVE", "share_red": 0.0,
                           "share_yellow": 0.41, "share_no_forecast": 0.05, "window_local": ["04:00", "14:00"]},
        "sources": {}, "caveats": ["legal_layers_incomplete", "illustrative_mock"], "notices": ["trial_area"],
        "attribution_ids": [], "spots": spots,
    }


def ok_spots():
    return [spot(1, 14736818, 12.325, 100.925, 77, "medium", 0.812, ["no_verified_catch_logs"]),
            spot(2, 14736819, 12.375, 100.975, 71, "medium", 0.644, ["no_verified_catch_logs"]),
            spot(3, 14740000, 12.475, 100.875, 64, "low", None, ["chl_missing", "no_verified_catch_logs"])]


def problem(code, status, title):
    return {"type": "urn:pelago:problem:" + code, "title": title, "status": status, "code": code,
            "detail": "ILLUSTRATIVE MOCK ERROR.", "request_id": "mock-0000"}


# ---- landing routes (the AI panel). ILLUSTRATIVE numbers, not model output. ----

LANDING_SPECIES = [{"name_th": n, "tonnes_estimate": t, "tonnes_min": t // 2, "tonnes_max": t * 2,
                    "price_baht_per_kg": p, "price_year": 2023}
                   for n, t, p in (("ปลากะตัก", 700, 17), ("หมึกกล้วย", 380, 210), ("ปลาสีกุน", 300, 39))]


def landing_ask(q):
    """A crude keyword stand-in for the real route, only so that every reply shape can be seen on screen."""
    low = q.lower()
    reply = {"status": "ok", "intent": None, "understood": {"province": None, "month": None, "species": None},
             "missing": [], "answer": None, "basis": "ILLUSTRATIVE", "limits": []}
    if any(w in low for w in ("weather", "rain", "wave", "ฝน", "คลื่น", "อากาศ")):
        return dict(reply, status="out_of_scope")
    if "ราคา" in q or "price" in low:
        reply.update(intent="species_price", understood={"province": "ระยอง", "month": None, "species": "ปลากะตัก"},
                     answer={"prices": [{"province": "ระยอง", "price_baht_per_kg": 17, "price_year": 2023}]})
    elif "จังหวัดไหน" in q or "which province" in low:
        reply.update(intent="species_places", understood={"province": None, "month": None, "species": "หมึกกล้วย"},
                     answer={"places": [{"province": n, "tonnes_estimate": t, "price_baht_per_kg": p, "price_year": 2023}
                                        for n, t, p in (("ระยอง", 420, 205), ("ชุมพร", 310, 190))]})
    elif "ชลบุรี" in q or "chonburi" in low:
        month = 12 if ("ธันวา" in q or "december" in low) else None
        reply.update(intent="top_species", understood={"province": "ชลบุรี", "month": month, "species": None})
        if month is None:
            reply.update(status="need_more", missing=["month"])
        else:
            reply.update(answer={"species": LANDING_SPECIES})
    else:
        return dict(reply, status="not_understood")
    return reply


class Handler(BaseHTTPRequestHandler):
    scenario = "ok"
    log = []   # last requests, readable at /__requests (mock only)

    def log_message(self, fmt, *args):   # one short line per request
        sys.stderr.write("[api-mock] %s %s\n" % (self.command, self.path))

    def send_json(self, status, body, ctype="application/json", extra=None):
        raw = body if isinstance(body, bytes) else json.dumps(body, sort_keys=True, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("X-Pelago-Mock", "ILLUSTRATIVE")
        self.send_header("X-Content-Type-Options", "nosniff")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(raw)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Accept, If-None-Match")
        self.end_headers()

    def do_HEAD(self):
        self.do_GET()

    def landings(self, route, query):
        value = lambda name: query.get(name, [""])[0]
        if route == "provinces":
            return self.send_json(200, {"provinces": ["ชลบุรี", "ระยอง", "ชุมพร"], "data_years": [2019, 2023]})
        if route == "estimate":
            if not value("month").isdigit() or not 1 <= int(value("month")) <= 12:
                return self.send_json(422, dict(problem("validation_error", 422, "Validation error"), errors=[{"param": "month"}]), "application/problem+json")
            return self.send_json(200, {"province": value("province"), "month": int(value("month")), "method": "ridge",
                                        "basis": "ILLUSTRATIVE", "species": LANDING_SPECIES, "limits": [],
                                        "test": {"year": 2023, "mae_model": 1, "mae_baseline": 2, "top5_overlap": 0.5}})
        if route == "ask":
            q = value("q")
            if not 1 <= len(q) <= 200:
                return self.send_json(422, dict(problem("validation_error", 422, "Validation error"), errors=[{"param": "q"}]), "application/problem+json")
            if q == "model-off":
                return self.send_json(503, problem("model_unavailable", 503, "Model unavailable"), "application/problem+json")
            return self.send_json(200, landing_ask(q))
        return self.send_json(404, problem("not_found", 404, "Not found"), "application/problem+json")

    def do_GET(self):
        parts = urlsplit(self.path)
        query = parse_qs(parts.query, keep_blank_values=True)
        Handler.log.append({"path": parts.path, "query": {k: v for k, v in query.items()},
                            "headers": sorted(k.lower() for k in self.headers.keys())})
        del Handler.log[:-200]
        if parts.path == "/__requests":
            return self.send_json(200, Handler.log)
        if parts.path == "/v1/health":
            return self.send_json(200, {"api_version": "1.0", "status": "ok", "service_version": "mock",
                                        "time": "2026-11-30T21:20:00Z", "checks": {"database": "ok"}})
        if parts.path.startswith("/v1/landings/"):
            return self.landings(parts.path[len("/v1/landings/"):], query)
        prefix = "/v1/areas/"
        if not (parts.path.startswith(prefix) and parts.path.endswith("/spots")):
            return self.send_json(404, problem("not_found", 404, "Not found"), "application/problem+json")
        if parts.path[len(prefix):-len("/spots")] != AREA_ID:
            return self.send_json(404, problem("area_not_found", 404, "Area not found"), "application/problem+json")
        bad = [k for k in query if k not in ("date", "boat_class", "limit")]
        if bad or query.get("boat_class", ["small"])[0] not in ("small", "medium"):
            return self.send_json(422, problem("validation_error", 422, "Validation error"), "application/problem+json")

        name, _, arg = Handler.scenario.partition(":")
        if name == "drop":
            self.close_connection = True
            self.connection.close()
            return
        if name == "http":
            code = int(arg or 500)
            return self.send_json(code, problem("internal_error" if code >= 500 else "mock_error", code, "Mock error"), "application/problem+json")
        if name == "badjson":
            return self.send_json(200, b"<html>this is not json</html>")
        if name == "badshape":
            return self.send_json(200, {"api_version": "1.0", "area_id": AREA_ID})
        if name == "empty":
            return self.send_json(200, envelope(arg or "no_run", []))
        if name == "slow":
            time.sleep(float(arg or 15))
        if name == "fsinull":
            spots = ok_spots()
            spots[1]["fsi"] = None
            return self.send_json(200, envelope("ok", spots))
        body = envelope("ok", ok_spots())
        if name == "ok-red":
            body["area_sea_state"].update({"level": "red", "reason_code": "wave_danger", "reason": "ILLUSTRATIVE"})
        if name == "ok-hostile":
            hostile = '<img src=x onerror="window.__mockXss=1">'
            body["status_detail"] = hostile
            body["caveats"].append("<script>window.__mockXss=1</script>")
            body["unknown_future_key"] = {"nested": ["<b>x</b>"]}
            body["spots"][0]["notices"] = [hostile]
            body["spots"][0]["sea_state"]["reason"] = hostile
        raw = json.dumps(body, sort_keys=True, ensure_ascii=False).encode("utf-8")
        if name == "etag":
            etag = '"' + hashlib.sha256(raw).hexdigest()[:16] + '"'
            if self.headers.get("If-None-Match") == etag:
                self.send_response(304)
                self.send_header("ETag", etag)
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                return
            return self.send_json(200, raw, extra={"ETag": etag, "Cache-Control": "public, max-age=0, must-revalidate"})
        return self.send_json(200, raw)


def main():
    ap = argparse.ArgumentParser(description="Pelago API mock (ILLUSTRATIVE data only)")
    ap.add_argument("--scenario", default="ok")
    ap.add_argument("--port", type=int, default=8010)
    ap.add_argument("--list", action="store_true", help="list scenarios and exit")
    args = ap.parse_args()
    if args.list:
        for k, v in SCENARIOS.items():
            print("%-16s %s" % (k, v))
        return
    Handler.scenario = args.scenario
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)   # loopback only, on purpose
    sys.stderr.write("[api-mock] ILLUSTRATIVE data only. scenario=%s on http://127.0.0.1:%d\n" % (args.scenario, args.port))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
