# Pelago Local Demo

This workflow runs the Pelago API, PostGIS and static web page on one Windows machine. The demo binds to loopback and does not publish a service. The page still needs internet access for its map tiles. Frozen recommendations are labelled as a trial and are not fishing or safety advice.

## Prerequisites

- Windows PowerShell 7 (`pwsh`)
- Python 3.11 or newer
- Docker Desktop
- A clean project checkout with the backend requirements installed in `backend/.venv`

To prepare the backend environment:

1. `python -m venv backend/.venv`
2. `backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt`

## Start from an existing frozen snapshot (offline data path)

Open three PowerShell terminals at the project root:

1. Start the database: `pwsh -File tools/local-demo/start-db.ps1`
2. Initialize schema, area and roles: `pwsh -File tools/local-demo/init-db.ps1 -RecreatePostgisExtension`. Use this switch only with an empty, disposable database. It may run `DROP EXTENSION postgis_topology RESTRICT` and `DROP EXTENSION postgis RESTRICT`; it uses `RESTRICT` only and never uses `CASCADE`.
3. Restore the selected snapshot into empty run tables: `pwsh -File tools/local-demo/load-frozen.ps1 -Date YYYY-MM-DD`
4. In terminal two, start the API: `pwsh -File tools/local-demo/start-api.ps1`
5. In terminal three, serve the web page: `pwsh -File tools/local-demo/serve-web.ps1 [-Date YYYY-MM-DD]`. With one frozen Chonburi snapshot, the script prints the URL with that snapshot's date. If there are multiple snapshots, pass `-Date` to select one.
6. Open the URL printed by `serve-web.ps1`. If no frozen snapshot is found, the script prints the URL without a date and says the page will ask the API for today's data. An explicit `-Date` must be a valid `YYYY-MM-DD` date. The page's date override is honored only with an explicit loopback API URL; invalid or repeated URL `date` values produce an API error and never trigger demo fallback.
7. Stop the API with `pwsh -File tools/local-demo/stop-api.ps1`; press Ctrl+C in the web-server terminal, then run `pwsh -File tools/local-demo/cleanup-web.ps1` to remove any interrupted-run staging directory. The cleanup script refuses while port 9000 is occupied. Stop the disposable database with `docker stop pelago-local-demo-postgis` after the demo.

## Restart / rehearsal after stopping PostGIS

The database starts with Docker's `--rm` option. After `docker stop pelago-local-demo-postgis`, the container and its data are gone. For the next rehearsal, when no container with that name exists, remove only the stale local credential files before starting a new empty database:

```powershell
Remove-Item -LiteralPath tools/local-demo/.local/postgres.env -ErrorAction SilentlyContinue
Remove-Item -LiteralPath tools/local-demo/.local/database.env -ErrorAction SilentlyContinue
pwsh -File tools/local-demo/start-db.ps1
pwsh -File tools/local-demo/init-db.ps1 -RecreatePostgisExtension
pwsh -File tools/local-demo/load-frozen.ps1 -Date YYYY-MM-DD
```

Use the date of the frozen snapshot. The restore loads it into the new empty database; it does not recover the rows from the stopped container.

After loading, `serve-web.ps1` selects the only frozen Chonburi snapshot automatically. If the package contains more than one, pass the same date used with `load-frozen.ps1` via `serve-web.ps1 -Date YYYY-MM-DD`.

The API uses the read-only database role. Runtime credentials live only in ignored `tools/local-demo/.local/`; never copy them into logs, archives or chat. A failed health check should be treated as no recommendation, not replaced with demo spots.

The web launcher works from both a Git checkout and an unzipped package. It stages only `index.html`, `styles.css` and files under `src/`; the archive path does not require Git metadata.

Some PostGIS images preinstall extensions in `public`, while the Pelago schema expects `extensions.geometry`. If initialization reports that mismatch, stop and review the initializer's `-RecreatePostgisExtension` mode; it can only reset empty extension tables with `RESTRICT`, and requires explicit approval for that disposable database.

The package is a local trial only: no user accounts, chat delivery, deployment or accuracy validation are included. Map tiles still require internet access.

## Create a frozen snapshot (maintainer workflow)

A fresh checkout has no real recommendations. Generating them needs a real ingest and external datasets. Review `backend/config/areas/th-chonburi-coast.json` and the source licence notes in `backend/README.md`; the owner must separately approve each live NOAA, Open-Meteo or Marine Regions request.

After that approval and successful initialization:

1. `pwsh -File tools/local-demo/run-day.ps1 -Date YYYY-MM-DD -AllowEezDownload` (the switch allows an EEZ download; it does not replace the owner's approval).
2. Review the job outcome and selected date.
3. `pwsh -File tools/local-demo/freeze.ps1 -Date YYYY-MM-DD`.
4. Validate offline restore and API response on an empty disposable database.
5. Create a package with `pwsh -File tools/local-demo/package.ps1 -Date YYYY-MM-DD`.

`freeze.ps1` refuses multiple areas/dates and missing output stages. The sidecar records the data hash and a source-attribution reminder. Source terms and commercial-use permissions remain unverified until a maintainer checks the providers' current terms. Never include raw upstream responses.

`run-day.ps1` may complete with status `partial` when a configured source has no recent data. The API reports source freshness and confidence reasons; keep those warnings visible. The 2026-11-30 local validation snapshot has no recent chlorophyll data, so all five returned spots have low confidence. It is suitable only for a clearly labelled trial, not a complete-input example or fishing/safety guidance.

## When NOAA or another source is unavailable

Do not describe a failed or incomplete ingest as live data. Use a previously validated frozen snapshot and display its date. If no snapshot exists, the local demo has no real recommendations; do not create synthetic rows that appear real.

## Later: deploy

Deployment is out of scope for this local package. See the deployment notes in `README.md`.
