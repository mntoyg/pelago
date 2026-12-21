# Pelago Asia

Pelago Asia is a Thai-language prototype, built for the CodeAegis 2026 hackathon, of a platform that tells small-scale
fishers each morning where fish are likely to be, whether the sea is safe and what the trip will cost in fuel, using
public satellite data. The long-term goal is a service across Asia that reaches fishers in the chat app they already use
(LINE, Zalo, WhatsApp, Messenger, Telegram, Viber). Current work is on the backend and AI.

> Status: prototype. The page runs on its own as a browser demo, and `backend/` holds an ingest, masking, FSI and API
> pipeline for one area that the page can read when `API_BASE_URL` is set. There is no chat integration, the legal and
> no-go layers are incomplete, and the fish ID screen is a mock-up. In the browser demo, spot positions, starting FSI
> values and catch-journal rows are demo data, and the UI says so. Do not use it to decide where or whether to go to sea.

## Pelago Sea Check: a Jira panel on Atlassian Forge (Codegeist 2026)

A second, separate piece of this repository is [`forge-app/`](forge-app/README.md): a Jira issue panel that checks the wave and wind
forecast for the day and the place of a trip, next to the work item that plans the trip. The demo below uses a place that is **not**
in the list of 15 preset coasts: the person types a latitude and a longitude. Each step stays on screen for 6 to 10 seconds.

<p align="center">
  <video src="forge-app/media/sea-check-demo.mp4" poster="forge-app/media/sea-check-demo-poster.png" controls muted width="100%"></video>
</p>

<p align="center"><a href="forge-app/media/sea-check-demo.mp4"><b>Watch the demo video</b></a> (about 1 minute, MP4, no sound; captions are in the picture)</p>

*Demo, recorded on 2026-12-21 in Chrome on a Jira Cloud demo site with the production version of the app (live Open-Meteo data, so the numbers change from day to day):*

1. Open a Jira work item that plans a trip. The Pelago Sea Check button is in the toolbar under the title; its panel opens further down the page.
2. The panel starts on a preset coast and the day of the trip.
3. Choose **Other point** to check a place that is not in the list. The panel asks for a latitude and a longitude.
4. A number that cannot be a position (for example latitude 999) shows a red hint that says why; a latitude must be between -90 and 90 and a longitude between -180 and 180.
5. Type a valid point, here latitude 9.5 and longitude 99.9. The hint disappears.
6. **Check the sea** reads the highest wave and the highest wind of that day at that point and shows one of: do not plan to go, caution, no forecast warning (sea state unknown) or no usable forecast. In the demo: wave 0.5 m, wind 21.9 km/h, so **Caution** (limits: caution from 1.0 m or 20 km/h, stop from 1.5 m or 30 km/h). **Post the result to this issue** would add the result as a comment (not pressed in the demo).

It is a prototype forecast warning, not a safety decision, and it never shows a trip as "safe". The app stores nothing; it sends only the point
and the day to Open-Meteo (CC BY 4.0). How it meets the Forge requirements, how to install it and its privacy policy are in
[`forge-app/README.md`](forge-app/README.md).

## What is in the prototype

- A satellite globe (NASA GIBS and Esri imagery) with layer toggles and drill-down from country to province to
  fishing spot.
- A fish-suitability index (FSI, 0 to 100) per demo spot, computed in the browser from live NOAA ocean data (sea
  surface temperature, chlorophyll, depth) plus the moon phase. Starting weights are untuned.
- Twelve workspace screens: survey map, trip route, sea conditions and 7-day outlook, fuel cost calculator, catch
  journal, fish ID (mock-up), satellite data status, go / don't go, fish price at the landing, bloom warning (explainer),
  my pins, SOS (shows and copies coordinates only).
- Labels that say what is real: confidence labels, "trial" wording, and a data screen that shows which sources are really connected
  (for example the official weather agency feed is not).

## Documentation

| File | What it is |
| --- | --- |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Target system (from the team's three reference documents) and how this prototype maps to it, with a gap analysis |
| [`TASK.md`](TASK.md) | Current status, backlog, open questions, review log |
| [`AGENTS.md`](AGENTS.md) | Rules for every AI agent and human working here: roles, remotes, conventions, how to verify, how to report |
| [`CLAUDE.md`](CLAUDE.md), [`CODEX.md`](CODEX.md), [`CURSOR.md`](CURSOR.md) | Notes for each AI tool, on top of `AGENTS.md` |
| [`PRD.md`](PRD.md), [`API.md`](API.md) | Product requirements; external interfaces |
| [`SPEC.md`](SPEC.md) | Work specification of 2026-11-30 for the Claude seats |
| [`PROGRESS.md`](PROGRESS.md) | Append-only work log |

## Where the product intent comes from

Three team documents (Thai) define the target. They are not stored in this repository; `ARCHITECTURE.md` summarises them
and cites the page numbers.

| Document | Date |
| --- | --- |
| *Build guide: satellite-based fishing-ground platform for all of Asia* (คู่มือสร้างแพลตฟอร์มหาแหล่งปลาด้วยดาวเทียมสำหรับทั่วเอเชีย) | 2026-11-21 |
| *Function specification for developers* (สเปกฟังก์ชันสำหรับพัฒนา แพลตฟอร์มหาแหล่งปลาทั่วเอเชีย) | 2026-11-24 |
| *Satellite and geospatial data sources for the prototype* (แหล่งข้อมูลดาวเทียมและภูมิสารสนเทศสำหรับต้นแบบ) | 2026-11-25 |

In short: 14 core functions (sign-up, daily data ingest, safety and no-go filter, FSI, morning recommendations, 7-day
outlook, route and fuel, tides, pins, catch log, fish ID, web map, mangrove monitoring, admin dashboard) plus extras
(go / don't go, fish prices, bloom warning, voice, SOS, many chat apps, many languages), delivered in five phases with
quality gates: Thailand first, then one country at a time. Four principles run through all of it: safety before
accuracy; never claim accuracy that has not been measured; usable with low literacy and weak internet; a fisher's data
belongs to the fisher.

## Run it

The page has no build step. Serve `frontend/` with any static server (ES modules need `http://`, not `file://`):

```
cd frontend
python -m http.server 8000
```

Then open <http://localhost:8000>. If the static site is deployed from this repository, the host's root directory must
be `frontend/`, where `vercel.json` and `.vercelignore` now live.

## Repository layout

| Path | Holds | Deployed |
| --- | --- | --- |
| root | the project documents (`README.md`, `AGENTS.md`, `TASK.md`, ...) and `render.yaml` | no |
| `frontend/` | the static page (ES modules, no build), its Playwright test, its generator and its host settings | yes: static host, Root Directory `frontend/` |
| `backend/` | ingest, masks, FSI, pick, API and daily job; notes in `backend/README.md` | yes: API host, `rootDir: backend` in `render.yaml` |
| `ai/` | landing estimate model: training script, notebooks, `ai/README.md`; `ai/Data/` is local only | no |
| `tests/frontend/` | the `check-*.mjs` node checks of the page (run from the repository root) | no |
| `tools/mock-api/` | stand-in for the backend API, ILLUSTRATIVE data only | no |
| `tools/local-demo/` | the Windows local demo kit (scripts and their Python tests) | no |

`frontend/` and `backend/` keep these names because the host settings point at them. Anything else may be renamed.

## Front end (`frontend/`)

Everything that belongs only to the page lives in `frontend/`, so the repository root matches the other top-level
folders (`backend/`, `ai/`, `tools/`).

| Path | Holds |
| --- | --- |
| `index.html`, `styles.css`, `frontend/src/` | the page: ES modules, no build step |
| `package.json`, `package-lock.json`, `playwright.config.js`, `tests/` | the Playwright test; `@playwright/test` is the only dev dependency |
| `tools/build_asia_spots.py` | the generator for `frontend/src/data/spots.js` |
| `vercel.json`, `.vercelignore` | static host settings (for a Root Directory of `frontend/`) |
| `.cursorrules`, `.cursor/` | Cursor rules for the UI |

- Install the test dependency: `cd frontend`, then `npm install`. Playwright also needs a browser
  (`npx playwright install chromium`).
- Run the test: `npm run test:i18n` in `frontend/`. It starts `python -m http.server 8771` and checks every screen in
  English mode for Thai letters.
- Run the node checks from the repository root: `node tests/frontend/check-d9.mjs` and the others in the table below.
- Regenerate the spot list: `python frontend/tools/build_asia_spots.py` rewrites `frontend/src/data/spots.js`.

## Project structure

```
frontend/index.html   Page skeleton (header, sidebar, map overlays, #view container). IDs are used by the JS.
frontend/styles.css   All styles, in sections (tokens, header, sidebar, map overlays, workspace views, phone layout).
frontend/src/
  main.js             Entry point: exposes the functions used by inline onclick/oninput, then starts the app.
  config.js           External endpoints (NASA GIBS, Esri, NOAA ERDDAP, Open-Meteo), the backend API base URL (empty by
                      default), tile layers, FSI weights, and the Thai labels tied to open decisions.
  state.js            Shared mutable state: selection (country/province/spot), camera, layers, per-frame state.
  navigation.js       go() / drill-down: selection -> camera target -> re-render.
  utils.js            Small helpers ($, number formatting, DEG).
  data/
    geography.js      Static map geometry: [lon, lat] polygons and labels (pure data).
    spots.js          DEMO countries -> provinces -> spots with FSI, plus the flat ALL_SPOTS list.
  services/           Data access. Replace these to plug in a backend or AI service.
    marine-data.js    Per-spot NOAA data + moon phase -> FSI v1 (fetchSpotSignal, computeFsi).
    api.js            Backend API client: GET /v1/areas/{area_id}/spots, response validation, adapter to the spot shape.
    area-spots.js     State of the Chonburi area (demo / loading / ok / empty / error / fallback) and applying it to the tree.
    weather.js        7-day wave/wind forecast from Open-Meteo.
    source-status.js  Connection status of each live source (shown on the data screen).
    device.js         localStorage lists, GPS, speech.
  map/                The flat 2D map (Web Mercator).
    canvas.js         Canvas, 2D context, viewport size.
    projection.js     Flat Web Mercator projection.
    tiles.js          Tile cache; NASA GIBS and Esri layers drawn as flat Web Mercator rectangles.
    camera.js         Camera target per drill level, zoom.
    globe.js          The render loop (camera easing, tiles, spot dots).
    input.js          Pointer drag, wheel zoom, hover and click on markers.
  ui/                 DOM rendering.
    sidebar.js        Sidebar, headline, breadcrumb, layer toggles (renderSelection).
    popup.js          Floating info card and live-data prefetch.
    i18n.js           Language switch (English and Thai).
    i18n-en.js        English copy; it must contain no Thai letters (frontend/tests/en-no-thai.spec.js).
    i18n-th.js        Thai copy, with the same keys as i18n-en.js.
    landing-ai.js     "AI: landed seafood" panel with its question box (only with a backend API); client in services/landing-api.js, checks: node tests/frontend/check-landing.mjs and check-ask.mjs.
    area-text.js      Thai wording for the backend-driven area: no-spots reasons, the single confidence value, data age.
    overview.js       Date chip and time-of-day strip.
    layout.js         Workspace shell, page header, static tile map.
    views.js          The workspace screens (route, sea, fuel, log, fish, data, go, price, bloom, pins, sos).
    workspace.js      show() screen switching, nav bars, and the actions behind view buttons.
frontend/tests/       Playwright test: English mode shows no Thai letters on any screen.
frontend/tools/       build_asia_spots.py writes frontend/src/data/spots.js.
tools/mock-api/       Stand-in for the backend API (Python stdlib, ILLUSTRATIVE data only, loopback only). Not deployed.
tests/frontend/       Node checks of the page (check-*.mjs), run from the repository root: node tests/frontend/<name>.mjs.

For a frozen local API snapshot, add `?date=YYYY-MM-DD` alongside an explicit loopback `api=` URL. The date is used only for `localhost`, `127.0.0.1` or `[::1]`; other API configurations keep their existing request behavior. Check it with `node tests/frontend/check-local-date.mjs`.
ai/                   Landing estimate model: README, notebooks, train.py; Data/ is local only (ai/README.md).
backend/landing/      Reader, features and model used by both training and serving; model.json is local only.
```

### Backend API (optional)

Set `API_BASE_URL` in `frontend/src/config.js` to the service origin (https; plain http only for localhost). With it empty,
the page behaves exactly as the browser-only demo. With it set, the Chonburi province (`th-chonburi-coast`, boat class
`small`) shows the API's spots instead of the demo spots (`frontend/src/services/api.js`, `frontend/src/services/area-spots.js`):

- A `200` is never a reason to use the demo. `status` other than `ok` shows the Thai reason and no spots; a body that
  does not match the contract shows "cannot read" and no spots.
- Only a network error, a timeout or a 5xx falls back to the in-browser demo, labelled "demo, not filtered, not a
  recommendation" (`DEMO_FALLBACK_LABEL`), because that path has no legal, land or sea-state filter. Other 4xx/3xx show
  "cannot read" and no spots.
- One confidence value (the API's) in the popup and the sidebar; the fallback shows "demo". Without an API URL the two
  old in-browser rules are unchanged.
- Spots with `legal_status: incomplete` carry `LEGAL_INCOMPLETE_LABEL` (open question 3, one line in `frontend/src/config.js`).
- For a deployed frozen-day demo, set two lines in `frontend/src/config.js`: `API_BASE_URL_DEFAULT` (the https origin) and
  `API_FROZEN_DATE_DEFAULT` (the day, `YYYY-MM-DD`). The page then asks the API for that day, the header shows the date
  of the data, and the area screen says it is a frozen run, not today's forecast. An invalid date shows an error (never
  today's data, never the demo); an answer for another day is refused. Both lines are empty in the repository, and the
  address bar cannot set the date for a non-loopback API.
- The first request to a committed https API may wait `API_FIRST_WAIT_MS` (60 s, a proposed value: a sleeping free host,
  UNVERIFIED) with a loading message; later requests and loopback URLs keep `API_TIMEOUT_MS`. There are no retries.
- Point the page at a local API without editing any file: open `http://localhost:8000/?api=http://127.0.0.1:8010`
  (any port). Only `http` on a loopback host is accepted from the address bar, so a link cannot send the page to
  someone else's server; with no `api` parameter nothing changes. A launcher script can build this URL.
- The Thai wording added for the local UI (banners, "how to read this", the one-sentence reason) is all in
  `frontend/src/ui/strings-th.js`; it has NOT yet been read by a native speaker who knows fishing.
- Try it locally: `python tools/mock-api/server.py --scenario ok`, then set `API_BASE_URL = 'http://127.0.0.1:8010'`
  (do not commit that edit). The mock's data is ILLUSTRATIVE; never present it as real.
- Check decision D9 without a browser: `node tests/frontend/check-d9.mjs` (stubbed `fetch`, one line per case, exits 1 on
  the first violation).
- Check the map screen when the API cannot be reached: `node tests/frontend/check-api-down.mjs` (the D9 sample spots sit
  under an "area sea state unknown" box and the sample label, in both languages).

### Conventions

- The HTML built in `frontend/src/ui/*` uses inline `onclick`/`onchange`/`oninput` attributes. Every function they call must be
  listed in the `Object.assign(window, {...})` block in `frontend/src/main.js`.
- Data is demo-only and labelled as such in the UI. Keep the `DEMO DATA` / `UNVERIFIED` comments when editing.
- Where to plug in a backend: `frontend/src/data/spots.js` (spot list and FSI), `frontend/src/services/marine-data.js`
  (`fetchSpotSignal`) and `frontend/src/services/weather.js` (`loadWeekForecast`).
- This is a public repository: no API keys, tokens, `.env` files or personal data, ever. A future backend keeps its keys
  in environment variables on the server.

## Local demo (Windows)

This runs the API, PostGIS and the page on one Windows machine, bound to loopback. The page still needs internet access for its map tiles. Frozen recommendations are labelled as a trial and are not fishing or safety advice.

### Prerequisites

- Windows PowerShell 7 (`pwsh`)
- Python 3.11 or newer
- Docker Desktop
- A clean project checkout with the backend requirements installed in `backend/.venv`

To prepare the backend environment:

1. `python -m venv backend/.venv`
2. `backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt`

### Start from an existing frozen snapshot (offline data path)

Open three PowerShell terminals at the project root:

1. Start the database: `pwsh -File tools/local-demo/start-db.ps1`
2. Initialize schema, area and roles: `pwsh -File tools/local-demo/init-db.ps1 -RecreatePostgisExtension`. Use this switch only with an empty, disposable database. It may run `DROP EXTENSION postgis_topology RESTRICT` and `DROP EXTENSION postgis RESTRICT`; it uses `RESTRICT` only and never uses `CASCADE`.
3. Restore the selected snapshot into empty run tables: `pwsh -File tools/local-demo/load-frozen.ps1 -Date YYYY-MM-DD`
4. In terminal two, start the API: `pwsh -File tools/local-demo/start-api.ps1`
5. In terminal three, serve the web page: `pwsh -File tools/local-demo/serve-web.ps1 [-Date YYYY-MM-DD]`. With one frozen Chonburi snapshot, the script prints the URL with that snapshot's date. If there are multiple snapshots, pass `-Date` to select one.
6. Open the URL printed by `serve-web.ps1`. If no frozen snapshot is found, the script prints the URL without a date and says the page will ask the API for today's data. An explicit `-Date` must be a valid `YYYY-MM-DD` date. The page's date override is honored only with an explicit loopback API URL; invalid or repeated URL `date` values produce an API error and never trigger demo fallback.
7. Stop the API with `pwsh -File tools/local-demo/stop-api.ps1`; press Ctrl+C in the web-server terminal, then run `pwsh -File tools/local-demo/cleanup-web.ps1` to remove any interrupted-run staging directory. The cleanup script refuses while port 9000 is occupied. Stop the disposable database with `docker stop pelago-local-demo-postgis` after the demo.

### Restart / rehearsal after stopping PostGIS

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

The web launcher works from both a Git checkout and an unzipped package. It stages only `frontend/index.html`, `frontend/styles.css` and files under `frontend/src/`, and serves them with `index.html` at the web root; the archive path does not require Git metadata.

Some PostGIS images preinstall extensions in `public`, while the Pelago schema expects `extensions.geometry`. If initialization reports that mismatch, stop and review the initializer's `-RecreatePostgisExtension` mode; it can only reset empty extension tables with `RESTRICT`, and requires explicit approval for that disposable database.

The package is a local trial only: no user accounts, chat delivery, deployment or accuracy validation are included. Map tiles still require internet access.

### Create a frozen snapshot (maintainer workflow)

A fresh checkout has no real recommendations. Generating them needs a real ingest and external datasets. Review `backend/config/areas/th-chonburi-coast.json` and the source licence notes in `backend/README.md`; the owner must separately approve each live NOAA, Open-Meteo or Marine Regions request.

After that approval and successful initialization:

1. `pwsh -File tools/local-demo/run-day.ps1 -Date YYYY-MM-DD -AllowEezDownload` (the switch allows an EEZ download; it does not replace the owner's approval).
2. Review the job outcome and selected date.
3. `pwsh -File tools/local-demo/freeze.ps1 -Date YYYY-MM-DD`.
4. Validate offline restore and API response on an empty disposable database.
5. Create a package with `pwsh -File tools/local-demo/package.ps1 -Date YYYY-MM-DD`.

`freeze.ps1` refuses multiple areas/dates and missing output stages. The sidecar records the data hash and a source-attribution reminder. Source terms and commercial-use permissions remain unverified until a maintainer checks the providers' current terms. Never include raw upstream responses.

`run-day.ps1` may complete with status `partial` when a configured source has no recent data. The API reports source freshness and confidence reasons; keep those warnings visible. The 2026-11-30 local validation snapshot has no recent chlorophyll data, so all five returned spots have low confidence. It is suitable only for a clearly labelled trial, not a complete-input example or fishing/safety guidance.

### When a data source is unavailable

Do not describe a failed or incomplete ingest as live data. Use a previously validated frozen snapshot and display its date. If no snapshot exists, the local demo has no real recommendations; do not create synthetic rows that appear real.

## API mock and front-end checks

`tools/mock-api/` is a stand-in for the backend ([`backend/API_CONTRACT.md`](backend/API_CONTRACT.md) section 4) that
needs only the Python standard library. Everything it returns is ILLUSTRATIVE: not real data, model output or advice.
It listens on loopback only and is listed in `.vercelignore`; never point a public page at it.

```
python tools/mock-api/server.py --list
python tools/mock-api/server.py --scenario ok --port 8010
```

To use it in a browser, set `API_BASE_URL = 'http://127.0.0.1:8010'` in `frontend/src/config.js` (do not commit that edit) and
serve `frontend/` with `python -m http.server 8000`. Scenarios cover 200 ok, 200 empty for each `status`, 304, 4xx, 500/503,
malformed bodies, a dropped connection and a slow answer. `GET /__requests` lists the last requests the mock saw.

From the repository root, run a check with `node tests/frontend/<name>.mjs`. It needs no network and no `npm install` (Node 22 or newer):

| Script | What it checks |
| --- | --- |
| `check-d9.mjs` | only a network error, timeout or 5xx falls back to the labelled demo; exits 1 on the first violation |
| `check-local-date.mjs` | `?date=` is sent only with a loopback `api=` URL; a bad date is an error, never today |
| `check-data-date.mjs` | the header date chip shows the date of the data only for a loopback `api=` and an `ok` answer |
| `check-frozen-demo.mjs` | the public frozen-day demo rules and the single long first wait |
| `check-reason-sentence.mjs` | the spot sentence says when chlorophyll is missing |
| `check-confidence-reasons.mjs` | an unknown confidence reason is ignored |
| `check-landing.mjs` | the landing estimate client turns each server answer into the right on-screen state |
| `check-ask.mjs` | the question box in the AI panel: each reply status, text-only rendering, English names, no double submit |
| `check-frozen-rows.mjs` | a frozen run never calls the area's points "live" and never tags a coast "latest" |
| `check-area-scope.mjs` | another selected place says its sea is unknown, and the plan screens name the area they are about |
| `check-admin-status.mjs` | the data-health screen never shows the chlorophyll map image as live or dated; it says its status is not checked |
| `check-user-input.mjs` | text typed on the price and pin screens is shown as text (no HTML), broken stored lists do not crash a screen, and the four fuel boxes never hold a negative or enormous number |
| `check-zero-size.mjs` | a hidden or 0 x 0 map does not break the render loop, and a sized map draws only finite numbers |

## Data sources and attribution

The prototype uses these public, key-less services directly from the browser. Their terms apply to anyone who runs or
deploys it.

| Use | Source | Note |
| --- | --- | --- |
| Globe imagery | NASA GIBS (Blue Marble; chlorophyll, sea-surface-temperature and true-colour layers) | some layer ids are marked UNVERIFIED in `frontend/src/config.js` |
| Close-up imagery | Esri World Imagery (Esri, Maxar, Earthstar Geographics) | reference imagery, not live |
| Sea-surface temperature, chlorophyll, depth | NOAA CoastWatch ERDDAP (MUR SST, VIIRS chlorophyll, ETOPO 2022) | |
| Waves, wind | Open-Meteo Marine and Forecast | **free for non-commercial use only**; a commercial service needs another source |

Satellite-derived spots are estimates, not legal boundaries, and do not replace official announcements. See
`ARCHITECTURE.md` (A5, A7) for the safety rules and the licence notes for the full target system.
