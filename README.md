# Pelago Asia

Pelago Asia is a Thai-language web prototype for a platform that tells small-scale fishers, every morning, **where fish
are likely to be, whether the sea is safe, and what the trip will cost in fuel**, using public satellite data. The
long-term goal is a service that works across Asia and reaches fishers through the chat app they already use (LINE,
Zalo, WhatsApp, Messenger, Telegram, Viber). It is being built for a hackathon (CodeAegis 2026); the current work
focus is **backend and AI**.

> **Status: front-end prototype.** This repository is a static web demo of the interface and the idea. It has no
> backend, no database, no chat integration, no legal/no-go zone filtering and no AI model. Spot positions, starting
> FSI values and the catch-journal rows are **demo data**, and the UI says so. It must not be used to decide where or
> whether to go to sea.

## What is in the prototype

- A satellite globe (NASA GIBS and Esri imagery) with drill-down: country → province → fishing spot, and layer toggles.
- A fish-suitability index (**FSI**, 0–100) per demo spot, computed in the browser from live NOAA ocean data (sea
  surface temperature, chlorophyll, depth) plus the moon phase. Starting weights are untuned.
- Twelve workspace screens: survey map, trip route, sea conditions and 7-day outlook, fuel cost calculator, catch
  journal, fish ID (mock-up), satellite data status, go / don't go, fish price at the landing, bloom warning (explainer),
  my pins, SOS (shows and copies coordinates only).
- Honest labelling: confidence labels, "trial" wording, and a data screen that shows which sources are really connected
  (for example the official weather agency feed is not).

## Documentation

| File | What it is |
| --- | --- |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Target system (from the team's three reference documents) and how this prototype maps to it, with a gap analysis |
| [`TASK.md`](TASK.md) | Current status, backlog, open questions, review log |
| [`AGENTS.md`](AGENTS.md) | Rules for every AI agent and human working here: roles, remotes, conventions, how to verify, how to report |
| [`CLAUDE.md`](CLAUDE.md), [`CURSOR.md`](CURSOR.md), [`docs/CODEX.md`](docs/CODEX.md) | Tool-specific notes that build on `AGENTS.md` |
| [`PRD.md`](PRD.md), [`API.md`](API.md) | Product requirements; external interfaces |
| [`docs/SPEC.md`](docs/SPEC.md) | Work specification for the Claude seats |
| [`PROGRESS.md`](PROGRESS.md) | Append-only work log |
| [`LOCAL_DEMO.md`](LOCAL_DEMO.md) | Run the API, PostGIS and the page on one Windows machine from a clean copy, with a frozen data day |
| [`docs/DEMO.md`](docs/DEMO.md) | Demo script and run sheet for 2026-12-06: what is on screen, built and not built, words to use, failure playbook |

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

There is no build step and no dependencies. Serve the folder with any static server (ES modules need `http://`,
not `file://`):

```
python -m http.server 8000
```

Then open <http://localhost:8000>. Vercel deploys the folder as-is (`vercel.json`).

## Repository layout

| Path | Holds |
| --- | --- |
| root | the project documents, `LOCAL_DEMO.md`, the static page (`index.html`, `styles.css`) and deploy settings |
| `src/` | front end (ES modules, no build) |
| `backend/` | ingest, masks, FSI, pick, API, daily job; its notes are in `backend/README.md` and `backend/docs/` |
| `tools/` | API mock and the Windows local demo kit |
| `docs/` | demo run sheet, picks review, specifications, tool notes and planning drafts |

## Project structure

```
index.html            Page skeleton (header, sidebar, map overlays, #view container). IDs are used by the JS.
styles.css            All styles, in sections (tokens, header, sidebar, map overlays, workspace views, phone layout).
src/
  main.js             Entry point: exposes the functions used by inline onclick/oninput, then starts the app.
  config.js           External endpoints (NASA GIBS, Esri, NOAA ERDDAP, Open-Meteo), the backend API base URL (empty by
                      default), tile layers, FSI weights, and the Thai labels tied to open decisions.
  state.js            Shared mutable state: selection (country/province/spot), camera, layers, per-frame state.
  navigation.js       go() / drill-down: selection -> camera target -> re-render.
  utils.js            Small helpers ($, number formatting, DEG).
  data/
    geography.js      Coastline polygons, Thailand outline, labels, star field (static, pure data).
    spots.js          DEMO countries -> provinces -> spots with FSI, plus the flat ALL_SPOTS list.
  services/           Data access. Replace these to plug in a backend or AI service.
    marine-data.js    Per-spot NOAA data + moon phase -> FSI v1 (fetchSpotSignal, computeFsi).
    api.js            Backend API client: GET /v1/areas/{area_id}/spots, response validation, adapter to the spot shape.
    area-spots.js     State of the Chonburi area (demo / loading / ok / empty / error / fallback) and applying it to the tree.
    weather.js        7-day wave/wind forecast from Open-Meteo.
    source-status.js  Connection status of each live source (shown on the data screen).
    device.js         localStorage lists, GPS, speech.
  map/                The canvas globe.
    canvas.js         Canvas, 2D context, viewport size.
    projection.js     Orthographic projection and horizon-clipped polygons.
    tiles.js          Tile cache and raster layer drawing.
    camera.js         Camera target per drill level, zoom.
    globe.js          The render loop (camera easing, layers, markers).
    input.js          Pointer drag, wheel zoom, hover and click on markers.
  ui/                 DOM rendering.
    sidebar.js        Sidebar, headline, breadcrumb, layer toggles (renderSelection).
    popup.js          Floating info card and live-data prefetch.
    landing-ai.js     "AI: landed seafood" panel (only with a backend API); client in services/landing-api.js, check: node tools/api-mock/check-landing.mjs.
    area-text.js      Thai wording for the backend-driven area: no-spots reasons, the single confidence value, data age.
    overview.js       Date chip and time-of-day strip.
    layout.js         Workspace shell, page header, static tile map.
    views.js          The workspace screens (route, sea, fuel, log, fish, data, go, price, bloom, pins, sos).
    workspace.js      show() screen switching, nav bars, and the actions behind view buttons.
tools/api-mock/       Stand-in for the backend API (Python stdlib, ILLUSTRATIVE data only, loopback only). Not deployed.

For a frozen local API snapshot, add `?date=YYYY-MM-DD` alongside an explicit loopback `api=` URL. The date is used only for `localhost`, `127.0.0.1` or `[::1]`; other API configurations keep their existing request behavior. Check it with `node tools/api-mock/check-local-date.mjs`.
AI/                   Landing estimate model: README, notebooks, train.py; Data/ is local only (AI/README.md).
backend/landing/      Reader, features and model used by both training and serving; model.json is local only.
```

### Backend API (optional)

Set `API_BASE_URL` in `src/config.js` to the service origin (https; plain http only for localhost). With it **empty,
the page behaves exactly as the browser-only demo**. With it set, the Chonburi province (`th-chonburi-coast`, boat class
`small`) shows the API's spots instead of the demo spots (`src/services/api.js`, `src/services/area-spots.js`):

- A `200` is never a reason to use the demo. `status` other than `ok` shows the Thai reason and no spots; a body that
  does not match the contract shows "cannot read" and no spots.
- Only a network error, a timeout or a 5xx falls back to the in-browser demo, labelled "demo, not filtered, not a
  recommendation" (`DEMO_FALLBACK_LABEL`), because that path has no legal, land or sea-state filter. Other 4xx/3xx show
  "cannot read" and no spots.
- One confidence value (the API's) in the popup and the sidebar; the fallback shows "demo". Without an API URL the two
  old in-browser rules are unchanged.
- Spots with `legal_status: incomplete` carry `LEGAL_INCOMPLETE_LABEL` (open question 3, one line in `src/config.js`).
- **Deployed frozen-day demo:** set two lines in `src/config.js`: `API_BASE_URL_DEFAULT` (the https origin) and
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
  `src/ui/strings-th.js`; it has NOT yet been read by a native speaker who knows fishing.
- Try it locally: `python tools/api-mock/server.py --scenario ok`, then set `API_BASE_URL = 'http://127.0.0.1:8010'`
  (do not commit that edit). The mock's data is ILLUSTRATIVE; never present it as real.
- Check decision D9 without a browser: `node tools/api-mock/check-d9.mjs` (stubbed `fetch`, one line per case, exits 1 on
  the first violation).

### Conventions

- The HTML built in `src/ui/*` uses inline `onclick`/`onchange`/`oninput` attributes. Every function they call must be
  listed in the `Object.assign(window, {...})` block in `src/main.js`.
- Data is demo-only and labelled as such in the UI. Keep the `DEMO DATA` / `UNVERIFIED` comments when editing.
- Where to plug in a backend: `src/data/spots.js` (spot list and FSI), `src/services/marine-data.js`
  (`fetchSpotSignal`) and `src/services/weather.js` (`loadWeekForecast`).
- This is a public repository: no API keys, tokens, `.env` files or personal data, ever. A future backend keeps its keys
  in environment variables on the server.

## Data sources and attribution

The prototype uses these public, key-less services directly from the browser. Their terms apply to anyone who runs or
deploys it.

| Use | Source | Note |
| --- | --- | --- |
| Globe imagery | NASA GIBS (Blue Marble; chlorophyll, sea-surface-temperature and true-colour layers) | some layer ids are marked UNVERIFIED in `src/config.js` |
| Close-up imagery | Esri World Imagery (Esri, Maxar, Earthstar Geographics) | reference imagery, not live |
| Sea-surface temperature, chlorophyll, depth | NOAA CoastWatch ERDDAP (MUR SST, VIIRS chlorophyll, ETOPO 2022) | |
| Waves, wind | Open-Meteo Marine and Forecast | **free for non-commercial use only**; a commercial service needs another source |

Satellite-derived spots are estimates, not legal boundaries, and do not replace official announcements. See
`ARCHITECTURE.md` (A5, A7) for the safety rules and the licence notes for the full target system.
