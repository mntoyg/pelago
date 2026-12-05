---
name: run-pelago-local-demo
description: Run and verify the local Pelago demo workflow when a frozen Chonburi dataset is needed for a Windows demo package.
---

# Run the Pelago Local Demo

## When to use

Use for the local Windows workflow that ingests one Chonburi area/date, freezes the selected outputs, restores them into an empty PostGIS database, serves the API and UI, and packages the result.

## Preconditions

- Read `AGENTS.md`, `ARCHITECTURE.md`, `HANDOFF.md`, and the last 20 lines of `PROGRESS.md`.
- The owner starts the disposable PostGIS container with `tools/local-demo/start-db.ps1`; do not invoke `docker run` as an agent.
- The owner separately approves each live Marine Regions, NOAA CoastWatch, or Open-Meteo request.
- Python 3.11+, PowerShell 7, Docker Desktop, and `backend/.venv` with `backend/requirements.txt` installed.
- Keep database credentials in ignored `tools/local-demo/.local/database.env`; never display or package them.

## Steps

1. Initialize schema and local roles: `pwsh -File tools/local-demo/init-db.ps1`. If the PostGIS extension is in the wrong schema, stop and obtain explicit approval before using `-RecreatePostgisExtension`.
2. After approval for live sources, run `pwsh -File tools/local-demo/run-day.ps1 -Date YYYY-MM-DD -AllowEezDownload`.
3. Read the reported job outcome. `partial` is not a full-input run; preserve missing-source and confidence warnings, and do not substitute synthetic data.
4. Freeze one area/date: `pwsh -File tools/local-demo/freeze.ps1 -Date YYYY-MM-DD`. The dump uses `--enable-row-security --inserts` so `pelago_ingest` can restore the data under RLS.
5. On empty run-output tables in the disposable database, run `pwsh -File tools/local-demo/load-frozen.ps1 -Date YYYY-MM-DD`.
6. Start API: `pwsh -File tools/local-demo/start-api.ps1`. Verify `/v1/health` returns 200 and `/v1/areas/th-chonburi-coast/spots?date=YYYY-MM-DD` exposes the dated result and its confidence/source caveats.
7. Start the page: `pwsh -File tools/local-demo/serve-web.ps1`; open `http://127.0.0.1:9000/?api=http%3A%2F%2F127.0.0.1%3A8000`; select Thailand → Chonburi and check the visible warnings.
8. Stop API with `pwsh -File tools/local-demo/stop-api.ps1`. After Ctrl+C stops the web server, run `pwsh -File tools/local-demo/cleanup-web.ps1`; it refuses while port 9000 is occupied.
9. Package the selected snapshot: `pwsh -File tools/local-demo/package.ps1 -Date YYYY-MM-DD`. The script verifies archive entries; `zipfile.ZipFile.testzip()` returns `None` for a valid ZIP. Keep it under ignored `.local`.

## Verify

- `python -m unittest discover -s tools/local-demo/tests -q`
- `python -m compileall -q tools/local-demo`
- `python -m ruff check tools/local-demo`
- Parse every `tools/local-demo/*.ps1` with `System.Management.Automation.Language.Parser`.
- Confirm the frozen SQL SHA-256 matches its attribution sidecar, the ZIP has no forbidden paths, and the database contains only the selected area/date outputs before freezing.

## Pitfalls

- A no-recent-data result is not an HTTP outage. The daily job may exit 0 with status `partial`; surface the missing source and low confidence.
- The default `pg_dump` output uses `row_security = off` and `COPY`, which the least-privilege restore role cannot apply under RLS. Keep both `--enable-row-security` and `--inserts`.
- Ctrl+C can leave a staged `web-root-<uuid>` because the PowerShell host may stop before its `finally` runs. Run `cleanup-web.ps1` after confirming the server stopped.
- A 404 for `/favicon.ico` is expected until the project adds a favicon; check the page and module assets separately.

- `backend/db/schema.sql` creates the `pelago_api` role itself (it mirrors the cloud migration). Roles belong to the
  server, so `init-db.ps1` must only `ALTER ROLE` it. A schema change that touches roles needs a real `init-db.ps1` run;
  tests without a database do not execute the SQL.
- Restore only: start-db, init-db, `load-frozen.ps1 -Date`, start-api, serve-web `-Date`. A failed init rolls back, so it
  can be rerun on the same container.
- A new worktree needs three git-ignored inputs: `backend/.venv` (the owner creates it or a junction), the frozen
  snapshot and its sidecar in `demo-data/` (compare SHA-256), and `backend/landing/model.json`
  (`python -X utf8 AI/train.py --data <folder with the landing files>`).
- The spots answer is sent with `Cache-Control: public, max-age=3600`, so a reloaded page can still show five spots
  after the API has stopped. Before a demo, open `/v1/health`; a page that looks right proves nothing about the API.
- Database tests need `PELAGO_TEST_ADMIN_URL` on a throwaway server and `PELAGO_REQUIRE_DB=1`. On `1b9b9c8` they end
  with 54 errors (`role "pelago_api" already exists`); the same tree with the F-63 test changes passed them all.

## Provenance

Verified on 2026-12-05 from a new worktree at `1b9b9c8` (database restored by the owner): health `database: ok`; five
spots (FSI 86, 85, 82, 80, 77) under a red area sea state; landing estimate, 422 and 404 answers; page and panel checked
in a browser. Backend suite with a database: `1b9b9c8` 529 passed, 54 errors; with the then uncommitted F-63 on a
scratch copy 610 passed, 0 skipped. Rehearsal from a package, with the network cut, remains unverified.

Verified on 2026-12-04 on `main` `e2933d4` plus the `init-db.ps1` role fix: the owner restored the 2026-11-30 snapshot;
health answered `database: ok`; spots returned five low-confidence cells (FSI 86, 85, 82, 80, 77) under a red area sea
state; the page showed the danger and trial warnings.

Verified on 2026-11-30 in the `feature/local-demo` worktree: daily ingest returned `partial` because chlorophyll had no recent data; the snapshot restored via `pelago_ingest`; API and browser showed five low-confidence Chonburi spots; the ZIP passed integrity and forbidden-path checks. Full clean-copy startup and operation with network disabled remain unverified.
