# API.md — interfaces of Pelago Asia

Status: reconciled 2026-12-03 against `backend/api/` on `origin/main` `2b46339`. The five read endpoints below are implemented for local use;
there is no public deployment or authentication. The full field tables and examples are in [`backend/API_CONTRACT.md`](backend/API_CONTRACT.md).

## 1. HTTP API (implemented locally; not deployed)

Routes accept `GET` and `HEAD`, are read-only, and return JSON under `/v1`. Error shapes, caching headers, CORS and rate limits are defined in
the contract. There is no authentication; the API is not a public service.

| Endpoint | Purpose | Status |
| --- | --- | --- |
| `/v1/health` | liveness and database reachability | built locally |
| `/v1/areas` | list areas | built locally |
| `/v1/areas/{area_id}` | one area: bbox, boat classes, legal status | built locally |
| `/v1/areas/{area_id}/spots` | up to 5 spots for a date and boat class | built locally |
| `/v1/areas/{area_id}/freshness` | per-source and per-job data age | built locally |
| `/v1/areas/{area_id}/cells`, `/v1/areas/{area_id}/outlook` | reserved | not built |

Auth: none for these read-only endpoints in the demo (decision in the contract, section 2.2). Example request and response: `backend/API_CONTRACT.md`
section 4.7 (illustrative values, not real data).

### Browser deployment configuration

Set `CORS_ALLOW_ORIGINS` on the API host to the explicit HTTP(S) origin of the deployed front end, including a
non-default port when applicable and without a path. The default allows only `http://localhost:8000` and
`http://127.0.0.1:8000`; it is for local development, not a deployed front end. A missing origin causes the browser to
block API responses, which can send the front end down its labelled demo fallback path.

## 2. Command-line entry points (built; run from the `backend/` folder)

Taken from `backend/README.md` and exercised by the reviews in `TASK.md` section 7. Environment variable names only; values never go in the repository.

| Command | Purpose | Needs |
| --- | --- | --- |
| `python -m ingest.run --area th-chonburi-coast --date today` | fetch the public sources onto the grid | `DATABASE_URL_INGEST` (write role), network |
| `python -m fsi.run --area th-chonburi-coast --date YYYY-MM-DD` | compute FSI v1 for a stored day | `DATABASE_URL_INGEST` |
| `python -m compute.run --area th-chonburi-coast --date YYYY-MM-DD` | mask, then FSI, then pick, with a `job_runs` row per step | `DATABASE_URL_INGEST`; the EEZ layer from `masks/fetch_eez.py` |
| `python -I masks/fetch_eez.py --bbox 100.7 12.2 101.2 13.2 --out-dir config/layers/th-chonburi-coast` | fetch the EEZ layer at build time | network (Marine Regions, CC BY 4.0) |
| `python -m backtest.run --area th-chonburi-coast --end YYYY-MM-DD --count 52 --cache-dir <outside the repo> --out report.md` | coverage and sanity back-test | network, a cache folder outside the repository |
| `python -m pytest -q` | the test suite; database tests need `PELAGO_TEST_ADMIN_URL` (and `PELAGO_REQUIRE_DB=1` to fail instead of skip) | a throwaway PostGIS |

The back-test client uses the same configured source-host allowlist and bounded redirect handling as ingest. Its reports measure coverage and
sanity checks; they are not evidence that FSI predicts catches.

Landing estimate model. HTTP: `GET /v1/landings/provinces` and `GET /v1/landings/estimate?province=<Thai name>&month=1..12`
(`backend/API_CONTRACT.md` section 13; 422 or 404 for invalid input, 503 without a model). Command line (run from the
repository root; no network, no database):

| Command | Input | Output and errors |
| --- | --- | --- |
| `python -X utf8 AI/train.py` | landing files in `AI/Data/` (local only) | writes `backend/landing/model.json` (local only), prints the measurement; exit 1 on bad data |
| `python -X utf8 AI/ask.py <province> <month>` | a province name as in the files, a month 1 to 12 | JSON with `"ok": true` and at most five species; anything else is `"error": "invalid input"` with a `reason`, exit 2; exit 1 without a usable model |

## 3. External services the project calls (not ours)

NASA GIBS (map tiles), Esri (base map), NOAA ERDDAP (temperature, chlorophyll, depth), Open-Meteo (waves and wind, non-commercial plan), Marine
Regions (EEZ polygons, fetched at build time). Licences and attribution are in `backend/API_CONTRACT.md` section 10 and
`backend/config/layers/th-chonburi-coast/PROVENANCE.md`.

## 4. Front-end functions

The page calls its own functions through inline handlers listed in `frontend/src/main.js` (`AGENTS.md` section 5); they are not a public interface.
