# Pelago Asia

> ### Codegeist 2026 judges: start here
>
> This repository holds two things. **The submission is Pelago Sea Check**, a Jira app built on Atlassian Forge (folder [`forge-app/`](forge-app/README.md)).
> Everything else is [Pelago Asia](#pelago-asia-the-web-prototype), our earlier web prototype.
>
> 1. **[Install Pelago Sea Check on your Jira site][install]** (production version, Jira Cloud; you must be a site administrator; no account, key or setup needed).
> 2. Open any Jira work item and press **Pelago Sea Check** in the toolbar under the title (reload the page once if the button is missing).
> 3. Choose a coast, or **Other point** and type a latitude and longitude (for example 9.5 and 99.9), then press **Check the sea**.
>
> Not ready to install? [Watch the one-minute demo](#watch-the-demo) or read [how it meets the Forge requirements](forge-app/README.md#how-it-meets-the-technology-requirement).
> Confused about what is live and what is still in development? See [**Status at a glance**](#status-at-a-glance-what-is-open-and-what-is-in-development).
> It is a **prototype forecast warning, not a safety decision**.

## Pelago Sea Check: a Jira panel on Atlassian Forge (Codegeist 2026)

**The problem.** Small-scale fishers and coastal operators plan a trip as a task, with a date. The sea forecast lives somewhere else, so checking it is easy to skip.

**What it is.** A Jira issue panel ([`forge-app/`](forge-app/README.md)) that checks the wave and wind forecast for the day and the place of a trip, right next to the work item that plans the trip. It reads the work item's due date, asks [Open-Meteo](https://open-meteo.com) for the day's highest wave and wind at the chosen point, and shows one clear result.

### Try it yourself

1. **[Install Pelago Sea Check][install]** on a Jira Cloud site where you are an administrator (production version; no account, key or setup needed).
2. Open any work item. Press **Pelago Sea Check** in the toolbar under the title; the panel opens further down the page. If the button is missing, reload the page once.
3. Pick one of 15 preset Thai coasts, or choose **Other point** and type any latitude and longitude. Keep the day or choose another within the next 7 days.
4. Press **Check the sea**. Optionally press **Post the result to this issue** to add the result as a comment (written as you).

### Watch the demo

https://github.com/user-attachments/assets/4f04a12f-bcaf-4d57-80b3-99bf539c0d20

<p align="center">If the player above does not show, <a href="forge-app/media/sea-check-demo.mp4"><b>open the demo video file</b></a> (about 1 minute, MP4, no sound; captions are in the picture).</p>

*Recorded on 2026-12-21 in Chrome on a Jira Cloud demo site with the production version (live Open-Meteo data, so the numbers change from day to day). It checks a place that is **not** one of the 15 presets:*

1. Open a work item that plans a trip; the panel starts on a preset coast and the day of the trip.
2. Choose **Other point**. The panel asks for a latitude and a longitude.
3. A number that cannot be a position (for example latitude 999) shows a red hint that says why. Nothing is checked until the numbers are valid.
4. Type a valid point, here 9.5 and 99.9. The hint disappears.
5. **Check the sea** reads the highest wave and wind of that day: 0.5 m and 21.9 km/h, so **Caution**.

### What the result means

| Result | When | 
| --- | --- |
| **Do not plan to go** (forecast warning) | wave 1.5 m or more, or wind 30 km/h or more |
| **Caution** (forecast warning) | wave 1.0 m or more, or wind 20 km/h or more |
| **No forecast warning, sea state unknown** | below both limits. It is never shown as "safe": the app does not know the sea state of an area |
| **No usable forecast** | the weather service did not answer, the day is outside the 7-day forecast, the point is on land, or the data has a gap (a gap is never read as 0) |

It is a prototype forecast warning, **not a safety decision**; the limits are prototype values, not a safety standard. It uses one model forecast for one point (no official marine warnings, no tide, no local knowledge). We have tested it on one Jira Cloud demo site, not yet with other users, other project types or on phones.

### For the judges: how it meets the requirements

- **Forge app:** `manifest.yml` with a `jira:issuePanel` module (UI Kit) and a function module for the resolver.
- **Jira integration:** reads the work item (`GET /rest/api/3/issue/{key}`: summary and due date) and writes a comment (`POST /rest/api/3/issue/{key}/comment`), both as the signed-in user (`api.asUser().requestJira`), so Jira's own permissions apply. Scopes: `read:jira-work`, `write:jira-work`.
- **External calls:** Forge `fetch` to two declared hosts only, `marine-api.open-meteo.com` and `api.open-meteo.com`. Weather data: Open-Meteo.com, CC BY 4.0.
- **Data:** the app stores nothing (no database, no Forge storage); it sends only the point and the day to Open-Meteo. Privacy policy, tests and setup details: [`forge-app/README.md`](forge-app/README.md).

[install]: https://developer.atlassian.com/console/install/08f0efec-bc78-44ce-a5bf-7e80e0db6c2f?signature=AYABePs7xaO5XZhSbICmMo97NlcAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBVqEIVraB%2BPAUzb0i5D3x0wAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNkEAfABQeSTQZqR3QIBEIA7Sg75AA6fNQDR0K8jpNDrGGwkFWc0EYEK%2Ft1vnLy1R7JIZprao9On0W7SVfbYoZRx8Sxj7GBayceC1icAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGPluEMs%2FN%2F8xsjnGQannc0AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMDN8kmII6iEHs%2F55AAgEQgDsGnS6Ie5g4dGIMmOo5WmG43ApAtP1GZOwWuNPfx3M34afXhYEzrI%2FXBSb3bL3yNeU4sKPSkGPth5u%2BVgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAWc86Remlh7yjcKMAaTZPbkAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxjMbiofCbZkuwHMnQCARCAO3WoOF7cDDQlrYUJaHjXgaCwGio%2Fs82FuXGuYr8YZbhDFYvT1MPPhKFAqKxVGxhWeMAa6rJdn5ubfr1%2FAgAAAAAMAAAQAAAAAAAAAAAAAAAAAJhL1uvdAuephCTVqbZtv67%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJEkzcL5QoQKgnFk8K2wEcdH621pgMELlLSAis3KLr%2FfUgU8nH3L2KY8MdMdF3lena7BB85WpOdhV7Znq7Q%2BM8ORs8%3D&product=jira

## Status at a glance: what is open and what is in development

So that nothing here is confusing: this table says what you can use today and what is still being built. Checked on 2026-12-22.

**Legend.** **Open now** = works today for anyone, with real data. **Demo data** = you can see it, but the content is sample data and the screen says so. **Local only** = the code runs on our machines (instructions below), not on a public link. **Not built** = not started, or a mock-up that says it is one.

### Area map: ready to use, and in development

**Ready to use today (the submission).** You can try all of this by clicking the [install link][install]; nothing has to be run.

| Area | Mark | What you can do |
| --- | --- | --- |
| Pelago Sea Check (Jira app): check one day at one place | **READY** | Wave and wind forecast from Open-Meteo, one clear result next to the work item. |
| Sea Check: any sea point in the world (type a latitude and a longitude) | **READY** | Tried at a point in the Gulf of Thailand and one off New Zealand. |
| Sea Check: the 15 preset Thai coasts | **READY** | Same code for all 15; we tried Chonburi and Songkhla live. |
| Sea Check: post the result as a Jira comment | **READY** | Written as the person who presses the button. |

**In development (not part of what we claim works for the judges).** The code and the screens exist, but they depend on data or services that are not public yet, or they are not built.

| Area | Mark | Why it is not ready to use |
| --- | --- | --- |
| Pelago Asia web map of 34 countries and 717 spots | **IN DEVELOPMENT** (demo data) | The spots and values are samples and the page says so. It is not on a public link. |
| Fish-suitability map for the Chonburi coast (real satellite data, database and API) | **IN DEVELOPMENT** (runs on our machines only) | Needs Docker, PostGIS and a frozen sample day. A cold start from the setup scripts was tested on 2026-12-22 (database, frozen 2026-11-30 data, API and page; 5 spots and a red sea warning shown). Legal layers are not loaded, so the API labels the result incomplete. |
| Estimate of commercial landings by province and month | **IN DEVELOPMENT** | The data file is not published because its licence is not confirmed. |
| Fish identification by AI, SOS messaging, tides, official marine warnings | **NOT BUILT** | Mock-ups or planned; the screens say so. |
| Sea Check in Thai, Rovo agent, Confluence macro | **NOT BUILT** | Planned. The panel is English only. |

### How to check that it works without running any command

You do not need a terminal, a database or an account of ours.

1. **Click the [install link][install]** on a Jira Cloud site where you are an administrator, open any work item, and press **Pelago Sea Check**. This is the real production app.
2. **Watch the [one-minute demo](#watch-the-demo)** if you would rather not install. It was recorded on the production version, with live data.
3. **Read the automated checks** that we ran on 2026-12-22: the two Forge check scripts (`forge-app/tests/`) pass, the 20 web page check scripts (`tests/frontend/`) pass, and the backend suite reports 668 passed and 56 skipped (the skipped tests need PostGIS). Everything is in this public repository.

Anything marked **IN DEVELOPMENT** or **NOT BUILT** above is shown only to be honest about the roadmap; it is not needed to judge Pelago Sea Check.

### Which places can I check?

| Place | Pelago Sea Check (Jira app, the submission) | Pelago Asia (web prototype) |
| --- | --- | --- |
| The 15 preset Thai coasts: Chonburi, Rayong, Chanthaburi, Prachuap Khiri Khan, Chumphon, Surat Thani, Nakhon Si Thammarat, Songkhla, Pattani, Ranong, Phang Nga, Phuket, Krabi, Trang, Satun | **Open now.** Real wave and wind forecast from Open-Meteo for today and the next 6 days. We tried Chonburi and Songkhla live in Jira; the other 13 use the same code but were not each tried. | **Demo data.** The provinces and their fishing spots are sample positions and sample fish-suitability values. |
| Chonburi coast (Gulf of Thailand, about 100.7 to 101.2 E and 12.2 to 13.2 N) | **Open now.** | **Local only.** The one area with a real data pipeline (satellite sea temperature and chlorophyll, land and 5 km sea-border masks, fish-suitability index) behind a read-only API. It runs from a frozen sample day on our machines. Several legal layers (disputed waters, protected areas, closed seasons, boat zones) are not loaded, so the API labels its result incomplete. |
| Any other sea point in the world (type a latitude and a longitude) | **Open now.** We tried a point in the Gulf of Thailand (9.5, 99.9) and one off New Zealand. | **Not available.** The map shows 34 countries with 717 demo spots, none with real data. |
| A point on land or inland | Answers "No usable forecast" and says the point may be on land. | Not applicable. |
| Official marine warnings, tides, local sea state | **Not built.** This is why a quiet forecast is shown as "sea state unknown", never as safe. | **Not built.** The screens say the sea state of the area is unknown and must not be used to decide whether to go out. |

### Feature checklist

| Feature | Status | What to know |
| --- | --- | --- |
| **Jira app:** check one day at one place | **Open now** | Production version 2. Tested in Jira on 2026-12-22. No AI model is used: the result comes from fixed wave and wind limits. |
| **Jira app:** post the result as a Jira comment | **Open now** | Written as the person who presses the button. Tested on one issue. |
| **Jira app:** install on your own Jira site | **Open now** | Install link above. Tried by us on one demo site, not yet by other people. |
| **Jira app:** Thai language, official marine warnings, Rovo agent, Confluence macro | **Not built** | Planned. The panel is English only. |
| **Web:** map of 34 countries with 717 spots | **Demo data** | Positions and values are samples and the page says so. |
| **Web:** sea conditions and go / no-go (live Open-Meteo wave and wind) | **Local only** | Works when you run the page. Labelled prototype, "not an official forecast", "sea state of the area unknown". |
| **Web:** fish-suitability map from real data for the Chonburi coast | **Local only** | Needs the local database and API (see "Local demo" below). Not on a public link. |
| **Web:** catch journal | **Demo data** | The rows are made-up samples; the page says so. |
| **Web:** fish identification by AI | **Not built** | A mock-up. There is no model and no photo upload; the screen says "sample result, not analysed by a real AI". |
| **Web:** estimate of commercial landings by province and month, and typed questions about it | **Local only** | A statistical model with no language model. It needs the landing data file, which is not on any public page because the data licence is not confirmed yet. |
| **Web:** fish prices and "my points" | **Local only** | Saved in your own browser. There is no server that collects reports. |
| **Web:** SOS button | **Not built** | It only asks for your position and copies the coordinates. It messages nobody and no rescue number is set. |
| **Web:** chat apps (LINE, Zalo, WhatsApp, ...) and user accounts | **Not built** | None. |

### What we checked on 2026-12-22

- **Jira app:** used live in Jira on production: a preset coast, a typed point, an invalid latitude, a point on land and a day outside the forecast. Its check scripts pass.
- **Web page:** served locally; the 12 workspace screens open with no errors and no broken text; the front-end check scripts pass (20 of 20).
- **Backend:** 668 tests pass and 56 are skipped (the database tests need PostGIS and were not run here).
- **Not tested:** other Jira sites or users, phones, and a deployed backend (there is none).

## Pelago Asia: the web prototype

Pelago Asia is a Thai-language prototype, built for the CodeAegis 2026 hackathon, of a platform that tells small-scale
fishers each morning where fish are likely to be, whether the sea is safe and what the trip will cost in fuel, using
public satellite data. The long-term goal is a service across Asia that reaches fishers in the chat app they already use
(LINE, Zalo, WhatsApp, Messenger, Telegram, Viber). Current work is on the backend and AI.

> Status: prototype. The page runs on its own as a browser demo, and `backend/` holds an ingest, masking, FSI and API
> pipeline for one area that the page can read when `API_BASE_URL` is set. There is no chat integration, the legal and
> no-go layers are incomplete, and the fish ID screen is a mock-up. In the browser demo, spot positions, starting FSI
> values and catch-journal rows are demo data, and the UI says so. Do not use it to decide where or whether to go to sea.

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
