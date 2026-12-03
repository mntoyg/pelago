# Architecture assessment and staged plan

Written 2026-12-03 by the Solution Architect seat (SAE 01) against `main` `2b46339`. The scan was targeted, not a
line-by-line review (see "Not covered"). Evidence labels follow `AGENTS.md` section 8. This file describes the code as
it is; the target design stays in [`../ARCHITECTURE.md`](../ARCHITECTURE.md).

## 1. Map (as built)

| Layer | Modules | May depend on |
| --- | --- | --- |
| Front end entry | `src/main.js`, `src/navigation.js` | everything below |
| UI (DOM) | `src/ui/` | services, map, data, state, config |
| Map (canvas globe) | `src/map/` | data, state, config (today also `ui/popup.js`, see A-5) |
| Services (data access) | `src/services/` | data, state, config |
| Shared kernel (backend) | `backend/ingest/config.py`, `grid.py`, `timeutil.py` | standard library |
| Pure rules | `backend/fsi/model.py`, `moon.py`, `seastate.py`, `legal.py`, `pick/select.py`, `ingest/aggregate.py` | kernel |
| Pipelines and storage | `ingest/`, `masks/`, `fsi/`, `pick/` (`pipeline.py`, `db.py`) | rules, kernel |
| Orchestration | `backend/compute/`, `backend/jobs/` | pipelines |
| Read API | `backend/api/` | kernel, `fsi/moon.py`; reads PostgreSQL |
| Tools | `tools/api-mock/`, `tools/local-demo/` | the public surfaces above |

Data flow: sources -> `ingest` -> `grid_daily` -> `masks` + `fsi` -> `pick` -> `recommendations` -> `api` ->
`src/services/api.js` -> `area-spots.js` -> UI. The pipelines meet only in the database, which is a good seam.

Healthy (MEASURED 2026-12-03): 27 front-end modules with 0 import cycles; pure decision rules are separate from I/O;
all API SQL is parameterised with explicit read-only transactions; the front end keeps no free text from the API.

## 2. Baseline (MEASURED 2026-12-03 on `2b46339`, non-loopback network refused)

| Check | Result |
| --- | --- |
| `cd backend && python -m pytest -q` (no database) | 423 passed, 55 skipped |
| `python -m pytest -q tools/local-demo/tests` | 46 passed, 22 subtests passed |
| `node tools/api-mock/check-*.mjs` (7 files) | all exit 0 |
| `node --check` on 34 tracked `.js`/`.mjs` files | 0 failures |

## 3. Findings

Known items keep their `TASK.md` numbers. "New" means no matching entry was found by searching `TASK.md`.

### A-1 [High] New: the area sea state can say "calm" while water cells have no forecast

- Location: `backend/api/main.py:567-583`.
- Contract: `backend/API_CONTRACT.md:223` says the level is the worst level over the area's water cells; line 529 says
  it derives from `cell_mask_daily.sea_state_level`.
- Cause: the API recomputes the level from the area's maximum wave and wind (`api/repository.py`, `max(...)` over
  `grid_daily`, not limited to water cells) and reads the stored per-cell result only when **no** water cell has a
  forecast. A cell stored as yellow `forecast_missing` or `forecast_stale` does not raise the headline.
- Reproduced (MEASURED 2026-12-03, fake repository): 10 water cells, 3 stored yellow with no forecast, maxima 0.4 m
  and 15 km/h -> `level=green reason_code=calm share_yellow=0.3 share_no_forecast=0.3`.
- Impact: the actor is an upstream forecast gap. The headline understates uncertainty, and `src/services/api.js` keeps
  only `level` and `reason_code`, so the shares never reach the screen. Recommended spots are not affected: they
  require `forecast_ok`. How often real data has a partial gap is UNVERIFIED.
- Proposed fix (owner decision, it changes a decision rule): take the worst of the current result and the stored mask
  counts (`red > 0` -> red; otherwise `yellow > 0` -> at least yellow, with `forecast_missing` when the yellow comes
  only from missing or stale forecasts). Needed: the bundle must say which reason the yellow cells carry. Tests: the
  case above must answer yellow; an all-calm area stays green; a red area stays red.

### A-2 [Medium] F-34 is open again for the public deployment

- Location: `render.yaml` on the unmerged branch `origin/fix/render-blueprint`, `startCommand`;
  limiter at `backend/api/main.py:51-76` and `:440`.
- The start command has no `--proxy-headers --forwarded-allow-ips=...` (`backend/README.md` section on proxies). Behind
  a host proxy all visitors are then expected to share one 60-requests-per-minute bucket, health checks possibly
  included. UNVERIFIED on Render. Settle on the public URL: send 61 requests from one machine, then one from another
  network. Never use `--forwarded-allow-ips=*`.

### A-3 [Medium] Database access does not scale, and one answer is not one snapshot

- Location: `backend/api/repository.py:19-33` and `spots_bundle` (from `:73`).
- Known (F-35): a new connection per query, about five per `/spots` request, no pool.
- New, read from the code, UNVERIFIED by running: the four queries of `spots_bundle` run in four transactions, so a
  daily job re-running the same date between them can mix counts, sea state and spot rows of two runs.
- Proposed (after the demo, needs a PostGIS to verify): one connection and one `REPEATABLE READ READ ONLY`
  transaction per request, with no new dependency; add a pool only if measurements ask for it.

### A-4 [Medium] No single regression gate and no CI

- Three test runners plus manual steps (`AGENTS.md` section 7); nothing runs on push. A contributor can pass one and
  break another. Fix now: `tools/check.py` (one command) and guards for inline handlers, import cycles and layers, and
  front-end/back-end contract values. CI (a GitHub Actions file) is a proposal for the owner.

### A-5 [Low] The map layer calls the UI layer

- `src/map/globe.js` and `src/map/input.js` import `src/ui/popup.js`; `input.js` also imports `src/navigation.js`.
  No cycle today. After the demo: pass the callbacks in from `src/main.js`. The guard of A-4 freezes these three edges
  so that no new one appears.

### A-6 [Medium] One area is built into several layers

- Front end: `src/config.js` (`API_AREA_ID`, `API_AREA_NODE`, `API_BOAT_CLASS`), the single `areaSpots` object in
  `src/services/area-spots.js`.
- Tools: `tools/local-demo/*.ps1` and `tools/api-mock/server.py` name `th-chonburi-coast`; several backend CLIs and
  `backend/masks/fetch_eez.py` mention it (defaults or examples; not each one inspected).
- The API itself already reads every file in `backend/config/areas/`. After the demo: an area registry in the front
  end (id -> tree node, per-area state) and an area argument in the tools. Needed before a second area, not before.

### A-7 [Medium] Two FSI models

- `src/services/marine-data.js:31-59` with `src/config.js` weights computes a five-part FSI (no front) for the demo
  path; `backend/fsi/model.py` with the area config computes six parts with different weights. The browser path is
  labelled demo, but two models will drift. After the demo, owner decision: keep it as a labelled demo, or show no
  score without the backend.

### A-8 [Medium] The HTTP module holds domain rules

- `backend/api/main.py` (647 lines) holds the rate limiter, area presentation, freshness rules (some thresholds are
  literals around `:600`), spot recheck, sea state (a second copy of `backend/seastate.py`, the cause of A-1) and the
  status decision. After the demo: move the pure rules next to `seastate.py` and split the routes.

### A-9 [Low] Shared code lives in feature packages

- `ingest/config.py`, `grid.py`, `timeutil.py` are the kernel of `fsi`, `masks`, `pick`, `compute` and `api`.
- `pick/db.py` imports private `_start_run` / `_finish_run` from `masks/db.py`; run bookkeeping and an `AttemptLimit`
  exception are written three times (`ingest`, `fsi`, `masks`). Each pipeline catches its own; no bug found.
- `backend/requirements.txt` installs `pytest` into the production service.

### Unmerged work that overlaps (REPORTED by branch listing, not reviewed here)

- `origin/fix/supabase-migration`: `schema.sql` and the applied migration. Until merged, `main` does not describe the
  database that was reported as applied.
- `origin/docs/current-architecture` and `origin/fix/docs-reconcile-architecture`: two rewrites of `ARCHITECTURE.md`,
  `API.md`, `API_CONTRACT.md`, `PRD.md`; pick one. This file stays separate to avoid a third conflict.
- `origin/fix/f48-confidence-reasons` (2026-11-30): touches `src/services/api.js` and the UI strings.

## 4. Staged plan

Items 1 and 2 are done on branch `refactor/architecture-safety-net`. After them (MEASURED 2026-12-03):
`python tools/check.py` passed 46 of 46 steps; the backend suite is 427 passed, 55 skipped (4 new contract tests).
Seven mutations on a copy each ended non-zero: unexposed handler, import cycle, new layer edge, stale exception,
status removed from `api.js`, API field renamed, and `check.py` itself on a mutated copy.

**Now, before the freeze (no runtime behaviour change)**

1. One command: `python tools/check.py`.
2. Guards: inline handlers exposed on `window`; no import cycle and no new layer violation; contract values match
   between the API, `src/services/api.js` and the contract.

**Before the public link, only with the owner's yes**

3. A-1 fix with its tests (changes the sea-state rule towards the contract).
4. A-2: add the proxy flags to the Render service and check the limiter on the public URL.
5. Merge the Supabase migration branch and one documentation branch.

**After 2026-12-06**

6. A-3 one transaction per request, verified on PostGIS.
7. A-8 split `api/main.py`, with `seastate` as the only sea-state rule.
8. A-5 callbacks into the map layer; A-9 kernel package and one run-bookkeeping module.
9. A-6 area registry, before a second area.
10. CI that runs `tools/check.py` and a PostGIS job with `PELAGO_REQUIRE_DB=1`.

**Owner decisions**: A-1 (rule change), A-2 (deployment setting), A-7 (browser FSI), item 10 (CI).

## 5. Not covered

Not read line by line: `backend/ingest/`, `masks/`, `fsi/`, `pick/`, `jobs/` internals, `backtest/`, the SQL schema and
its migration, `tools/local-demo/` scripts, most of `src/ui/` and `src/map/`, `styles.css`. Not run: anything against a
real PostgreSQL (55 tests skipped), a browser, the public deployment, any external source.
