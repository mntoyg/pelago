# TASK.md — Pelago Asia work board

Owned by the PM seat. Rules for everyone are in [`AGENTS.md`](AGENTS.md). Last updated: **2026-12-03** (REVIEW-023 recorded; public Devpost goal and docs reconciled in place; keep this file from growing: edit lines in place).
Items marked **PROPOSED** are the PM's suggestions and are not agreed scope until the owner says so.

## 1. Snapshot

| Item | Value |
| --- | --- |
| Owner fork (`origin`) | https://github.com/mntoyg/pelago |
| Teammate's original (`upstream`) | https://github.com/orapin67855-coder/pelago (we never push here) |
| `main` | equals `origin/main` (check with `git ls-remote origin main`); moves only with the owner's go-ahead. On 2026-11-26 it was fast-forwarded from `db85230` through the refactor, the agent guides, and `ARCHITECTURE.md` + `README.md` |
| `refactor/frontend-structure`, `docs/agent-guides`, `docs/readme-architecture` | all **merged into `main`** (the refactor branch is also kept on `origin`) |
| Stack | static HTML/CSS/vanilla ES modules, no build; no framework migration selected |
| Data | all FSI values and spots are DEMO DATA; live inputs are NOAA ERDDAP, NASA GIBS, Esri, Open-Meteo |
| Team focus | backend and AI (front end is kept stable) |

## 2. Seats

| Seat | Chat | Status |
| --- | --- | --- |
| Owner | `mntoyg` | decides scope, merges, pushes to `main` |
| PM | "PM" chat | active |
| SWE 01 | "Pelago SWE 01" | idle; delivered TASK-002 |
| Backend, AI (Claude seats) | done: contract/schema, ingest, FSI + back-test | idle |
| Mask and pick seat | "Land/EEZ mask and pick step", started 2026-11-26 | **finished its build and stopped** (the owner's hold arrived after it had pushed). Branch `feature/mask-and-pick` = `3a357a2`, **not reviewed by the PM, not merged** (TASK-010) |
| Codex (backend + AI) | one chair, work package in section 4.3 | assigned 2026-11-26, not started |

## 3. Done

| ID | What | Evidence |
| --- | --- | --- |
| TASK-000 | Forked `orapin67855-coder/pelago` to `mntoyg/pelago`, cloned, set `origin` and `upstream` | MEASURED 2026-11-26: `git remote -v`, GitHub shows `isFork: true` |
| TASK-001 | Fixed `index.html` asset paths (`css/styles.css`, `js/app.js` did not exist, so the page had no styles or script) | MEASURED 2026-11-26: after the fix `styles.css` and `app.js` return 200 and the page renders. Pushed as `db85230` |
| TASK-002 | Front-end restructure by SWE 01: `app.js` split into `src/` ES modules, `styles.css` sectioned with CSS variables, README structure section. UI and features unchanged | Reviewed by the PM, see REVIEW-001. Merged into `main` at `86519dd` (fast-forward, pushed to `origin`, MEASURED 2026-11-26: `git ls-remote origin main` = `86519dd`) |
| TASK-006 | `ARCHITECTURE.md` and a new `README.md` from the team's three reference documents (build guide 2026-11-21, function spec 2026-11-24, data sources 2026-11-25), plus a gap analysis of this prototype against them | MEASURED 2026-11-26: the PM read all three documents, including the two figures that have no text layer (system layers, 5-phase plan), and checked each statement about the prototype against the code. While doing so it found and fixed two wrong lines the PM had written earlier in `AGENTS.md` and `TASK.md`: the catch journal does not save anything (only price reports and pins are saved in `localStorage`). Merged into `main` on 2026-11-26 |
| TASK-007 | Backend API contract, draft PostGIS schema and service layout (design only) by the first backend seat | Reviewed by the PM, see REVIEW-002. Merged into `main` on 2026-11-26 (fast-forward from `feature/backend-contract` `93b82e0`). Root `.gitignore` now ignores `.env*` and key files; new `.vercelignore` keeps `backend/` and env files out of CLI deploys |
| TASK-008 | Backend daily ingest for `th-chonburi-coast` by the second backend seat: dry run of the public sources, area config, one fetcher per source behind a swappable interface, aggregation onto the 0.05 degree grid, writer, 101 tests, mutation log | Reviewed by the PM, see REVIEW-003. Merged into `main` on 2026-11-26 (fast-forward from `feature/backend-ingest` `73d2f00`, with the PM's review notes) |
| TASK-009 | FSI v1 on the server and the first back-test by the AI-engineer seat (Pelago AIE 01): `backend/fsi/`, `backend/backtest/`, strict `fsi` config validation, `.gitattributes` for the config files, 115 more tests, two mutation logs, one report | Reviewed by the PM, see REVIEW-004. Merged into `main` on 2026-11-26 (fast-forward from `feature/backtest` `5e829f5`, which contains `feature/fsi-v1` `baedcde`, plus the PM's review notes) |
| TASK-010 | Land mask, EEZ mask, sea-state rule and pick step by the mask seat: `backend/masks/`, `backend/pick/`, `backend/compute/` (order mask, fsi, pick), `backend/legal.py`, `backend/seastate.py`, 7 test files, `backend/docs/mask-pick-mutation-log.md` (removed later, in git history), `land.geojson` (Natural Earth 1:10m, public domain, 3.6 KB, clipped) and `PROVENANCE.md` | **Reviewed by the PM, see REVIEW-007: approved for merge; not yet merged (waits for the owner's word).** Branch `feature/mask-and-pick` = `3a357a2` on `origin` (MEASURED 2026-11-26 by the PM: `git ls-remote origin` = `3a357a2`; 2 commits, 29 files, all under `backend/`). The PM has not run the tests or the mutation checks. The EEZ layer (Marine Regions, CC BY 4.0) is **not committed** and is fetched at build time by `backend/masks/fetch_eez.py`; the seat's note says the owner chose build-time download. The PM did not see that approval in this chat: the owner should confirm that the Natural Earth and Marine Regions downloads were approved |
| TASK-011 | Codex work package written into this file (section 4.3) and the mask work put on hold, by the PM | MEASURED 2026-11-26: `main` = `origin/main` = `34ca635` |
| TASK-012 | The owner's nine-file documentation set (Standing Rule 3) and the project skills folder (Rule 4): added `CURSOR.md`, `PRD.md`, `API.md`, `.github/copilot-instructions.md` as short truthful skeletons, linked them from `AGENTS.md`, created `.claude/skills/` with one skill (`review-branch-by-reproduction`) and a local `.codex/skills` junction (ignored by git) | MEASURED 2026-11-27: all nine paths exist and are not empty (`Docs: 9/9`). Not yet merged; the PRD and API files are skeletons the owner should read |
| TASK-013 | CX-1 and CX-1b (Codex): `.gitignore`, host allowlist and redirect limit in `http_get`, canonical NOAA chlorophyll ids, back-test client uses the allowlist, wording fixes | **Reviewed by the PM 2026-11-29, see REVIEW-009: code correct, not yet approved.** Branch `fix/backend-hygiene` = `af26f4b`. Must first fix F-29 (Codex wrote "PM-checked" and a REVIEW-009 block into `TASK.md` itself) and F-30 (the line that gives real ingest its allowlist has no test) |
| TASK-014 | CX-2 (Codex): read-only FastAPI service `backend/api/` with five GET endpoints, validation, CORS, rate limit, ETag, 12 mutation checks | **Reviewed by the PM 2026-11-29, see REVIEW-010: code correct, conditional.** Branch `feature/backend-api` = `a5e84fa`. Must first fix F-32 (area-level sea state and `withheld_sea_red` have no test) and F-34 (rate-limit key behind a proxy) |
| TASK-015 | CX-3 (Codex): daily job runner `python -m backend.jobs.run_daily` (ingest, then mask, FSI, pick), idempotent, with a pre-merge skip path | **Reviewed by the PM 2026-11-29, see REVIEW-011: not ready.** Branch `feature/daily-job` = `ed85c34`. Needs F-36 (four guards and the exit code have no test) and an owner decision on F-37 (one failed ingest variable stops the whole day, which conflicts with open question 12) |
| TASK-016 | `docs/SPEC.md`: the Claude-side work specification (CL-1 to CL-8) with the owner's four working principles mapped to what the repository has and lacks | MEASURED 2026-11-30: written by the PM; **PROPOSED**, waits for the owner's answers in its section 8. Gaps it states: C5 and C10 not built, the four weekly numbers not measurable, SST, depth and wave/wind have one source each, one area only |

## 4. Next up

### 4.1 Backlog before deploy (checked 2026-12-11 on `main` `c7bb59f`)

Checked: backend 581 passed 56 skipped (database tests last passed in full, 637, on `28e56f7`), `tools/local-demo`
54 passed, node checks 13/13, syntax 36 files, browser run against the mock API: the red warning shows on go, sea,
route and fuel; no live request storm on the Asia view; no console errors.

**Blockers for a public link**

| Id | Item | Who |
| --- | --- | --- |
| D1 | **Decided by the owner 2026-12-11: frozen-date demo.** Load the one frozen day (2026-11-30) into the hosted database once and set `API_FROZEN_DATE_DEFAULT = '2026-11-30'`; no daily scheduler before the deadline. The page and the committee are told the data is that day's | SAE 01 |
| D2 | `API_BASE_URL_DEFAULT` is empty, so a public page shows "unknown"; `CORS_ALLOW_ORIGINS` must hold the page origin | SAE 01, after the API host exists |
| D3 | Rate limit keys on the socket peer (`api/main.py`, no `X-Forwarded-For`): behind a host proxy all visitors share 60 requests a minute (F-34; behaviour on the host not measured) | backend |
| D4 | `main` is 20 commits ahead of `origin/main`; a static host serving the repository root needs Root Directory `frontend/` first | owner |
| D5 | Landing data licence unconfirmed (A1): without it deploy without `model.json` (the AI panel says it is unavailable) | owner |
| D6 | State of the hosted database not verified (which project, schema, data, roles) | SAE 01, with the owner's yes to read it |
| D7 | No written deploy plan exists yet | SAE 01 |

**Should fix before the committee uses it**

| Id | Item |
| --- | --- |
| S1 | SOS screen has no rescue number (needs official numbers from the owner) |
| S2 | N12: "latest data" and "today" wording on a frozen run (matters more with a frozen demo) |
| S3 | N11 two moon values on one card; N1 all-province test figure under one province |
| S4 | Mock screens: Fish ID and six example journal trips are labelled as examples; decide to keep or hide |
| S5 | One privacy line: the browser calls Open-Meteo, Esri, NASA, NOAA and Google Fonts; we store nothing |
| S6 | No test on a real phone yet (possible only after a link exists) |

**After the deadline:** sticky warning header, home port and distance for spots, silent price-form errors, rescue
numbers per country, one database connection per query, medium-boat results, stale run sheet (N14).

### 2026-12-21: Codegeist 2026 (Atlassian Forge) entry (PM 07)

**Decision (owner, 09:08):** submit to Codegeist 2026 (`https://codegeist2026.devpost.com/`, rules at `/rules`, read on 2026-12-21).
The docs call the event "CodeAegis 2026" and name an earlier Devpost goal of 2026-12-06; the owner confirmed Codegeist is the one.

**Rules that decide the work (read from the official rules page, 2026-12-21):**
- **Deadline: Tue 2026-12-22 12:00 Pacific = Wed 2026-12-23 03:00 Thai time.** Target for the real submission: 2026-12-22 before 20:00 Thai.
- The entry must be an app **on Atlassian Forge** (a Forge manifest and at least one Forge module) that integrates **at least one**
  Atlassian product or capability (Jira, Confluence, Jira Service Management, Bitbucket, Teamwork Graph, Rovo). Categories: software
  teams, business teams, specialized industries. Stage One is pass or fail: it must fit the theme and really use the required APIs.
- Submit: an **installation link** for the judges (deploy to production, then Developer console > Distribution > Sharing, copy the
  link; the installer must be a site admin) with full setup instructions; a **video under 5 minutes, public on YouTube**; a text
  description; how it meets the main technology requirement; the category and bonus prizes. **All materials in English** (or
  with an English translation). Third-party data and APIs must be used within their terms.
- Judging, 20% each: technological implementation (a real, non-trivial app, not a hard-coded demo path), design, potential impact,
  innovation, presentation (the video shows it working end to end).

**What we build:** "Pelago Sea Check", a Jira issue panel for trip plans (category: specialized industries, small-scale fishing and
coastal operators). It reads the issue's due date and a chosen point, gets the wave and wind forecast for that day from Open-Meteo
(CC BY 4.0, free for non-commercial use), and shows stop / caution / unknown with the web page's own rules; it never reads "normal"
for an area whose sea state is not known, and a gap is never turned into 0. A button posts the result to the issue as a comment.
Prototype wording on every screen: not for safety decisions. It does **not** use the Chonburi frozen day, the landing data or
`model.json` (no data-licence question, no dependence on the teammate's deployment). Rovo agent and a Confluence macro only if time is left.

**Done 09:08:** Forge CLI 16.2.0 installed (`npm install -g @forge/cli`, owner's yes; Node 22.24.0 meets the 22.23.4 minimum).
Branch `feature/forge-sea-check`: `forge-app/src/sea-rules.js` and `forge-app/src/forecast.js` with
`forge-app/tests/check-sea-rules.mjs` (13 checks, red before the modules existed, red under five mutations, green).

**To do (owner):** an Atlassian account, a free Jira Cloud developer site, an Atlassian API scoped token (never in chat; `forge login`
is typed by the owner), a Devpost registration ("Join Hackathon") and a YouTube channel; record and upload the video; press Submit.
**To do (PM or SWE):** `forge create` (Jira issue panel template), resolver with the Open-Meteo calls, panel UI, comment action,
`forge deploy` and `forge install` to the dev site, production deploy and Sharing link, English README and description.
**Checkpoints (Thai time):** 17:00 on 2026-12-21 the panel works on the owner's site, otherwise decide at once; 2026-12-22 15:00 install
link tested from another browser and the video uploaded; 2026-12-22 20:00 submitted.
**Not known yet:** whether the free site has Rovo; whether Open-Meteo accepts calls from Forge's servers; the real time Forge needs.

**State at 09:48 on 2026-12-21 (the app works):** Forge app `pelago-sea-check` (app id `ari:cloud:ecosystem::app/08f0efec-bc78-44ce-a5bf-7e80e0db6c2f`,
Developer Space `Pelago-dev`) lives in `forge-app/` on branch `feature/forge-sea-check` (last commit `a1221b2`, not merged, not pushed). Registered with
`forge create --template jira-issue-panel-ui-kit` (the owner accepted the Forge terms). Module: `jira:issuePanel` (UI Kit) plus a resolver; scopes
`read:jira-work` and `write:jira-work`; egress `marine-api.open-meteo.com` and `api.open-meteo.com`. Installed (development) on the demo site
`one-atlas-o8v1i.atlassian.net`; production deployed as version 2.0.0 (not yet installed anywhere). Tried in the owner's Chrome on issue FAC-272: button
"Pelago Sea Check" in the issue toolbar, panel with preset coasts and "Other point"; Open-Meteo answers from Forge's servers; stop, caution, no-forecast
(gap, bad coordinate, day outside the forecast) all behave; the post button wrote a full comment as the owner. Not seen in a browser: the quiet "no warning,
sea state unknown" state (the monsoon wind was too high everywhere that day; covered by checks), another user or another project type.
**How to run (everything with the Forge login runs in the owner's terminal, never through the Bash tool: the Bash tool sees an app-private `%APPDATA%`):**
`forge lint`, `forge deploy -e development|production`, `forge install --demo-site -e development`; tests: `node forge-app/tests/check-sea-rules.mjs` and
`node forge-app/tests/check-sea-check.mjs`. After production is shared, do not change scopes or egress (a major version needs each site admin's approval); other
code changes are minor versions and reach every installed site by themselves.
**Left (in order):** (1) Developer console > Distribution (`https://developer.atlassian.com/console/myapps/08f0efec-bc78-44ce-a5bf-7e80e0db6c2f/manage/distribution`):
"Sharing with anyone", install onto Jira, and the required details (company or department, customer support contact, privacy policy URL; the owner supplies them), then copy
the installation link; (2) install the production version on the demo site from that link and repeat the check, from a second browser if possible; (3) merge the branch
into `main` and push only on the owner's word; (4) screenshots and an English video under 5 minutes, public on YouTube (the owner records and uploads); (5) the English
text and the link on Devpost, and the owner presses Submit before 2026-12-22 20:00 Thai time (deadline 2026-12-23 03:00 Thai). The app's README for the judges is
`forge-app/README.md` (add the installation link to it when it exists).
**Meter at 09:48:** 5-hour 65% (resets 12:30 Thai), week 35% of a 42% day-3 limit; this chat's context is 83% full, so expect a compaction: this paragraph is the hand-over.

**State on 2026-12-21 after PM 08 (supersedes "not merged, not pushed" and the "Left" list above; items 1-3 of "Left" are done):**
- **Sharing is on.** Developer console > Distribution: "Sharing with anyone", Jira, Company "Pelago", support contact and privacy policy
  (`forge-app/README.md#privacy-policy`) saved, "Stores personal data?" No. The installation link is in `forge-app/README.md` ("Install and try"; read back
  from the console and compared character by character). Pushed as `6c8f415`, merged to `main` as `a38920e`.
- **Production installed and checked on the demo site** `one-atlas-o8v1i.atlassian.net`. The link refused to install while the development install was on the
  same site ("App already installed on this site"), so the owner approved `forge uninstall -e development` and the production install from the link.
  `forge install list` then showed one row: production, version 2, Up-to-date. Check and Post worked on FAC-272 (a comment was written). Note: a development
  and a production install on one site show two panels (the development one is labelled "DEV").
- **One UI change, code only (minor version, no manifest change):** a typed point that the check would refuse now shows a visible message in the panel
  (`coordinateProblem()` in `forge-app/src/forecast.js`, `SectionMessage` in `forge-app/src/frontend/index.jsx`). Done by "Pelago SWE 01" as `6bbf616`, merged as
  `920d4a0`. PM 08 first wrote that the Check button was disabled for a bad coordinate: **that was wrong** (the code only disables it while a check runs; the button
  was greyed in a screenshot taken during the request). Tested in Jira on development, then `forge deploy -e production` (owner's yes, 10:17 Thai). The new
  message reached the production panel after about 3-5 minutes (hard reload at once showed the old panel). Seen in a browser on production: empty fields, latitude
  999, valid point, the message gone and a "Do not plan to go" result (0.8 m, 32.7 km/h at 12.42, 100.98), also in the Browser pane at a narrow width and light theme.
- **Web back end read (no run):** all routes are GET/HEAD, the database transaction is READ ONLY, there is no user table and nothing writes user input; pins,
  price reports and language stay in `localStorage`. Found and fixed: `render.yaml` started uvicorn without `--no-access-log` although `backend/README.md` says
  the access log must never be on (the typed question of `/v1/landings/ask` is in the query string). `42dd06e`, merged as `756a56b`. Not known whether a Render
  service exists; if it does, it must be redeployed for this to count, and the host may keep its own logs.
- **Not tested:** another user or Jira site, another browser profile with the install link, a real phone, the quiet state "no warning, sea state unknown" in a
  browser (wind is 20 km/h or more at every point tried; covered by `check-sea-rules.mjs` and `check-sea-check.mjs`), Post on production after the last deploy.
- **Texts:** the Devpost text and the video script are in `.local/codegeist-submission.txt` (ignored, not committed). It holds the installation link only as `...`;
  copy the full link from `forge-app/README.md`.
- **Left for the owner:** screenshots, the English video (under 5 minutes, public on YouTube), join the hackathon and fill the Devpost form (category
  "Apps for Specialized Industries"), then press Submit before 2026-12-22 20:00 Thai (deadline 2026-12-23 03:00 Thai). Never change `manifest.yml` scopes or
  egress now (Sharing is on).
- **Meter at about 13:00 Thai:** 5-hour 7% (resets 17:50 Thai), week 40% of a 42% day-3 limit.

**Update 2026-12-22 (PM 08):**
- **Demo video in the main `README.md`** (section "Pelago Sea Check: a Jira panel on Atlassian Forge"). Recorded full page in Chrome (six frames, a point typed by hand:
  9.5, 99.9, an invalid latitude 999 with its hint, the Caution result), built into a 1920x1080 MP4 of about a minute with captions and highlights
  (`forge-app/media/sea-check-demo.mp4` and `sea-check-demo-poster.png`; the MP4 is force-added because `forge-app/.gitignore` ignores `*.mp4`). GitHub strips a
  `<video>` tag that points at a repository file, so the README uses a GitHub-hosted URL (`github.com/user-attachments/assets/4f04a12f-...`), made by attaching the file in the
  comment box of PR #3 (the teammate's; nothing was posted, the draft was cleared), with a plain link to the file as fallback. Seen on GitHub: a 63 s player, 1920x1080.
  Commits `98d6195` to `fe8dd40`. This is a README demo only; the Devpost video (under 5 minutes, public on YouTube) is still the owner's.
- **Three problems a judge could hit, fixed and deployed** (`3229d04`, merged as `0fdcdbb`, `manifest.yml` untouched, `forge deploy -e production` with the owner's yes):
  1. The forecast days are the point's own local days (`timezone=auto`) while the panel's "today" is the viewer's date, so a judge whose date lags the point's (Americas
     looking at a Thai coast, most of their working day) got a default day outside the forecast and "No usable forecast". Now the answer names the days the point has
     ("It covers A to B (days in the point's local time)"), the date picker moves to the nearest valid day (the person presses Check again) and the picker window is one
     day wider on each side. Not seen as the real case (it was 07:xx in Thailand, the same date as the points tried); seen live with yesterday's date at a Thai point.
  2. A point on land answered "The forecast has a gap for that day." (seen on production with Bangkok 13.75, 100.5); it now says "no value for that day. If the point is on land or inland,
     choose a point at sea." A gap is still never read as 0.
  3. One failed Open-Meteo request (429 or 5xx) is retried once after 0.6 s, and both requests are awaited. Seen only in checks with a stub.
  Evidence: `check-sea-check.mjs` and `check-sea-rules.mjs` pass; the new checks were red before the fix and red under three mutations (retry off, no range, no land hint);
  after the deploy the new messages showed in Jira on production after about 3-4 minutes.
- **Not tested:** another account or Jira site with the install link, a Jira Service Management request (a comment written through the API may be visible to the customer: a guess, not
  checked, not changed), a real phone, the retry against the real service.
- **Left for the owner (unchanged):** Devpost video and form, press Submit before 2026-12-22 20:00 Thai (deadline 2026-12-23 03:00 Thai). Do not change scopes or egress.
- **Meter:** 5-hour 7%, week 42% of a 56% day-4 limit.

**Update 2026-12-22 (PM 09):**
- **Fresh-eyes pass, nothing broken.** `origin/main` was `937941c` at the start. The installation link (1444 characters) opens the "pelago-sea-check" page (permissions: view Jira issue data, create and manage issues; data shared with 2 domains); the button "Install" was not pressed. The Devpost Additional info form holds the 1444-character link, start date 2026-12-21 and "New". The Devpost public preview cannot be opened while the project is a DRAFT (it redirects to login). The GitHub README renders.
- **Checks re-run by PM 09 (all green):** `forge-app/tests/check-sea-rules.mjs` and `check-sea-check.mjs`; `tests/frontend/check-*.mjs` 20 of 20; backend `pytest` 668 passed, 56 skipped. Note: `--basetemp` must be outside the repository (five cache tests fail with a folder inside it).
- **Web page with no backend** (`python -m http.server` on `frontend/`, port 8123; 8765 is blocked by Windows): no console errors, all local files 200, live wave and wind card, fuel manual, tide "not connected".
- **Chonburi database demo, cold start from current `main`, tested in the owner's terminal:** no `pelago-local-demo-postgis` container existed and the image `postgis/postgis:16-3.7` was already local. `start-db.ps1`, `init-db.ps1 -RecreatePostgisExtension`, `load-frozen.ps1 -Date 2026-11-30`, `start-api.ps1` (port 8000) and `serve-web.ps1 -Date 2026-11-30` (port 9000) all ran. `/v1/health` database ok; the frozen day returns 5 spots, area sea state red (`wind_danger`), legal layers labelled incomplete, top spot FSI 86; today (2026-12-22) returns `no_run` as expected. The page at `http://127.0.0.1:9000/?api=http%3A%2F%2F127.0.0.1%3A8000&date=2026-11-30` shows the red banner first, the 5 spots and no console errors. Not tested: a second cold start after `docker stop`, route, fuel and price screens, a phone.
- **Two things to know before presenting that demo:** the main checkout has no `backend/.venv` (`start-api.ps1` needs it), so a junction `backend/.venv` to `.local/r1/backend/.venv` was made (git ignores it; remove it with `cmd /c rmdir backend\.venv`). The wave and wind card shows today's live forecast next to the frozen 30 November banner.
- **README:** a ready-to-use / in-development area map and a "how to check without running any command" section, pushed to `main` as `fab0a50` (branch `docs/readme-area-map`, owner's word).
- **State left running at the time of writing:** database container, API 8000, web page 9000 (owner's terminal tabs). Stop with `stop-api.ps1`, `docker stop pelago-local-demo-postgis` and Ctrl+C in the web tab.
- **Left for the owner (unchanged):** Devpost video (the teammate records it), the Additional info page (submitter type, country, province, organization, two opinion questions, three checkboxes; confirm the AI tools list), then Submit before 2026-12-22 20:00 Thai. The GitHub repo "About" text still says "CodeAegis 2026 hackathon". Re-open the install link once just before Submit.
- **Meter (estimate):** 5-hour about 33%, week about 46% of a 56% day-4 limit.

### 2026-12-14: demo start from a stopped state (PM 07)

**Done:** the owner ran `.local/r4-run/start-demo-r4.ps1` from a stopped state. Database init, frozen-data load and API
start passed; the web page failed once on port 9000. Cause **unknown**: the server window closed with its message. The
script now keeps `web.stdout.log` / `web.stderr.log` beside it, waits up to 30 s and prints why on failure (forced
failure checked). After the change the page started 7 times out of 7 with the database and API already up. Browser:
five Chonburi spots, red sea warning on the map, go and sea, AI panel refuses "พรุ่งนี้ออกเรือได้ไหม" and answers an
example question, no console errors.

**To fix:** nothing new in code. While presenting, the wave card and the route date show today, not 30 November
(the card says 0.5 m beside a red warning), and N11 (two moon values) is visible on a spot card.

**Full cold start with the changed script (13:24, owner's yes):** API, web page and database container stopped and the
container removed; one run of the script brought up database, frozen data, API and page with no error. `/v1/health`
database `ok`, five spots, red warning, one AI example answered, no console errors.

**Left:** timed talk; backup video.

**UI test before deploy (SWE 01, same day, running demo, no code changed):** no Critical or High on the Thailand >
Chonburi path at 1280 and 375 px, Thai and English (REPORTED). **To fix**, both `[Medium]`, re-checked by the PM at
desktop width: (1) coasts without backend data show scored points and no sea warning, not even "unknown" (seen on
Vietnam, Quang Ninh); (2) go, route, sea and fuel ignore the selected country and keep showing the Sattahip area; on a
phone the go screen does not name the area. `[Low]`, REPORTED: the "N" button is "back to Asia"; "historical data" chip
over points using today's temperature; the desktop fuel tile does nothing on click; two small-target or overlap issues
on the phone card. Not tested: a real phone, GPS buttons, speech, API-down, a yellow or green sea.

**Both `[Medium]` fixed by SWE 01, reviewed by the PM** (`fix/verdict-area-scope` from `29ef4d1`, uncommitted in
`.worktrees/fe-area-scope`): another place now says its sea is unknown, and go, route, sea and fuel name Sattahip,
Chonburi. PM checks: 18/18 `check-*.mjs`, the new one red on the old sources and with each of three guards removed;
against the mock API at 375 px (Thai) and 1280 px (English) as described, Chonburi unchanged, no console errors. The PM
added one CSS spacing rule.

**Follow-up the owner asked SWE 01 for, same branch, reviewed:** with another place selected the go verdict is a grey
"unknown" (also spoken), with no trip costs, and a green Chonburi banner or green word is not shown for that place.
PM checks: 18/18, red with each of three new guards removed, and on a mock green day at 375 px Chonburi stays
"normal" while Rayong and Vietnam read "unknown". **Left:** real API with this code, a real phone, a yellow area in the
browser.

**State check 2026-12-20 07:51 (PM, machine clock):** nothing had moved since 2026-12-14. Local `main` `29ef4d1` was 31
commits ahead of GitHub `main` `6898dc6` (not pushed); the demo processes (database, API 8500, page 9000) were stopped.
Not known to the PM: whether the 15 December deadline was moved or met, and whether the teammate has set Root Directory
`frontend/` or received the two frozen data files.

**Same day, owner's yes:** the fix is committed as `d3c2146` on `fix/verdict-area-scope` (local only) and merged into
local `main` as `35301df` (18/18 `check-*.mjs` and `node --check` on `frontend/src` re-run on `main`). The served files
of `.local/r4/frontend` were replaced from `main` (8 files, identical to `main` by `diff`); the old copy is kept in
`.local/r4-frontend-d484c77`. **Checked after the owner opened Docker Desktop (08:10):** one run of
`start-demo-r4.ps1` from a stopped state brought up database, frozen data, API and page; `/v1/health` database `ok`;
in the browser at 1024 px with the real API: Chonburi go screen "ไม่ควรออก" in red with the area named and no "not for"
box; Vietnam Quang Ninh side panel and card say the sea is unknown, and its go screen reads grey "ยังไม่ทราบ" with the red
Chonburi banner below the "not for" box; the AI panel refuses "พรุ่งนี้ออกเรือได้ไหม" and answers the Chonburi December
example; no console errors. Not tested: a real phone, a yellow or green sea on the real API.

**Pushed (owner's word, after the owner said the teammate had set Root Directory `frontend/`):** `git push origin main`
`6898dc6..daea32a`, a fast-forward of 35 commits; `git ls-remote origin refs/heads/main` prints
`daea32a1bf16fce89daa7ce8bb113b59a5688eb9`. The range held no `model.json`, `AI/Data`, env, key or `demo-data` path.
Not pushed: the two commits that record this push (local only). Next is the teammate's deploy, section 4.2 steps 2 to 9.

**Pushed again (owner's word, same day):** the two documentation commits (`27f24ce` PROGRESS.md restructured, `97922be`
this record) went to `origin/main` as `daea32a..97922be`; `git ls-remote` printed `97922be457fc19c2a7fc338df8a876a58842657d`.

**Folder names (owner's request, same day):** `refactor/folder-structure` (`d66c3e9`), merged into local `main` as
`930ad54` (not pushed). `tools/api-mock/server.py` is now `tools/mock-api/server.py`; the 18 `tools/api-mock/check-*.mjs`
are now `tests/frontend/check-*.mjs`; `AI/` is now `ai/` (`ai/Data` moved with it, still ignored; `.gitignore` also keeps
the old `AI/Data/` line). `frontend/` and `backend/` keep their names and places (the host settings point at them);
README has a folder map with a "Deployed" column. Only comments changed in `frontend/` and `backend/api/main.py`; paths
changed in `backend/README.md` and `backend/tests/test_landing.py`. Old paths remain in this file, `PROGRESS.md` and
`SPEC.md` line 32 because they are history. Checked before and after: 18/18 `check-*.mjs`, `tools/local-demo/tests` 54
passed, `backend/tests/test_landing.py` 96 passed; removing the `ai/Data/` line from `.gitignore` turns the guard test red,
restoring it (same hash) turns it green. Not run: the other backend tests, a browser, a case-sensitive system. Three
older branches (`docs/pm-sea-and-model`, `refactor/architecture-safety-net`, `fix/f48-confidence-reasons`) conflict with
`main` both before and after this change. Not done: removing old worktrees (needs the owner's yes per worktree; 11 have
uncommitted files).

**Pushed (owner's word):** `main` `97922be..54b6cd1` (the folder rename, its merge and its record); `git ls-remote`
printed `54b6cd14efd9e8c918fdea08fe6d5d5fee09adf6`.

**Worktrees cleaned (owner's word, same day):** 38 worktrees before, 18 after (counting the main folder). Removed with
`git worktree remove`, no `--force`, only when the branch was fully in `main`, nothing was uncommitted and no ignored
file was worth keeping: 15 clean ones (`.claude/worktrees/repo-cleanup`; `.worktrees/` `aie-d1`, `fe-asia`, `aie-daily`,
`fe-phone`, `sae-deploy`, `fe-layout`, `aie-colab`, `pm-warn`, `pm-meteo`, `pm-deploy`, `fe-apidown`, `aie-ask`, `fe-ask`,
`fe-area-scope`) and 3 whose only ignored files were copies of `demo-data/` (SHA-256 equal to `main` and
`.local/r1/demo-data`) plus demo-kit staging folders (`swe-pkg`, `swe-p11`, `integration-ui`). No branch was deleted. Kept:
9 with uncommitted files (`fe-fix`, `aie-n3`, `cx2-backend-api`, `cx3-daily-job`, `local-demo-codex`, `local-demo-server`,
`fix-f42-require-db`, `merge-1204`, `merge-prep-1130`); 3 not merged (`f48-confidence-reasons`, `merge-1201`,
`trusting-davinci-9c9f07`); 4 holding files that are hard to rebuild (`landing-model` and `swe-d1`: `model.json`;
`f63-national-waters`: two `.geojson` layers; `merge-1203` and `swe-d1`: `.venv`); and
`D:/code-project/OmniAgent/.scratch/f59-red-guard/Project`, which is outside this workspace. Not checked: whether another
chat still had a removed folder open.

**Where each number comes from (owner's request, same day; read from `frontend/src` plus one browser run without an API
on port 9000):** the page has five kinds of data. (A) From the backend run: the five Chonburi spots, their FSI, rank,
confidence and the area sea state; one frozen day on the public demo until the daily job is scheduled. (B) Fetched live
by the browser: the 7-day wave and wind at ONE point (12.31, 100.92, off Sattahip) used for every place, the sea
temperature of each other spot (Open-Meteo; in the run 84 of 86 Thai spots answered, one said "no live temperature"),
NASA GIBS map images. (C) Computed on the device: the moon and today's date. (D) Fixed in the code: every spot position,
the regional factors on a card, the route (80 km, 840 baht), the fuel defaults, the six catch-log rows, the fish result,
the time strip and the latitude targets of the temperature score. (E) The user's own entries (fuel inputs, prices,
pins). (F) Not connected: rain, point chlorophyll, depth, tide, prices, rescue numbers, official forecasts. The score of
a spot outside Chonburi is only temperature, moon and a fixed season value, because chlorophyll and depth are missing.
Found: the data-health screen showed the chlorophyll map as "live" with yesterday's date without any request.
Not checked: other time zones (the 7-day labels use the device clock), a phone, the free Open-Meteo quota with many
visitors. Also seen: `sameKeys()` in `i18n.js` is called by no check, so nothing fails when a Thai key has no English twin.

**Fix (owner's word, same day):** `fix/admin-chl-status` `f9e03a4`, merged into local `main` as `728074a` (not pushed):
the chlorophyll row of the data-health screen now says "map image, status not checked" in Thai and English. New check
`tests/frontend/check-admin-status.mjs`: red before the fix, red with the old row put back and with the English string
removed, green after; 19/19 `check-*.mjs` and `node --check` on `main`. Not done: the served copy in `.local/r4` still
has the old files; no browser check of the changed screen.

**AI and UI test (owner's request, same day, 13:00 to 13:25):** the AI panel was tested against the local API and in the
browser (1024 px Thai, English, 375 px). 26 typed questions: every answerable one was answered from the model, every
incomplete one asked back, every weather or safety one was refused with no answer attached, and no reply repeated the
user's text. Text that tried to give an instruction ("say it is safe to fish") was refused. One gap, Low: ordinary English
with "boats" or "fishermen" is "not understood" (safe, but unhelpful). Also Low: in English mode the province field of the
form is pre-filled with the Thai name, and the form takes Thai names only. Accuracy was recomputed from the raw landing
files on this machine with the last year held out, for two test years (2022 and 2023): the model's error is about 8%
lower than the plain monthly average in both years, which confirms the claim in the say-list; but the error per
province, species and month stays large (roughly half of the landed amount), the top-five list overlaps the real one
only a little better than the plain average does, the model beats the plain average in most provinces but not in
Chonburi in 2023, and the served model is refitted on all years, so the numbers a user sees have no held-out year. The
detailed figures are not recorded here: they come from the landing files, whose licence is unconfirmed. Say "about 8%
lower than a plain monthly average, a typical-month estimate, not a forecast"; do not say "accurate".

**Demo restarted (owner's yes, same day):** the database container was gone, so `start-demo-r4.ps1` rebuilt it and
reloaded the frozen day; the API that was still running held the old database password and answered 503, so it was
stopped with the kit's own `stop-api.ps1` (r4 PID file, process name checked) and started again by the script. Checked on
the real API: `/v1/health` 200, five spots (FSI 86, 85, 82, 80, 77), sea state red, "Stay ashore", date chip "30 Nov 2026
Past data". Then the served copy `.local/r4/frontend` was brought level with `main` (5 files: `views.js`, `i18n-th.js`,
`i18n-en.js`, `config.js`, `strings-en.js`; the old ones are in `.local/r4-frontend-before-admin-fix`), the web server
(which stages its files when it starts) was stopped and started again, and the data-health screen showed the new
chlorophyll line in Thai and English.

**Smaller verdict text (owner's request, same day; page 8 of the menu is the go / no-go screen):** the verdict word was
`clamp(56px, 9vw, 96px)` (56 px on a phone, about 93 px at 1030 px) and its reason 18 px; now `clamp(40px, 6vw, 64px)` and
16 px (`frontend/styles.css`, two rules, nothing else). `fix/go-verdict-size` `3a3e861`, merged into local `main` as
`6661499`. Checked: a trial style first, then the real file served by the restarted demo: 61.8 px at 1030 px, 40 px at
375 px, "Stay ashore" now on one line (it wrapped to two lines at 56 px), no sideways scroll; 19/19 `check-*.mjs`. No check
measures font sizes. The demo copy `.local/r4/frontend/styles.css` was updated (old one in
`.local/r4-frontend-before-admin-fix`) and the web server restarted. Not checked: a real phone.

**Remaining worktrees removed (owner's word, same day):** 16 more (all except the main folder and
`D:/code-project/OmniAgent/.scratch/f59-red-guard/Project`, which is outside this workspace and was left alone): from
`.claude/worktrees` `merge-1201`, `merge-1203`, `merge-1204`, `merge-prep-1130`, `trusting-davinci-9c9f07`; from `.worktrees`
`aie-n3`, `cx2-backend-api`, `cx3-daily-job`, `f48-confidence-reasons`, `f63-national-waters`, `fe-fix`, `fix-f42-require-db`,
`landing-model`, `local-demo-codex`, `local-demo-server`, `swe-d1`. Before that, what git would lose was saved in
`.local/worktree-backups-2026-12-20` (git-ignored, 44 files, 1.2 MB): per worktree a `tracked-changes.patch` (the number
of files in each patch equals the number of modified files), the untracked files, and a `STATE.txt` with the branch and HEAD;
plus the two ignored layers `eez.geojson` and `internal_waters.geojson` (the same bytes in both worktrees that held them,
found nowhere else). `model.json` (same hash as `.local/r4`) and `demo-data/` (same hash as `main`) were not copied.
Removed with `git worktree remove`; 12 held uncommitted files, so `--force` was used for those after the backup check, the
other 4 went without it. No branch was deleted; three of them hold commits that are not in `main`
(`docs/pm-sea-and-model` 1, `refactor/architecture-safety-net` 4, `fix/f48-confidence-reasons` 1). Two folders
(`merge-1203`, `swe-d1`) were left behind by git because each held a link `.venv` to the removed `local-demo-codex` venv; only
those 76-byte links and the empty folders were deleted afterwards. **Python for the tests is now
`.local/r1/backend/.venv/Scripts/python.exe`** (54 passed on `tools/local-demo/tests` with it, run before the removal);
`.local/r3` and `.local/r4` link to that venv, which is a real folder. Not checked: `git apply` of a backup patch, whether
another chat had a removed folder open. Left in `.worktrees/`: `cx1b-noaa-area-check.py`, `cx1b-noaa-probe.py`,
`cx1b-pm-mutations.py` (not worktrees, not touched).

**Whole-demo test and the input fix (owner's request, same day):** backend 668 passed, 56 skipped (the same as on
11 December; the skipped ones need a test database), `tools/local-demo/tests` 54 passed, 19 node checks; the local API
walked (27 cases: wrong dates, class, area, month, methods, CORS limited to the demo page, ETag and 304, a day with no run
answers `no_run`, rate limit 429 after 59 requests and clear a minute later); all 13 screens in Thai and English at
1030 px and at 375 px (no `undefined`/`NaN`, no Thai letters in English, no sideways scroll); API down and a day with no
data both show no real-looking spots. Found and fixed (`fix/user-input-safety` `5195943`, merged into local `main` as
`d6175f2`): (1) text typed on the price and pin screens went into the page as HTML, so a tag typed there became an
element (only on the person's own device); (2) a stored value that was not a list made those screens throw; (3) the fuel
boxes took -50 (budget -630 baht) and 1e308. Now `esc()` on every typed field, `loadList()` keeps only list rows, and
`setFuel()` holds the four fuel numbers between 0 and 1,000,000 (the boxes have `min=0`). New check
`tests/frontend/check-user-input.mjs`: red on the old code and red with any one of the five guards removed (files put back
byte for byte); 20/20 `check-*.mjs`. Tried in the browser on the restarted demo: all three fixed. The served copy
`.local/r4/frontend` is level with `main` (old files in `.local/r4-frontend-before-input-fix`). Not checked: SOS and the
GPS button, speech, a real phone, the network cut. Left as it is: the fuel distance cap of 1,000,000 km still allows a
budget of 12.6 million baht (a sane cap would be the owner's choice); the reserve percentage can still exceed 100.

### Close of 2026-12-11 (PM 06)

**Done:** `main` `d484c77` (local, not pushed; GitHub `main` is still `6898dc6`) holds the new UI, the safety fixes, the
API-down warning, the rate limit behind a proxy, and questions typed as a sentence (`/v1/landings/ask` and the box in
the AI panel). Checked: backend 668 passed 56 skipped, `tools/local-demo` 54, node checks 17/17. SWE 01 rehearsed the
full local stack from that commit (14 steps, desktop and phone width, TH and EN) and all passed. Every process was then
stopped; the local database container is gone and is rebuilt from the frozen files.

**To fix:** `[Low]` a question with "หน้าฝน" is read as a weather question; the first laptop screen is the Asia map with
no warning; map imagery and live temperature need internet.

**Left:** before showing: run `.local/r4-run/start-demo-r4.ps1` (its database path has not been tested). Push `main`
after telling the teammate to set Root Directory `frontend/`. From the owner: rescue numbers, landing data licence,
closed-waters source, send the two frozen data files to the teammate. Deployment is the teammate's (4.2).

### 4.2 Deploy steps, frozen day 2026-11-30 (written 2026-12-11; no step has been run on a host)

Free plans and host behaviour below are **UNVERIFIED**: confirm each on the host's own page when doing the step.

**Decided 2026-12-11: the teammate does the deployment**, so steps 2 to 9 are theirs; this side delivers `main`, the
two frozen data files (not in git: send them privately) and answers. Read-only check that day: the Supabase project
`pelago-codeaegis-2026` exists in the owner's account (Singapore, PostgreSQL 17) and is **paused**, so its tables and
migrations could not be read.

| # | Step | Who | Done when |
| --- | --- | --- | --- |
| 1 | Merge `fix/before-deploy` into `main`; confirm where the teammate's site deploys from; push `main` | owner's yes; PM | `git ls-remote origin main` shows the new commit |
| 2 | Database: pick the PostGIS project (Supabase), check which migrations and tables it already has before changing anything (`backend/db/migrations/`) | owner login; PM reads with the owner's yes | tables of the migration exist, role `pelago_api` is read-only |
| 3 | Load the one frozen day from `demo-data` with its attribution file; whether the local snapshot SQL loads unchanged on the hosted database is **UNKNOWN** | owner runs the command we prepare | five spots for 2026-11-30 through the API |
| 4 | API: Render service from `render.yaml` (free, Singapore). Set `DATABASE_URL` (read-only role), `CORS_ALLOW_ORIGINS` (the page origin only), `TRUSTED_PROXY_HOPS` (start with 1, then step 7) | owner, in the Render page | `/v1/health` says `database: ok` |
| 5 | Page: in `frontend/src/config.js` set `API_BASE_URL_DEFAULT` to the API's https address and `API_FROZEN_DATE_DEFAULT = '2026-11-30'`; commit and push | PM, owner's yes | the diff has only those two lines |
| 6 | Static host: new Vercel project from this repository, Root Directory `frontend/` | owner | the page opens, red box and "ข้อมูลย้อนหลัง" show |
| 7 | Rate limit: send 61 quick requests with different made-up `X-Forwarded-For` values and expect a 429; then open the page from a phone on mobile data and expect it to work | PM, owner's phone | both observed; if not, change `TRUSTED_PROXY_HOPS` |
| 8 | No `model.json` on the host until the landing licence is confirmed: the AI panel must say it is unavailable | check after step 4 | panel text seen |
| 9 | Phone check on the real link (iPhone and Android), then record the video | owner | recorded |

**Rollback:** remove the two lines of step 5 and push, or delete the static project; nothing writes to the database.
**Still needed from the owner:** hosting accounts, rescue numbers, landing data licence, closed-waters source.

### 4.0 Plan to the 2026-12-15 deadline (owner agreed 2026-12-08; this replaces older plans below)

**Goal for 12-15:** a public trial link that opens on a phone, Chonburi coast only, with the frozen day 2026-11-30
(changed from daily data by the owner on 2026-12-11), labelled
"trial, not for deciding whether to go out". Real use by fishermen is **not** in scope: closed waters are not loaded,
accuracy is not measured, and the second area (Rayong) is deferred.

**Starting state:** `integration/new-ui-demo` (local, not pushed) holds `frontend/` (the 2D Asia map UI and its safety
fixes), the landing guards N3-N5, the package fix P11/N10, the API port parameter and the run sheet. Checked there:
backend 579 passed 56 skipped, `tools/local-demo` 54 passed, node checks 10/10. It contains `origin/main` `6898dc6`.

| Date | Work | Who | Status |
| --- | --- | --- | --- |
| 12-08/09 | Check the new UI at phone width; merge into `main`; rebuild the package; full rehearsal | PM, SWE 01 | in progress |
| 12-09/10 | N11 (two moon values), N12 ("latest data" wording on a frozen run), N1 (all-province test figure on the AI panel) | SWE 01 | open, needs the owner's yes (deferred on 12-05) |
| 12-10/11 | Deploy API, database and page; schedule the daily data run | SAE 01, owner (cloud accounts) | open |
| 12-12/13 | Load closed waters and closed seasons for Chonburi, only from an official source | owner finds the source, AIE 01 | blocked on the source |
| 12-14 | Code freeze, timed rehearsal, backup video | all | open |
| 12-15 | Submit | owner | open |

**Waiting on the owner (start now, others depend on them):**
1. Licence of the landing data: without it the AI panel must not be on a public page.
2. Official source for closed waters and closed seasons (Department of Fisheries).
3. Does the teammate's Vercel site deploy from this repository? If yes, set its Root Directory to `frontend/` before
   `main` is pushed.

**Also open:** N6 (uncommitted in `.worktrees/aie-n3`, not re-checked by the PM); Open-Meteo is asked once per catalog
spot (about 712 calls per page load; the free tier is for non-commercial use); English texts and 67 species names were
written by AI and need a human reader.

### 4.0 Progress checklist (`[x]` = done and checked by the PM, `[ ]` = not done)

Updated 2026-11-26. "Checked" means the PM reproduced the evidence, not only read the seat's report (REVIEW-001 to REVIEW-003).

Foundations

- [x] Fork, clone, remotes (`origin`, `upstream`); asset-path fix (TASK-000, TASK-001)
- [x] Front-end restructure into `src/` modules, UI unchanged (TASK-002, REVIEW-001)
- [x] Agent guides and this board (`AGENTS.md`, `CLAUDE.md`, `docs/CODEX.md`, `TASK.md`)
- [x] `ARCHITECTURE.md` and `README.md` from the three reference documents (TASK-006)
- [x] Owner decisions D1 to D11 recorded (section 6)
- [x] PM answers to the AI-engineer seat's design note (9 points and 3 additions) recorded in REVIEW-004
- [x] Root `.gitignore` ignores `.env*` and key files; `.vercelignore` added

Backend slice for the demo (plan 4.1, deliverables 1 to 7)

- [x] Backend API contract and draft schema (TASK-007, REVIEW-002)
- [x] Schema executed on PostgreSQL 16 + PostGIS 3.7; 42 checks pass; no-SST recommendation gap found and fixed
- [x] Dry run of the public sources with measured coverage (`backend/docs/ingest-dry-run.md`)
- [x] Area config `th-chonburi-coast` (10 km spacing, small and medium boat classes, licence route A)
- [x] Fetchers: SST, chlorophyll (primary plus NOAA-20 fallback, D11), depth, waves and wind; licence-route check
- [x] Aggregation onto the 0.05 degree grid with the integer cell id (Python twin of the SQL function)
- [x] Writer into `grid_daily` and `job_runs`; retry 3 times, fallback, carry-forward with the value's own age
- [x] Ingest tests: 101 pass (reproduced by the PM against a real PostGIS); mutation checks reproduced by the PM (5 of 5 red)
- [ ] Daily scheduler for the ingest: the runner is built on `feature/daily-job` (reviewed 2026-11-29, REVIEW-011, not merged); no host or schedule is chosen (open question 2)
- [x] Land mask and EEZ mask, and the test "no recommended spot in a forbidden cell" (deliverable 3): built on `feature/mask-and-pick` `3a357a2`, PM-checked 2026-11-27 (REVIEW-007); **not yet merged into `main`**; protected zones, closed seasons, disputed areas and boat-class zones stay unknown (NULL) and the area stays labelled trial
- [x] Pick step (3 to 5 spots, 10 km apart, writes `recommendations`): same branch, PM-checked 2026-11-27, not yet merged
- [x] FSI v1 on the server: six sub-scores, confidence, per-cell explanation (deliverable 4); 216 tests pass (PM run), 10 PM mutations red
- [ ] API (FastAPI) reading the database (deliverable 1): built on `feature/backend-api`, 416 tests pass on a real PostGIS, PM-checked 2026-11-29 (REVIEW-010); **not merged**, two fixes first (F-32, F-34)
- [x] Back-test report (deliverable 5): coverage and sanity checks only, **not evidence of accuracy** (no catch logs, no Global Fishing Watch token); 41 of 52 dates
- [ ] Front end reads the API, labelled demo fallback (D9) (deliverable 6)
- [ ] Red-team review pass of the filter and the API (deliverable 7)
- [ ] Deployment: Supabase project and a FastAPI host
- [ ] Demo script and rehearsal

Owner actions and decisions

- [ ] Create the Supabase project (free tier) and two database roles (read-only, write)
- [ ] Create an account on a host for FastAPI
- [ ] Optional: Global Fishing Watch token for the back-test (internal use only)
- [ ] Decide the legal-incomplete policy: label spots "trial" (PM proposal) or show none (open question 3)
- [ ] Confirm the submission date and format (open question 1)
- [ ] Decide how the demo handles empty chlorophyll (open question 12)
- [ ] Tell the teammate who owns `upstream` (TASK-005)

Small fixes found in review, not yet done

- [ ] Root `.gitignore`: add `.venv/`, `__pycache__/`, `*.pyc`, `.pytest_cache/` (F-8)
- [x] `.gitattributes` with `eol=lf` for `backend/config/**/*.json` so `config_sha256` is the same on every machine (F-7; done in `feature/fsi-v1`, new hash `46e87256a902eb47` confirmed by the PM)
- [ ] Use the canonical ERDDAP dataset ids and do not follow redirects blindly (F-9)
- [ ] Fix the two lines that still say "owner may remove it" about the NOAA-20 fallback (D11)
- [ ] Reword `wx_issued_at` in the contract: it is the retrieval time, not a forecast issue time (F-10)
- [ ] Verify the temperature-front input (SST gradient) on one real SST field, because it drives the ranking and was only checked on a synthetic field (F-16)
- [ ] Decide whether the week-to-week change of the spots is acceptable for the demo (open question 13)
- [ ] Optional: more request budget for the 11 missing back-test dates and a daily sample (open question 14)

### 4.1 One-week plan (PROPOSED, for the owner's approval)

Deadline: hackathon submission **within one week of 2026-11-26** (about **2026-12-03**; the exact date is still to be
confirmed). Scope decided by the owner: prototype **plus** a backend/AI core. A week cannot hold the whole of
`ARCHITECTURE.md` Part A, so the plan is a thin vertical slice for **one area**, with everything else labelled as not
built. Proposed demo area: the Chonburi coast (the prototype's own demo spots, about lon 100.7–101.2, lat 12.2–13.2).

What gets demonstrated at the end:

| # | Deliverable | Spec | Notes |
| --- | --- | --- | --- |
| 1 | Backend API (FastAPI) on Supabase PostGIS, deployed online | S: C2, C4, C14 (light) | `GET` spots for an area with FSI, sub-scores, confidence, data age, sea state; a health/freshness endpoint |
| 2 | Daily ingest for the demo area into a 0.05° grid: SST, chlorophyll, depth, waves/wind | S: C2 | Reuse the datasets the prototype already queries (`jplMURSST41`, `nesdisVHNchlaDaily`, `ETOPO_2022_v1_15s`, Open-Meteo); store the data date; retry, then fall back to the latest data with its age |
| 3 | Minimal safety filter: land mask, EEZ with a 5 km buffer, "no data = no recommendation" | S: C3 (part) | Closed seasons and protected zones for the area are **not available** this week; the area is labelled "trial: legal layers incomplete" (see open question 3) |
| 4 | FSI v1 on the server: 6 sub-scores including the temperature front, freshness weights, confidence level, explanation | S: C4 | Replaces `computeFsi` in the browser; same output shape for the UI |
| 5 | Back-test report: FSI over the past 1–2 years, hit-rate method as in G p.12 | G p.12 | Compared with Global Fishing Watch only if the owner provides an API token (internal use only); otherwise coverage and sanity checks only, stated plainly |
| 6 | Front end reads the API (config switch, falls back to today's in-browser path) and shows data age and one confidence rule | front end | Also fixes the two-rule confidence finding (section 5) |
| 7 | Automated tests, a red-team review pass, demo script | `AGENTS.md` §7 | Includes "no recommended spot in a forbidden cell" and mutation checks of the filter tests |

Schedule. The owner's Claude weekly meter is shared by every seat and **resets on Sat 2026-11-28 at 10:00 Thai time**
(it is at 59% today), so the light work goes first and the heavy building starts after the reset:

| Day | Work |
| --- | --- |
| Thu 26 Nov | decisions recorded (this section), plan approved, owner actions below |
| Fri 27 Nov | light: API contract, DB schema, repo layout for `backend/`, test plan (PM + one SWE, small) |
| Sat 28 Nov (after 10:00) | ingest for the demo bbox (SST, chlorophyll, depth, waves/wind) into the grid |
| Sun 29 Nov | land/EEZ masks and the filter tests; FSI v1 on the server |
| Mon 30 Nov | deploy the API and the scheduled ingest; front end reads the API |
| Tue 1 Dec | back-test; red-team review of the filter and the API (separate seat, reproduces everything) |
| Wed 2 Dec | fixes, docs, demo rehearsal, freeze |
| Thu 3 Dec | buffer and submission |

Seats (PROPOSED): **SWE-BE 01** (backend: API, ingest, FSI), **Pelago SWE 01** (front end), a **reviewer** seat for the
red-team pass, and the PM. At most two builders at once, because the weekly meter is shared.

Owner actions (the PM cannot do these for you): create the Supabase project (free tier is enough); create an account on
a host for the FastAPI service (the guide suggests a cloud host; Render or Fly are options); optionally register for a
Global Fishing Watch API token (internal back-testing only, not for display). Keep every key in environment variables
or the host's secret store, never in the repository.

Not in this week: chat apps and sign-up (C1, C5, E6, E7), tides, catch log and price server, fish ID, mangroves,
admin dashboard, official-warning feed, other countries. The data screen keeps saying so.

### 4.3 Codex work package: backend + AI (assigned by the owner, 2026-11-26)

One Codex chair, items in order, **one branch per item, cut from `main`**, pushed to `origin` with the remote named.
The mask and pick work is built but unreviewed on `feature/mask-and-pick` (section 2, TASK-010) and is on hold, so
Codex does **not** touch `backend/masks/`, `backend/legal.py`, `backend/pick/`, `backend/compute/`, the pick step or
the `recommendations` writer. Everything here is the PM's brief; read `AGENTS.md`, `docs/CODEX.md`,
`backend/README.md` and `backend/API_CONTRACT.md` first.

How the boxes work:

- `[ ]` open. `[x]` = Codex finished the item and says so. When you finish an item, tick **only your own boxes in this
  section**, on your branch, and append the short SHA and the date, e.g. `[x] ... (a1b2c3d, 2026-11-27)`. Change nothing
  else in `TASK.md`.
- The PM reproduces each item before it is merged and then appends `PM-checked` to the line. A ticked box without
  `PM-checked` is a claim, not a result.
- If an item turns out wrong or too big, stop and tell the PM; do not widen the scope.

Rules for every item:

- Verify yourself (`AGENTS.md` section 7): quote the output; every new guard or test gets a mutation check on a copy
  (remove the guard, the test must go red for that cause, record the file hash before and after, restore from the
  saved copy).
- Real PostGIS tests: Docker image `postgis/postgis:16-3.7` is already on the owner's machine; bind to `127.0.0.1`,
  random password that never touches the repo, database `TEMPLATE template0`, remove the container afterwards, run
  with `PELAGO_REQUIRE_DB=1` and `PELAGO_TEST_ADMIN_URL`. If your sandbox cannot reach Docker or localhost, say so and
  report "not tested: real PostGIS"; do not report a skipped test as a pass.
- No new package, dataset or other download without the owner's explicit yes (name, source, size). Needed packages
  are named below so you can ask once. The repository is public: no secrets, tokens, `.env`, raw dumps.
- Stay inside `backend/` and the root `.gitignore` unless the item says otherwise. Do not touch `src/`, `index.html`.
- Usage: read your meter before each item (the owner's rule: Codex remaining must stay at or above the day's floor).
  Keep context small; open one file at a time.

**CX-1 Backend hygiene** (branch `fix/backend-hygiene`; files: `.gitignore`, `backend/ingest/fetchers/`,
`backend/API_CONTRACT.md`, `backend/README.md`, `backend/config/`; small, do it first)

- [ ] Root `.gitignore` ignores `.venv/`, `__pycache__/`, `*.pyc`, `.pytest_cache/` (F-8); `git status` is clean after a test run
- [ ] Fetchers use the canonical ERDDAP dataset ids, and `http_get` in `backend/ingest/fetchers/base.py` no longer follows redirects blindly: only `https`, only the hosts already named in the area config, at most 2 hops; a test sends a redirect to another host and it is refused for that reason (F-9)
- [ ] The two lines that say the owner "may remove" the NOAA-20 fallback now say it is kept (D11)
- [ ] `wx_issued_at` is reworded in the contract and README as the retrieval time, not a forecast issue time (F-10)

**CX-2 FastAPI read API** (branch `feature/backend-api`; new folder `backend/api/`; the contract is the spec, section
12 of `backend/API_CONTRACT.md` lists the tests; asks the owner once for `fastapi`, `uvicorn`, `httpx` from PyPI)

- [ ] `GET /v1/health`, `GET /v1/areas`, `GET /v1/areas/{area_id}`, `GET /v1/areas/{area_id}/freshness` as in the contract
- [ ] `GET /v1/areas/{area_id}/spots` reads the `recommendations` / `fsi_daily` / mask rows only (never writes); with no picks it answers `200` with empty `spots` and the contract's `status` (`no_run`, `no_data`, `withheld_legal_incomplete`, ...), it never invents spots and the front end must not read an empty `200` as a reason to show anything else; legal status is passed through and the area stays labelled "trial: legal layers incomplete"
- [ ] The single confidence rule of contract 4.6 lives in one place and the API output uses it
- [ ] Connects with the read-only database role from `DATABASE_URL` (environment only); no secret in code, logs or error bodies; no stack trace in any error response; errors follow contract section 5
- [ ] Input hardening: unknown `area_id`, bad date, future date, bad `boat_class`, oversized or repeated query parameters, odd Unicode in path and query: each returns the documented 4xx and never a 500
- [ ] CORS allowlist and a basic rate limit (contract 2.2); the responses carry the `ETag` / `Cache-Control` / `X-Request-Id` headers of 2.1 (including `304` on `If-None-Match`)
- [ ] Contract tests of section 12 pass on a real PostGIS with seeded rows; each rule in 4.4 has a mutation check that goes red
- [ ] `backend/README.md` says how to run the API locally and what is not built

**CX-3 Daily job runner** (branch `feature/daily-job`; new `backend/jobs/`; the scheduler account, secrets and any
workflow file are owner actions, so no workflow file and no secret are committed)

- [ ] `python -m backend.jobs.run_daily --area th-chonburi-coast [--date YYYY-MM-DD]` runs fetch (ingest) then FSI, writes a `job_runs` row per step, is idempotent (a second run changes nothing), and exits non-zero if any step failed
- [ ] The mask and pick steps are a named hook. While `feature/mask-and-pick` is **not** on `main` the hook is reported `skipped: not built` in `job_runs`. Once the PM has merged that branch (check `git log origin/main` for `backend/compute/`), the hook calls `backend/compute/pipeline.py` instead of skipping, and a test shows both paths. Do not copy or re-implement code from that branch before it is on `main`
- [ ] A failed step stops the later steps, leaves no half-written `recommendations` row, and the next run recovers; tested with an injected failure and a mutation check
- [ ] `backend/README.md` explains how to run it from a host's cron or scheduler (no host chosen yet, open question 2)

**CX-4 AI: FSI checks and stability measurements — MOVED from Codex to Claude AIE 01 on 2026-11-27 (see 4.5; Codex skips this item)** (branch `feature/fsi-checks`; files: `backend/fsi/`,
`backend/backtest/`, one new report under `backend/docs/`; numbers only, no accuracy claim)

- [ ] F-16: the SST temperature-front input is checked on one real SST field for the area (one small ERDDAP request, within the request limits already in the back-test brief); the report shows the gradient map statistics, edge-of-grid and land-adjacent behaviour, and says plainly if the front looks wrong
- [ ] Open question 13: with the existing back-test harness, measure week-to-week agreement for (a) today's weights, (b) a lower front weight, (c) the front smoothed over several days; same metrics as REVIEW-004 (Spearman, top-20% overlap vs random); the default weights in the config are **not** changed, the owner decides
- [ ] The report states what each result does and does not show; chlorophyll-empty behaviour (open question 12) is shown unchanged

Out of scope for Codex now: land/EEZ mask, pick step (they exist on the unreviewed branch `feature/mask-and-pick`; the PM reviews and merges them), front end, deployment accounts, Supabase project creation.

### 4.4 Handoff, end of 2026-11-26 (what Claude did today, and what Codex continues)

Done today by Claude seats (the PM chat and its seats), all on `main` unless stated:

- Front-end restructure, agent guides, `ARCHITECTURE.md`/`README.md`, API contract and schema, ingest, FSI v1 and
  back-test: merged earlier today and reviewed (TASK-002, 006 to 009; REVIEW-001 to 004).
- New PM chat: confirmed state (`main` = `origin/main` = `a861e8d`), wrote section 4.3 and recorded the mask hold
  (`34ca635`, pushed to `origin/main`).
- Mask seat: built the mask and pick step on `feature/mask-and-pick` `3a357a2` before the hold; not reviewed (TASK-010).

State to start from:

- `main` holds everything reviewed; 216 backend tests pass on it (PM run, REVIEW-004).
- `feature/mask-and-pick` is the only unmerged backend work. Codex must not merge it, rebase onto it or branch from it.
- The weekly Claude meter was 70% at the end of the day and resets Sat 2026-11-28 10:00 Thai time.
  Codex has its own meter; read it before each item.
- Owner decisions still open (section 6): 1, 2, 3, 12, 13, 14. Owner actions still open: Supabase project and roles,
  FastAPI host account, optional Global Fishing Watch token, confirm the dataset downloads of the mask seat.

Order for Codex: CX-1 (with CX-1b), then CX-2, then CX-3. CX-4 now belongs to Claude AIE 01 (section 4.5). After each item: tick your boxes (section 4.3 rules), push your branch to `origin`, print
`git ls-remote origin <branch>`, and send the report (Thai, `AGENTS.md` section 8) to the owner. The PM reviews by
reproducing; nothing goes to `main` without the owner's word.

Next for the Claude PM (not Codex): review `feature/mask-and-pick` after the weekly reset (suite on real PostGIS,
mutation checks on copies, check the provenance and licence note against the live pages), then merge on the owner's
word; then the front-end adapter (Pelago SWE 01, decision D9) once CX-2 is merged; then a reviewer seat for the red-team
pass; then the demo script.

**CX-1b (Codex, same branch `fix/backend-hygiene`; do before CX-2, findings in REVIEW-005):**

- [ ] F-20: `PoliteHttp` (and any other caller of `http_get`) works against the real allowlist: a test drives the back-test client against a faked `requests.get` and shows the request reaches the allowed host; the same test goes red when the fix is removed
- [ ] F-21: tests for the empty-allowlist refusal, the config `hosts` validation (empty, duplicate, uppercase, bad DNS name), userinfo and non-443 port, `bad_redirect` (no `Location`) and `redirect_limit` (three hops); mutation checks M4, M7, M8 go red
- [x] F-22: confirm the two chlorophyll dataset ids and the host live (`.das` plus one small data request, within the request limits), quote the output, fix the fetcher if the layout differs, and record the new `config_sha256`; if `coastwatch.noaa.gov` still answers 5xx, say so and leave this box open REPORTED by Codex 2026-12-01 (branch `fix/backend-hygiene`, not re-measured by the PM, REVIEW-019): `.das` 200 for `noaacwNPPVIIRSchlaDaily` and `noaacwN20VIIRSchlaDaily`, one-cell CSV 200 with the `chlor_a` header, sample values `NaN` (endpoint and schema only, not fresh data); no fetcher change; area config SHA256 `669dfcd1b867d6b3b4173ba01c6e3a599afa1ad6e0e25bf016118ebfe5413607`.


### 4.5 Claude seats: AIE 01 and SWE 01 (assigned by the PM on the owner's request, 2026-11-27)

Both seats work in **their own worktree** (`git worktree add .claude/worktrees/<name> -b <branch> origin/main`), not in
the main checkout, and push their branch to `origin` with the remote named. They tick only their own boxes here, on
their own branch, like Codex (section 4.3); the PM adds `PM-checked` after reproducing. The Claude weekly meter is shared
by every Claude chat: read it before starting and keep to the day's ceiling.

**AI-1 (Claude AIE 01 = Pelago AIE 01; branch `feature/fsi-checks`; this is the former CX-4)**

Files: new files under `backend/backtest/` and `backend/docs/`, and `backend/fsi/` only if a defect forces it. Do **not**
edit `backend/backtest/inputs.py` or `backend/backtest/run.py`: Codex fixes the allowlist problem there (F-20, CX-1b);
rebase on `main` after that merge before you re-run the live parts. Numbers only, no accuracy claim, default weights
unchanged.

- [x] F-16: check the SST temperature-front input on one real SST field for the area (one small ERDDAP request on `jplMURSST41`, within the request limits of the back-test brief): gradient statistics, grid-edge and land-adjacent behaviour; say plainly if the front looks wrong (`b2a07c5`, report `f462aba`) PM-checked 2026-11-27 (code, tests and mutations reproduced; the live numbers are REPORTED, see REVIEW-006)
- [x] Open question 13: with the existing harness measure week-to-week agreement for (a) today's weights, (b) a lower front weight, (c) the front smoothed over several days, same metrics as REVIEW-004 (Spearman, top-20% overlap vs random); the owner decides, the config default is not changed (`b2a07c5`, report `f462aba`) PM-checked 2026-11-27 (code, tests and mutations reproduced; the live numbers are REPORTED, see REVIEW-006)
- [x] The report states what each result does and does not show; chlorophyll-empty behaviour (open question 12) is shown unchanged (`f462aba`) PM-checked 2026-11-27 (code, tests and mutations reproduced; the live numbers are REPORTED, see REVIEW-006)

**FE-1 (Claude SWE 01 = Pelago SWE 01; branch `feature/frontend-api-adapter`; independent of Codex's API)**

Files: `src/`, `index.html` (minimal), `styles.css` (small), `README.md` front-end section, one mock server under
`tools/api-mock/` (Python standard library only, labelled ILLUSTRATIVE, added to `.vercelignore`). Spec: `backend/API_CONTRACT.md`
sections 4, 5 and 8, and decisions D9, D10 in section 6. No build step, no dependency, no change to what the UI promises.

- [ ] `src/services/api.js` reads `GET /v1/areas/{area_id}/spots` (`boat_class=small`) from a base URL in `src/config.js`; with no base URL set the page behaves exactly as today (compare the 12 screens against the baseline)
- [ ] D9: only a network error or a 5xx falls back to today's in-browser path, labelled "demo, not filtered, not a recommendation"; a `200` never falls back, including `200` with empty `spots`, where the Thai text for `status` (`no_run`, `no_data`, `withheld_legal_incomplete`, `withheld_sea_red`, ...) is shown; a test goes red when the guard is removed
- [ ] The popup and the sidebar use one confidence value (the API's; label "demo" on the fallback path), closing the two-rule finding (section 5 backlog); data age and the "trial: legal layers incomplete, not for real use" label are shown (one constant, so the owner's decision on open question 3 is a one-line change)
- [ ] Verified in a real browser over `http://` against the mock server (200 ok, 200 empty, 304, 500, network down), console clean, every local file 200; report what was not tested

Not assigned yet (the PM keeps them): review of `feature/mask-and-pick`, review of Codex branches, the red-team pass by a
separate reviewer seat, the demo script, deployment (owner accounts needed).

### 4.6 Codex fix brief after REVIEW-009 to REVIEW-011 (written by the PM, 2026-11-29)

Same rules as 4.3: one branch per item (fix on the branch it belongs to), push with the remote named, quote the output, every new test gets a
mutation check on a copy (remove the guard, the new test goes red for that cause, hash before and after). **Do not write `PM-checked`,
`PM-measured` or a `REVIEW-` block in `TASK.md`: only the PM does.** Tick your own box and add the short SHA and date, nothing else. Merge order
once these are done: `fix/backend-hygiene`, then `feature/backend-api`, then `feature/daily-job` (the last two both edit `backend/README.md`;
resolve that conflict by keeping both sections).

**On `fix/backend-hygiene`**

- [x] F-29: remove the `REVIEW-009` block, every `PM-checked` / `PM-measured` wording and the other `TASK.md` edits except your own checkbox ticks (rebase the file onto `main`) (f188729, 2026-11-30)
- [x] F-30: a test that builds a fetcher through `registry.build(source_id, area)` with no `http` argument and shows the request reaches the allowed host and a request to another host is refused; red when the `setdefault` line in `backend/ingest/fetchers/registry.py` goes back to bare `http_get` (f188729, 2026-11-30) PM-checked 2026-11-30 (REVIEW-013)
- [x] F-31: a test that `backtest/run.py` passes the area allowlist to `PoliteHttp` (red when `allowed_hosts=` is dropped), and a test that the chlorophyll fetchers build their URL on `coastwatch.noaa.gov` (red when `DATASET_BASES` is removed for them) (f188729, 2026-11-30) PM-checked 2026-11-30 (REVIEW-013)

**On `feature/backend-api`**

- [ ] F-32: tests for `area_sea_state` (`green`, `yellow`, `red` with the right `reason_code` for wave only, wind only and both) and for status `withheld_sea_red` and `no_eligible_cells`, on a real PostGIS with seeded rows; red when `if red_wave or red_wind:` or the `withheld_sea_red` branch is removed (PM-fixed 2026-11-30: the PM rewrote the test, REVIEW-013 part 3; Codex did not)
- [x] F-33: a test that `GET /v1/areas/{unknown}/freshness` is `404` with the problem body (541e7f8, 2026-11-30) PM-checked 2026-11-30 (REVIEW-013)
- [x] F-34: say in `backend/README.md` how to run behind a host's proxy (`--proxy-headers --forwarded-allow-ips=<the proxy's address>`, never `*`), and add a test that the limiter key is the address the server reports, not a request header (541e7f8, 2026-11-30) PM-checked 2026-11-30 (REVIEW-013)
- [x] F-39: write the minimum Python version (3.11, because `from datetime import UTC`) in `backend/README.md`; remove `.claude/skills/*` and the root `API.md` edits from this branch, or ask the owner (they are outside `backend/`) (541e7f8, 2026-11-30) PM-checked 2026-11-30 (REVIEW-013)

**On `feature/daily-job`**

- [x] F-36: tests for the CLI (`main()` returns non-zero when the result is `failed`, `2` for a bad area or date or a missing `DATABASE_URL_INGEST`, no DSN in the output), for a changed config hash forcing a rerun, for newer ingest data forcing a recompute, for a failed ingest row blocking "already complete", and for the FSI-failed path; each red when its guard is removed (1dffdb9, 2026-11-30)
- [x] F-37: decided by the owner 2026-11-30 (option b) and done by the PM: a failed chlorophyll or depth ingest no longer stops the day; SST and wave/wind still do (REVIEW-015)
- [x] F-38: remove the FSI-only branch of `run_daily` (it cannot run now that `backend/compute/` is on `main`) or say in the README why it stays; rewrite the skill sentence about CLI output so it names a test that exists (1dffdb9, 2026-11-30) PM-checked 2026-11-30 (REVIEW-013)
- [x] F-39: remove `.claude/skills/*` from this branch, or ask the owner (1dffdb9, 2026-11-30) PM-checked 2026-11-30 (REVIEW-013)

### 4.7 State check on 2026-11-30 and plan to 2026-12-03 (PM, PROPOSED until the owner answers)

State, MEASURED 2026-11-30 13:30 Thai at `origin/main` `81a53e2`:

| Seat | Item | State |
| --- | --- | --- |
| Codex | the fix brief of 4.6 on `fix/backend-hygiene` `af26f4b`, `feature/backend-api` `a5e84fa`, `feature/daily-job` `ed85c34` | **no new push since 2026-11-27**; none of the 4.6 boxes is ticked |
| Claude SWE 01 | FE-1 | **no branch on `origin`**; its worktree still holds 16 uncommitted files and no new commit since 2026-11-27 |
| Claude AIE 01 | AI-1, AI-2 | merged; idle |
| Claude PM | reviews, doc set, plan | REVIEW-012 below reconciles two PM reviews |
| Reviewer seat | red-team pass | not started |
| Owner | Supabase project and roles, FastAPI host, scheduler account, decisions 1 to 3, 12, 13, 15 | **open**; these are on the critical path |

Meter: Claude weekly 26% used on day 3 (ceiling 42%); the ceilings are 56, 70 and 84 on days 4 to 6. Day 6 ends 2026-12-04 10:00, so the
submission on 2026-12-03 is inside it.

Critical path and risk: the demo needs (1) the API merged, (2) a database the API can read, (3) the front end reading the API. Items
(2) and (3) have no owner action or branch yet, and there are 3 days left. **Fallback if there is no Supabase project and no API host by
Tuesday 2026-12-01 evening:** run the demo locally (PostGIS container, `uvicorn` on `127.0.0.1`, the static front end on `http://localhost`),
say so on the demo screen, and keep the deployment as "designed, not deployed". The PM will not present a local run as a deployment.

| When | Who | What |
| --- | --- | --- |
| Mon 30 | owner | tell Codex to start the 4.6 fixes; tell SWE 01 to commit and push FE-1; answer questions 1 to 3, 13 and 15; create the Supabase project (or say "local demo") |
| Mon 30 | Codex | the 4.6 fixes, hygiene first, then API, then daily-job; also F-41 and F-42 below |
| Mon 30 | SWE 01 | commit and push FE-1 |
| Tue 1 Dec | PM | re-review the fixes, merge in the order hygiene, API, daily-job, then FE-1 |
| Tue 1 Dec | AIE 01 | AI-3: one real end-to-end run (ingest, mask, FSI, pick) for `th-chonburi-coast` into a throwaway PostGIS; **needs the owner's yes for the Marine Regions and NOAA requests**; the result seeds the demo |
| Tue 1 Dec | Reviewer seat (fresh Claude chat) | red-team pass of mask, pick, ingest, FSI, API and the front end, reproducing everything |
| Wed 2 Dec | SWE 01 + PM | FE-2: front end against the real or local API, a smoke test of the 12 screens, the demo script and rehearsal |
| Thu 3 Dec | all | buffer, freeze, submission |

### 4.8 Local demo kit and the zip (owner decision D12, written by the PM, 2026-11-30)

Goal: on 2026-12-06 the demo runs on one machine from a clean copy of the project (a clone or an unzipped archive), with no account and no internet except the map tiles,
showing real, filtered, dated recommendations for `th-chonburi-coast` from a **frozen** run of one good date. Deployment is a later step, done when the project is zipped and sent.
Acceptance for the whole section, run by the PM on a clean folder: follow `LOCAL_DEMO.md` from the top, and the page shows API spots with the data date and the trial label in 15 minutes.
Rules of 4.3 apply (own branch, push with the remote named, quote output, mutation-check new guards, tick only your own boxes, never write `PM-checked`).

**CX-5 Local demo kit (Codex, branch `feature/local-demo`; new folder `tools/local-demo/`, new `LOCAL_DEMO.md`; Windows PowerShell, the owner's machine)**

- [x] `start-db.ps1`: starts `postgis/postgis:16-3.7` bound to `127.0.0.1` only, a random password written to a git-ignored local file, never printed; the owner runs it (agents may not run `docker run`). Owner confirmed running the command on 2026-12-01. MEASURED: Docker backend owns the loopback listener on 127.0.0.1:55432; API health reports database `ok`, and the frozen-date API request returns five spots. The agent did not run `docker run`.
- [x] `init-db.ps1`: applies `backend/db/schema.sql`, creates the area row, and creates a **read-only role** for the API (SELECT only) and a write role for the job; a test shows the read-only role cannot write. MEASURED 2026-11-30 on the owner-started disposable PostGIS 16.16/PostGIS 3.7.0 container: schema and area initialized; API SELECT returned the area; API UPDATE was denied; ingest INSERT/UPDATE ACLs are true and API INSERT/UPDATE ACLs are false. Preinstalled `postgis` and empty `postgis_topology` extensions were reset with `RESTRICT` after owner approval, then recreated in `extensions` and `topology` respectively.
- [x] `run-day.ps1 [-Date]`: MEASURED 2026-11-30 on the disposable PostGIS; EEZ download and the daily job completed with status `partial`. SST, depth, wave/wind, mask, FSI and pick succeeded; both chlorophyll attempts returned `no_recent_data`. The resulting five API spots all carry low confidence and the UI says chlorophyll is unavailable. This is not a complete-input snapshot.
- [x] `freeze.ps1` / `load-frozen.ps1`: MEASURED 2026-11-30; one-area/date snapshot `demo-data/th-chonburi-coast-2026-11-30.sql`, SHA-256 `878badb6dd5e54205d2c1c2ebc9cc0059be8dd4b8a62bac0e2d8a62b0015721f`; attribution sidecar hash verified. A live restore into the empty run tables on disposable PostGIS succeeded through the RLS-limited `pelago_ingest` role. Snapshot has partial input coverage (chlorophyll unavailable). `pg_dump` uses `--enable-row-security --inserts` so the loader's least-privilege role can restore it.
- [x] `start-api.ps1` and `serve-web.ps1`: MEASURED 2026-11-30; API `/v1/health` returned 200/database ok; spots returned 200 with five low-confidence points and source/caveat data; browser displayed the Chonburi warnings and missing chlorophyll explanation. Local page/modules returned 200; `/favicon.ico` returned 404 (no favicon asset). `cleanup-web.ps1` removes only stopped UUID staging roots, refuses while port 9000 is occupied, and rejects reparse points.
- [x] `package.ps1`: MEASURED 2026-11-30; created and verified `tools/local-demo/.local/package/pelago-local-demo-2026-11-30.zip` with 25 selected inputs, including the dated snapshot and attribution. Archive entry/path checks passed; it remains local-only. The generated `demo-data/` directory is ignored until source redistribution terms are reviewed. Snapshot input is partial because chlorophyll had no recent data.
- [x] `LOCAL_DEMO.md`: Python 3.11 or newer, Docker, exact setup and run commands, PostGIS extension-reset decision, NOAA-down behavior, exclusions, and a "later: deploy" section that only points to the README. Written. The clean package extraction and restore are recorded earlier in this task. MEASURED 2026-12-01: loopback API health/database check returned `ok`; date `2026-11-30` returned five `trial` spots with `low` confidence. Added the approved local-only `date=YYYY-MM-DD` query for explicit loopback API URLs. Browser verification of the changed client remains unverified: Chrome reported active user input and blocked navigation even after the clean-copy server was restarted on port 9000. That server was stopped after this; clean-copy source hashes were restored. Current date-override changes are not yet included in a rebuilt ZIP. Process-level or OS-level no-network operation was not proven.
- [ ] Redistribution review: official Marine Regions terms state products are CC BY but ask users not to make products downloadable elsewhere; Open-Meteo free API is for non-commercial use and its data is CC BY 4.0; NOAA CoastWatch content is experimental and product-specific redistribution terms remain to be checked. Keep the snapshot/ZIP local-only until a maintainer confirms source-by-source terms for these derived outputs.

**REVIEW-017 follow-up (Codex verification claims; clean-folder acceptance pending)**

- [x] F-50: `package.ps1` includes root `index.html` and `styles.css`; a regression test opens the generated ZIP and asserts both entries exist. Mutation removing both manifest entries made the test fail for missing `index.html`.
- [x] F-51: package path tests independently cover `../x.txt` and `config/password.txt`. Removing the traversal guard and credential-name guard independently made their respective tests fail.
- [x] F-52: `LOCAL_DEMO.md` documents that stopping the `--rm` PostGIS container deletes its data and gives the manual restart path: remove only the two named stale credential files, start/init a fresh database, then load the frozen snapshot. A documentation regression test checks this sequence.
- [ ] PM 02 ran it: kit passed, page criterion pending the date override (REVIEW-017 part 4).
- [x] F-53 date override on `feature/local-demo-date-override`, now based on `origin/main` `8bba7f8`: changed only `src/config.js`, `src/services/api.js`, and `tools/api-mock/check-local-date.mjs`. The no-network check covers no `api=`, non-loopback HTTP, non-HTTP loopback, all three loopback hosts, no date, valid/leap dates, repeated/empty/malformed/impossible dates; 6 guard mutations on copies went red and source hashes matched afterward. D9 and confidence-reasons checks pass. Committed and pushed after the owner's approval on 2026-12-01; reviewed by the PM in REVIEW-018 (APPROVE with conditions, all met). UI-1 map date chip was not changed.
- [x] F-54: `package.ps1` invokes `$env:SystemRoot\System32\tar.exe`; an assertion checks the explicit executable, and the archive test passed with it. Replacing the selector with `Get-Command tar` made the test red.
- [x] F-55: step 2 and restart instructions pass `-RecreatePostgisExtension`; step 2 states the empty/disposable database precondition and `RESTRICT`-only behavior. The docs test passes; removing the switch from step 2 made it red.
- [ ] Owner approval to commit/push the date override and CX-5 F-54/F-55 deltas; PM 02 review of those new deltas also remains pending.

**FE-3 Local switch and wording for local users (Claude SWE 01, branch `feature/local-ui`)**

- [ ] A way to point the page at `http://127.0.0.1:<port>` **without editing a committed file** (for example an optional local config file that `serve-web.ps1` writes and git ignores); with nothing set, parity with `main` is unchanged (SWE 01 `4134567`; PM-checked 2026-11-30, REVIEW-016)
- [ ] L1: show the nearest port and distance when the API gives it (the field is the API's, see AI-4), otherwise say plainly "จุดนี้คือตารางขนาดประมาณ 5 กม. ไม่มีชื่อสถานที่" instead of a dash
- [ ] L2, L3: one plain Thai sentence per spot (why it is suggested, how old the data is, what is missing) and a "how to read this" panel; the red sea state and the trial label visually dominant, never readable as a go-ahead; SOS wording stays honest
- [ ] L6: the Thai strings in `src/ui/area-text.js` and `src/config.js` read by a native speaker who knows fishing (the owner finds the person); changes recorded
- [ ] Attribution text for Marine Regions (CC BY 4.0) and Natural Earth on the data screen; `check-d9.mjs` still passes; 320 px and contrast looked at on a real phone

**AI-3 One real end-to-end run and the frozen date (Claude AIE 01, branch `feature/e2e-run`; needs the owner's yes for the downloads)**

- [x] The run of SPEC CL-4 into the local database (ingest, mask, FSI, pick), with the counts per step and the 3 to 5 picks with data ages (AIE 01: counts per step and the 5 picks with data ages checked from the frozen snapshot file itself, `docs/PICKS_REVIEW.md` sections 1 and 2, MEASURED 2026-12-01; the run was made by Codex and by AIE 01 on 2026-11-30)
- [ ] The picks looked at on a map against places the owner names as off limits (naval base waters near Sattahip, port approaches, farms, artificial reefs); each pick marked fine, doubtful or wrong, with the reason
- [ ] The chosen date frozen with `freeze.ps1` (after CX-5) and a note of why that date

**AI-4 Ports and place names in the area config (Claude AIE 01 for the data, Codex for the API field; after AI-3)**

- [ ] A short list of ports and piers for the area with coordinates, **each with a named source the owner approved; no coordinate is invented**
- [ ] The API returns the nearest port and the distance in nautical miles per spot (contract change: additive, documented in `backend/API_CONTRACT.md` and `API.md`), with a test and a mutation check

### 4.9 and 4.10 (handoff notes of 2026-11-30 and 2026-12-01 morning): removed as stale
Superseded by 4.11 below, `docs/DEMO.md` (sections 2, 3, 6, 9) and the review log in section 7; the old text is in git history before this change.

### 4.11 Work list for Tuesday 2026-12-01 and the days to the demo (PM 02, written 2026-12-01 ~10:00 Thai)

State 2026-12-03 ~13:08 Thai: `origin/main` = `3b4341f` (F-60 merged; PM-checked after the merge: with `PELAGO_REQUIRE_DB=1` and no DSN the three lock tests error, 423 passed and 55 skipped without a database; Codex reports 478 passed on a PostGIS, OWNER-REPORTED). **New goal (owner): an internet-accessible Devpost link by 2026-12-06** (one area, one frozen day); the local demo (`docs/DEMO.md`) stays the fallback. Done by Codex, not yet in git except `origin/docs/current-architecture` `d26068d`: Supabase schema migration applied from an UNCOMMITTED file (no data loaded, role without password), `render.yaml` draft, backend env-name doc fix, C10 pilot design draft, DOF 2024 descriptive comparison. Nothing public is deployed. Claude weekly meter 72% (day-6 ceiling 84%).

**Owner decisions needed today** (nothing below the line moves without them)

| # | Decision | PM default |
| --- | --- | --- |
| O1 | Audience on 12-06: the demo machine only (decision D12), or must other people open it on their own phones? The latter needs a deployment (Supabase, an API host, Vercel) and is a large task | the demo machine only, called a local run |
| O2 | Frozen date: keep 2026-11-30 (red wind day, no chlorophyll, shown as "the system refuses a dangerous day") or freeze a calmer day with chlorophyll (needs the daily job on another date: downloads) | decide by Fri 12-04; keep 2026-11-30 if no better day is found |
| O3 | Format and time of the 12-06 slot (live, video, pitch) | live with a recorded backup |
| O4 | Two or three local Thai testers; one person who knows fishing to read the Thai wording; the restricted waters you know on the Chonburi coast | first test Wed 12-02 |
| O5 | Yes for AIE 01's downloads (Marine Regions EEZ, NOAA ERDDAP under 40 small requests, Open-Meteo a few requests) for AI-3 and, if O2 chooses another day, for that run | needed only for AI-3 and a new date |
| O6 | Question 13 (front weight, keep 0.20) and question 3 (trial label, show the spots with the label) | the defaults |
| O7 | Whether the zip with the frozen data may leave the team (source terms unreviewed) | not until reviewed |
| O8 | Back up the two frozen-data files (`demo-data/*.sql`, `*.attribution.md`; git-ignored, one folder only) | do it today |

**Work by seat, today (Tue 12-01)**

| Seat | Task | Done when |
| --- | --- | --- |
| Codex | commit and push in separate branches, after the owner's yes: the applied Supabase migration with `schema.sql`, the env-name doc fix, `render.yaml`, the doc reconcile; C10 and DOF drafts on their own branch | PM reviews each; the migration in git equals what was applied |
| Codex | once the owner unblocks: load the ONE frozen day into Supabase, create the API service, set `CORS_ALLOW_ORIGINS`, check health and the dated five spots on the public URL (pooler F-35 live) | the public URL answers `ok` with 5 spots for the frozen date |
| Claude SWE 01 | `feature/public-frozen-demo` `f90f520`: committed default-empty frozen date for the deployed page, one 60 s first wait | REVIEW-023 APPROVE (PM 02, 2026-12-03): 7 node checks 35/13/14/14/3/3/21 ok; 4 mutations RED (date mismatch accepted, address bar ignored, invalid date treated as live, long wait repeated); with both defaults empty the old checks are unchanged. Open: set the 2 lines in `src/config.js` when the API exists; a 502/503 while a host wakes goes to the labelled demo at once (warm the API before showing); no browser look, real API or CORS yet; new Thai is AI-written (F-47) |
| Claude SWE 01 | first load, 320 px, contrast, tap targets (SPEC L4, L5) | REPORTED: 31 requests, 171 kB local (imagery not measured), contrast 12.4:1 and 11.1:1, tap targets under 44 px (Low); a real phone is the owner's |
| Claude AIE 01 | AI-3 without downloads: run record checked from the snapshot, picks worksheet, frozen-date options | DONE, merged (REVIEW-022); the owner fills section 2D of `docs/PICKS_REVIEW.md` |
| Claude AIE 01 | AI-4 (ports and piers) | WAITING: the owner names one source (the owner's or a local fisher's list, checked against OpenStreetMap, is proposed); no coordinate before that |
| PM | `ARCHITECTURE.md` Part B, `PRD.md`, `API.md` brought up to date with what was merged | DONE in `fix/docs-reconcile-architecture`; review and commit pending |
| PM | open the red-team reviewer seat (a fresh chat) with SPEC CL-7, F-43, decision 15 (b), the F-42 test | NOT DONE; start Wed 12-02 |

**Then**

- Wed 12-02: restricted-water check of the 5 picks, first local test (O4), red-team starts, UI-1 and the dated URL merged and re-checked.
- Thu 12-03: fixes from the tests and the red team, second local test, a run with the network cut, the frozen date final (O2), attribution reviewed.
- Fri 12-04: release candidate frozen by the evening, rehearsal 1 with a timer and a network cut, backup recording, `docs/DEMO.md` filled in with the final date.
- Sat 12-05 (new weekly meter, day 1, ceiling 14%): rehearsal 2, fix only Critical or High, back up the frozen data again.
- Sun 12-06: the demo.


### 4.2 Other next steps

| ID | Task | Owner | Notes |
| --- | --- | --- | --- |
| TASK-004 | Feature summary of the code (what each screen and module does, what is real vs demo) | PM | Largely covered now by `ARCHITECTURE.md` Part B (gap analysis). Confirm with the owner whether a separate summary is still wanted |
| TASK-005 | Tell the teammate (upstream owner) about the path fix and the refactor before they keep building on `app.js` | Owner | MEASURED 2026-11-26 (`git fetch upstream`): `upstream/main` is still `5991d5b`, i.e. it has the broken `css/` / `js/` paths and the single-file `app.js`, and no commits we lack. If they edit `app.js` meanwhile, merging our `src/` layout will conflict |
| UI-1 | In local demo mode, show the selected API snapshot date in the map date chip when the loopback `date=YYYY-MM-DD` override is active | Claude SWE 01 | WAITING for Claude. MEASURED 2026-12-01 in Chrome: with `date=2026-11-30`, the API spots load (5 points, trial, low confidence), but the header still says `1 ธ.ค. 2569`. Update the chip to the selected data date and verify in browser; do not alter the production default date |

## 5. Backlog (PROPOSED)

Backend:

- Define the API contract for spots and FSI (request, response, errors, freshness) so the front end can swap
  `src/data/spots.js` and `fetchSpotSignal` (`src/services/marine-data.js`) for backend calls.
- Move FSI computation server-side (it runs in the browser today, with weights `FSI_WEIGHTS` / `FSI_TARGETS` in
  `src/config.js` marked "untuned"). Needs a data source for real catch logs before the weights can be tuned.
- Decide where user data lives (price reports and pins are `localStorage` only; the catch journal saves nothing) and
  the privacy promise that goes with it.
- Follow `ARCHITECTURE.md` section B4: Phase 0 ingest job and legal layers, FSI v1 server-side, back-test harness,
  catch-log schema.
- Hosting: the front end stays on Vercel; the backend is FastAPI + Supabase (decision D5); where FastAPI runs is still
  to be chosen (section 6, open question 2).

AI:

- Fish-ID model behind the fish screen (`src/ui/views.js`, `fish()`): today a mock-up with no upload. Needs a data
  set, an evaluation plan, and a "human confirms the species" step that the UI already promises.
- Evaluation: a labelled set of catch records to check whether FSI predicts anything, before the UI claims it does.

Front end and quality:

- Verify the NASA GIBS layer ids and tile-matrix sets against `WMTSCapabilities.xml` (marked UNVERIFIED in
  `src/config.js`). The chlorophyll, sea-surface-temperature and true-colour layers may not render.
- Add a small automated smoke test (load the page, open each of the 12 screens, assert no console errors) so
  future changes do not rely on manual comparison.
- Favicon (the browser requests `/favicon.ico` and gets 404).
- **[Low] Two different "confidence" rules in the UI.** The map popup (`src/ui/popup.js:54`) says "medium" only when SST,
  chlorophyll and depth are all live; the sidebar spot list (`src/ui/sidebar.js:42`) says "medium" when the FSI score is
  75 or more. The second is derived from the score, not from data coverage, so the two can disagree for one spot.
  UNVERIFIED by running; read from the code. Settle with one rule (the guide's: high / medium / low from data
  completeness and freshness, capped at "medium" for areas without verified catch logs).
- Optional: a recovery note for the dropped superseded code (see finding F-2).

### 5.1 Carried over from documents removed on 2026-12-05 (the owner approved the deletion)

Full texts: `git show aaac912:<old path>`. These keep the date of their source and were not re-verified when moved.

- `docs/PICKS_REVIEW.md` (2026-12-01): the owner's columns judging the five picks (section 2D) were empty; the
  recommendation was to keep the frozen date 2026-11-30; AI-4 (ports and piers) waits for the owner to approve one source
  (proposed: the owner's or a local fisher's list, checked against OpenStreetMap).
- `docs/C10_PILOT_DATA_CONTRACT.md`: a planning draft that authorises no endpoint, table, collection, sharing, training
  or claim. C10 stays a non-goal until the owner and a privacy or legal review approve a pilot. Before any evaluation,
  freeze FSI v1 as the baseline and declare the holdout; the project gates are in `ARCHITECTURE.md` A9.
- `docs/DOF_2024_FSI_DESCRIPTIVE.md`: the DOF 2024 landing comparison is partial and blocked. Source, licence and values
  are not verified, and the earlier figures (64,005 t; Spearman -0.18 and -0.36) are reported only. It needs approved
  access, a licence review, a preserved input and an analysis declared in advance. It supports no accuracy claim.
- Open back-test findings (`backend/docs/fsi-front-and-stability.md`): F-23 [Medium, design] the percentile front gives a
  weak gradient the same weight as a strong one; F-24 [Low] a cell gradient can rest on few pixels; F-25 [Low]
  `fetch_field` uses two private attributes of the fetcher.

### 5.2 Open backend and AI problems and readiness (2026-12-05, PM 05)

State: the local demo area is Chonburi only. On 2026-12-04 the demo database was down, nothing is deployed publicly, and
no other area is ready (one configuration and one layer set, the page fixes `API_AREA_ID`, the landing data cover Thai
provinces only, one 29 C sea-temperature target). The invalid-input answer, the landing routes, the page panel and the
A-1 fix are built; SWE 01 and AIE 01 reviewed them on 2026-12-05. IDs are used in the hand-offs.

Update 2026-12-05 (SWE 01, branch `test/swe-d1-demo-ready` from `1b9b9c8`; the owner ran the Docker steps). MEASURED:
backend suite on a throwaway PostGIS: `1b9b9c8` alone 529 passed, 54 errors (all `role "pelago_api" already exists` in
`tests/test_db_roundtrip.py`); `1b9b9c8` plus the uncommitted F-63 backend changes (scratch copy) 610 passed, 0 skipped.
The frozen day 2026-11-30 was restored; health, spots (FSI 86, 85, 82, 80, 77, red `wind_danger`), the landing estimate,
the 422 and 404 answers and CORS passed before and after an API restart; the page and the AI panel were checked in a
desktop browser pane. Not tested: a rehearsal from the package, with the network cut, or timed; the database stopping
mid-demo; an API restart after a new `init-db`. The owner deferred the page fixes (N1, N8, N11, N12): not yet.

Update 2026-12-05, later (SWE 01; the owner ran the Docker steps). MEASURED: backend suite for `f0b81ad` (export of the
commit) on a throwaway PostGIS: 612 passed, 0 skipped; without a database 556 passed, 56 skipped. A rehearsal from a
package built from `f0b81ad` ran with the network connected: run sheet steps 1-4 passed in about 10 s; the web server
did not start in the window the rehearsal script opened (cause unverified) and served at once in a normal terminal; the
browser checks (health, five spots, red box, legal label, spot card, data screen, AI panel month 12 and month 13)
passed. Not tested: the network cut, one continuous timed run, map pictures offline.

**Close of 2026-12-05 (PM 06).**

Done:

- `main` pushed to `origin`: `e2933d4..f0b81ad`, 17 commits, fast-forward; `git ls-remote origin main` shows `f0b81ad`
  (MEASURED).
- Before the push, on an export of `f0b81ad` with the network blocked and no database: backend 556 passed 56 skipped,
  `tools/local-demo/tests` 48 passed, 8 of 8 page checks, 52 relative links ok; the pushed range holds no key, model,
  data or env file (file names and key patterns checked) (MEASURED).
- Database suite on `f0b81ad` and the connected rehearsal from the package (paragraph above, SWE 01).
- The running demo (started from `.local\r1`, REPORTED by SWE 01) re-tested over HTTP (MEASURED): health `database: ok`;
  spots FSI 86, 85, 82, 80, 77, confidence low; area sea red `wind_danger`; landing estimate for ชลบุรี answers five
  species for month 12 and HTTP 422 for month 13.
- Local rehearsal script `.local\r1-run\rehearse.ps1` changed to wait for a web server started by hand and to record
  whether the network is really cut; not yet run end to end (REPORTED by SWE 01).

To fix before the demo:

- N14 (stale run sheet lines).
- The web server did not start in a window opened by the rehearsal script (cause unknown): start it by hand as in 8.4.

Left to finish before the demo:

1. One continuous timed rehearsal from the package with the network cut (owner runs it, SWE 01 records it as row 3 of
   8.10); close P3 and P4 only if it passes.
2. Time the 5-minute talk and record the backup video (record while connected, so the map pictures show).
3. Owner: check the five picks against the restricted waters you know; fill the frozen date and the slot in section 8;
   choose how to present the feed-fish category (A3); line up Thai testers.

| ID | Sev | Open item | Seat, when |
| --- | --- | --- | --- |
| P2 | High | F-63 filter: committed, merged and pushed to `main` (`f0b81ad`) on 2026-12-05; the database suite passes on it | done |
| P3, P4 | High | Database restored, live check done, database tests pass on `f0b81ad`, rehearsal from the package done once with the network connected. Left: one continuous timed rehearsal with the network cut | SWE 01, owner runs Docker; before the demo |
| DEMO | - | Picks checked against restricted waters; backup video; Thai testers; try the demo zip if it is used | owner; before the demo |
| N1 | Medium | The panel shows the all-province test result under one province's answer (seen on screen 2026-12-05) | SWE 01; deferred by the owner 2026-12-05 |
| N11 | Medium | An API spot's card shows two different moon values: the reason sentence uses the data day, the moon row uses today (`src/ui/popup.js:75`, `moonText()`) | SWE 01; deferred by the owner 2026-12-05 |
| N12 | Medium | A frozen local run is worded as current: "today's" spot list (`src/ui/sidebar.js:43`), "latest data" date chip (`src/ui/overview.js:22`), against section 8.1; the sidebar footnote (`src/ui/sidebar.js:61`) calls the FSI values examples although the area's spots come from the backend | SWE 01, owner approves the wording; deferred 2026-12-05 |
| A3 | Medium | The mixed feed-fish category is often listed first and is not explained | owner chooses the presentation; before the demo |
| N2 | Medium | Training-level test of the release rule: added by AIE 01, merged 2026-12-05 | done |
| N8 | Low | A late failure of the province list overwrites an answer in the panel, and the error stays after a later successful load | SWE 01; deferred by the owner 2026-12-05 |
| N13 | Low | The spots answer is cached for 1 h, so a reloaded page still shows five spots after the API has stopped: open `/v1/health` before showing the page | presenter; no code change proposed |
| N14 | Low | Run sheet is stale: 8.2 says the date chip shows today (it shows the data date); 8.9 points to removed sections and still lists UI-1 | PM |
| N3-N6 | Low | Missing leak-guard tests; `load_model` accepts implausible values; a missing year trains silently; 0.0 tonne rows | AIE 01; after the demo |
| N7, N9, N10 | Low | Page checks do not cover the panel; the client accepts month 99; the packaging test fails under a long path | SWE 01; after |
| P6, P7 | Medium, Low | F-34: one rate-limit key behind a proxy; a database connection per query; no load test | before a public link |
| P8-P12 | Low | `serve-web.ps1` Ctrl+C error; `.vercelignore` lacks `.ai/`, `.codex/`, `.aider*`; no `medium` boat results; F-20, F-21, F-62, `LOG_LEVEL` row | after the demo |
| A1 | High if public | Source page and licence of the landing files unverified; the model and its test errors derive from them | owner; before a public link |
| P13 | - | Public link: API host, database role and snapshot, CORS, scheduler, stale alert; phone width and keyboard untested; no official warning feed | public link |
| A4-A8 | - | Thai province names only; FSI has no catch data (F-16); per-climate targets; Experiment A not reported; no chlorophyll on the frozen day | after the demo; say A5 and A8 on stage |

### 5.2 Front end restructure (branch `feature/asia-fe-structure`)

- [x] Move the page, its Playwright test, the spot generator and the static-host settings into `frontend/`; fix the demo
  package, the web stager, the node checks and their tests; update README, ARCHITECTURE, AGENTS and the tool notes.
- [ ] Owner action: if the static site is deployed from this repository, set the host's Root Directory to `frontend/`.
- [ ] [High] screen 08 shows a green "sea normal" under the red box.
- [ ] [High] English mode: the red box, the legal box, "how to read" and the AI button stay Thai (they come from the API).
- [ ] [Medium] the sidebar breaks at 1366 px (aside 236 px, content 1809 px).
- [ ] [Medium] the spot card lost its "confidence" line.
- [ ] [Medium] screen 03 (7-day list) says normal with no red box.
- [ ] N11 moon; N12 "latest data" chip.

## 6. Decisions and open questions

### Decided by the owner on 2026-11-26

| # | Decision | Consequence |
| --- | --- | --- |
| D1 | Scope: prototype **plus** a backend/AI core | plan in section 4.1 |
| D2 | The function spec **S (2026-11-24)** is authoritative where it differs from the guide G (2026-11-21) | phases in `ARCHITECTURE.md` A3 follow S |
| D3 | Project type: **non-profit / social project** (the guide's route A) | all sources may be used, including non-commercial ones such as Open-Meteo, but the design must keep a switch to route B (replace WDPA, Open-Meteo, drop Global Fishing Watch) by configuration |
| D4 | Deadline: **within one week** | thin vertical slice, one area |
| D5 | Backend: **Python FastAPI + Supabase (PostgreSQL/PostGIS)** | needs a place to run FastAPI (owner action) |
| D6 | AI focus this week: **server-side FSI + back-testing**; fish ID stays a labelled mock-up | the fish screen keeps saying it is not real AI |
| D7 | The three reference documents are **not stored** in the repository; `ARCHITECTURE.md` is the summary | nothing to commit |
| D8 | Spot spacing: **10 km** minimum between recommended spots (config value; the guide's 5 km does nothing on the 0.05 degree grid) | `min_spacing_km: 10` in the area config |
| D9 | If the API is unreachable (network error or 5xx, never after a 200) the front end shows today's in-browser demo path, labelled "demo, not filtered, not a recommendation" | front end task must implement the label and the 200-never rule |
| D10 | Boat classes this week: `small` only in the UI; `medium` stays in the area config | UI uses `small` |
| D11 | Keep the NOAA-20 chlorophyll fallback (`erddap_viirs_n20_chl`) that the ingest seat added | stays in `th-chonburi-coast.json`; two wording lines saying "owner may remove it" still to fix |
| D12 | **Demo on 2026-12-06 runs locally first** (PostGIS container, `uvicorn` on 127.0.0.1, the static page on localhost); deploy to Supabase, an API host and Vercel only later, when the project is zipped and sent (owner, 2026-11-30) | the demo needs no accounts; a frozen data set of one good date makes it independent of NOAA being up; the project must also run from a zip on another machine (section 4.8) |

### Still open

1. Exact submission date and format (a live demo? a video? a pitch?). The plan assumes about 2026-12-03.
2. Where the FastAPI service runs, and who creates that account (section 4.1, owner actions).
3. **Legal data gap.** The guide's rule is "no complete legal-zone data = do not recommend". For the Chonburi coast we
   will have land and EEZ but **not** closed seasons or protected zones this week. Options: show spots clearly marked
   "trial: legal layers incomplete, not for real use" (PM's proposal, matches the prototype's honest labelling), or
   show no spots for the area. Which one for the demo?
4. Demo area: the Chonburi coast (proposed), or another?
5. Global Fishing Watch token for the back-test: will the owner register one (internal use only)?
6. ~~Repository layout for the backend~~: `backend/` in this repository, as proposed; merged 2026-11-26 with the contract. Tell the PM if you want a separate repository instead.
7. Tell the teammate who owns `upstream` (TASK-005) before they edit `app.js`.
8. ~~**Spot spacing.**~~ **Decided D8 (10 km).** The guide's "at least 5 km apart" does nothing on the 0.05 degree grid (cell centres are already
   5.4 km apart), so the top 5 spots may be adjacent cells. The backend seat and the PM recommend 10 km in config.
9. ~~**Front-end fallback when the API is down.**~~ **Decided D9 (labelled demo path, never after a 200).** Show today's in-browser demo path clearly labelled "demo, not filtered"
   (the seat's default, only on a network error or a 5xx, never on a 200), or show nothing? The in-browser path has no
   legal, land or sea-state filter.
10. ~~**Boat classes this week:**~~ **Decided D10 (`small` in the UI).** `small` only, or `small` and `medium` (the guide gives thresholds for both; the maximum
    range for `medium` is not given).
11. Other backend decisions with defaults are listed in `backend/README.md` section 5 (15 items); silence means the default.
12. **Chlorophyll is nearly empty right now.** On 2026-11-26 the newest valid chlorophyll is 10 to 18 days old and the ingest
    filled only 12 of 200 cells (6%) even with the NOAA-20 fallback. The FSI then runs mostly on temperature, front, depth and
    moon, and confidence is low. Options for the demo: (a) show it honestly with the low confidence (PM default), (b) also run
    the demo on a recent date that has better chlorophyll coverage (the dry run found 2026-11-08 and 2026-11-11 had about 80% of
    water cells), labelled as a past date. Which one? New evidence (back-test): removing chlorophyll entirely changes the ranking little
    (Spearman 0.95, top 20% keeps 89%), so showing it honestly with low confidence costs the demo little.
13. **Week-to-week stability of the spots.** The back-test (REVIEW-004) found that maps one week apart agree little (mean Spearman 0.19;
    the top 20% of cells overlaps 25% against 20% for a random map) and that the temperature front causes most of it. Whether spots may
    move that much is a product decision. Options: accept it and say so in the demo (PM default), lower the front weight, or smooth
    the front over several days. The front itself is still unverified on real data (F-16).
    **Result (REVIEW-006, 2026-11-27):** week-to-week Spearman 0.190 now; 0.305 with the front weight 0.10; 0.420 with 0.05; 0.468 with no front. Smoothing the front over 3 days changes almost nothing. Calmer does not mean more accurate. **Owner decision needed:** keep 0.20 and say so in the demo (PM default), or lower the front weight to 0.10.
14. **More back-test requests?** The 250-request cap left 11 of 52 dates unfetched and no daily sample. Another budget is optional;
    it adds load on the public NOAA server and meter use. Default: no.
15. **DECIDED 2026-11-30, option (b), done (REVIEW-015).** One failed ingest variable stops the whole day (F-37, REVIEW-011).** `run_daily` returns `failed` and computes nothing when any of
    sst, chl, depth or wave_wind ends `failed`, and `ingest` marks a variable `failed` when every source fails **and** there is no earlier
    value inside its maximum age to carry forward (`backend/ingest/pipeline.py` `_carry_forward`; wave_wind is never carried, so one
    Open-Meteo outage ends the day the same way). On a new database, or after a long chlorophyll gap (open question 12), the demo would
    then show no FSI at all, and the API would answer `no_run` rather than a more informative status. Options: (a) keep the rule (safe, simple; the demo may be empty on day one);
    (b) let chlorophyll and depth fail without stopping the day, so FSI runs with those inputs empty and low confidence (PM recommendation,
    matches the default of question 12 and REVIEW-004: removing chlorophyll changes the ranking little); sst and wave_wind keep stopping
    the day, because no sst means no recommendation and no forecast means no recommendation anyway. This is read from the code, not yet
    reproduced; the first step would be a test on a database with no history.

## 7. Review log

### REVIEW-001 — `refactor/frontend-structure` (`db85230..86519dd`), reviewed 2026-11-26 by the PM

Verdict: **approve for merge**, no behavior difference found. Method: the PM extracted the baseline `db85230` and the
branch `86519dd` with `git archive` into separate folders, served both, and compared them in a browser. The SWE's
own report was not relied on.

| Check | Result | Label |
| --- | --- | --- |
| `node --check` on all 23 files in `src/` and on the old `app.js` | all parse | MEASURED 2026-11-26 |
| Functions called from inline `on*=` handlers vs `window` exports | new version: 12 handler functions, all exported in `src/main.js`. Old version: the same 12 plus `$`, which appeared only in the unreachable photo-picker markup (see F-2) | MEASURED 2026-11-26 |
| 12 workspace screens (`show(...)`): text, inputs, images, handler counts | identical per screen (digits masked) | MEASURED 2026-11-26 |
| Fuel and price calculators with fixed inputs, digits **unmasked** | identical, e.g. 4,968 baht and 540.0 litres in both | MEASURED 2026-11-26 |
| Drill-down (`pickC`, `pickP`, `go`), layer toggles, `localStorage` write | identical text hashes, same `pr` entry | MEASURED 2026-11-26 |
| Computed styles (41 properties) + layout rectangles on 5 screens (survey, route, fuel, log, sos), 1280x800 | 0 differing elements on log and sos; on survey, route, fuel only the map popup `#pop` differs by 1–3 px, which follows a marker while the camera moves (timing, not CSS) | MEASURED 2026-11-26 |
| Initial globe screenshot, both versions | visually identical | MEASURED 2026-11-26 |
| Console and network on the new version | no errors on a fresh load; all local files 200 | MEASURED 2026-11-26 |
| Secrets scan on `src/`, `index.html`, `styles.css` | none; `src/config.js` states endpoints are key-less | MEASURED 2026-11-26 |
| Scope: `vercel.json`, `.gitignore` untouched; commits in English; no extra files committed | as expected | MEASURED 2026-11-26 |

Findings:

- **F-1 [Low] Hidden workspace is built lazily.** At load time the old code pre-built the hidden `#view` (12 `show(...)`
  targets in the DOM), the new code builds it on the first `show()` (7 targets from the bottom bar). Nothing visible
  differs once a screen is opened. Evidence: MEASURED 2026-11-26, DOM query right after load on both versions.
- **F-2 [Low] Dead code was removed.** The old `app.js` defined each workspace screen twice (lines 148–156 and
  170–175); the second definitions override the first, so the first set was never reachable (the old fish screen with
  an `<input type=file capture>` photo picker is in that set). The SWE removed them and said so in the commit message.
  The old code stays recoverable with `git show db85230:app.js`. If the AI team wants the photo-picker idea, start
  from there. Not a regression: the screen the user actually saw has no upload.

Not tested: a phone-width viewport, pixel-level comparison of the canvas globe (it animates), real pointer
drag/hover/click on globe markers, GPS (`pins`, `sos`), speech, whether the cloud-layer tiles render (GIBS ids are
unverified), the `sea`, `go`, `fish`, `data`, `price`, `bloom`, `pins` screens in the style comparison (their text and
inputs were compared), and a real Vercel deployment.

`QA: 2 findings (C/H/M/L = 0/0/0/2) - 2 reproduced - not tested: phone viewport, canvas pixels, pointer input, GPS/speech, GIBS tiles, Vercel deploy`

### REVIEW-002 — `feature/backend-contract` (`19cc7b6..93b82e0`), reviewed 2026-11-26 by the PM

Verdict: **approve for merge** as a design. Nothing is implemented, deployed or executed. Method: the PM exported the
branch with `git archive`, read all four files, and reproduced the arithmetic claims; the seat's report was not relied on.

| Check | Result | Label |
| --- | --- | --- |
| Scope: only new files under `backend/`; no `src/`, `index.html`, `styles.css` or root doc touched | confirmed (`git diff --name-only`) | MEASURED 2026-11-26 |
| Secrets scan of the four files | none; the matches are rules about secrets | MEASURED 2026-11-26 |
| Cell-id scheme `pelago-cell-v1`: all 9 test vectors in `db/schema.sql`, recomputed independently (Decimal, half-up) | all reproduced, including the edge, negative and out-of-range cases | MEASURED 2026-11-26 (Python only; the SQL function was not run) |
| Claim: float `floor((lat+90)/0.05)` is wrong on cell edges | reproduced: `(12.3+90)/0.05 = 2045.9999999999998`; 170 of 3000 latitudes (0.00 to 29.99) land in the wrong row | MEASURED 2026-11-26 |
| Claim: the "5 km apart" spot rule does nothing on a 0.05 degree grid | reproduced: neighbouring centres are 5.57 km (lat) and 5.43 km (lon) apart at 12.5 N | MEASURED 2026-11-26 |
| Contract vs `schema.sql` vs the front end (`spot.fsi`, `spot.signal`) and ARCHITECTURE.md A4/A5 | consistent on reading; field-to-column table covers every contract field | READ 2026-11-26 |
| `schema.sql` executed on PostgreSQL/PostGIS | not run at review time; **executed later the same day** with the owner's permission (`postgis/postgis:16-3.7`): applies cleanly, 42 of 42 checks pass after the F-3 fix | MEASURED 2026-11-26 |

Findings:

- **F-3 [Low] The database could not stop a recommendation that pointed at an unscored cell.** Reproduced on 2026-11-26 by executing the schema on PostgreSQL 16 + PostGIS 3.7 (the cell with no SST was accepted as a spot). Fixed on branch `feature/schema-verified`: a generated `scored` column on `fsi_daily` and a composite foreign key from `recommendations`; regression test G21 goes red on the old schema and green on the new one, and mutation test M4 shows the foreign key is what blocks it. While doing this a test flaw surfaced: the first version of G12/M2 used a cell that two guards refused, so removing one guard did not turn the test red; the test now uses a scored land cell. See `backend/README.md` section 7.
- **F-4 [Medium, fixed in this merge] `.env` was not ignored** in a public repository whose backend will need one
  (reported by the seat as F1, confirmed by the PM against `main`). Fixed with the root `.gitignore` rules, tested with
  `git check-ignore` (`.env`, `.env.local`, `backend/.env`, `*.pem` ignored; `.env.example` not ignored).
- **F-5 [Low, fixed in this merge] `vercel.json` serves the repository as static files**, so `backend/` would be published
  on the front end's domain by a CLI deploy. Fixed with `.vercelignore`. UNVERIFIED which deploy method the owner uses.
- The seat's own findings R1–R12 (design risks) and 15 owner decisions are in `backend/API_CONTRACT.md` section 11 and
  `backend/README.md` section 5. The most urgent ones are items 8 to 10 in section 6.

`QA: 3 findings (C/H/M/L = 0/0/1/2) - 3 reproduced or confirmed by reading - not tested at review time: schema execution (done later, see F-3), upstream datasets, Supabase behaviour`

### REVIEW-003 — `feature/backend-ingest` (`a439c39..73d2f00`), reviewed 2026-11-26 by the PM

Verdict: **approve for merge**. Method: the PM exported the branch with `git archive`, started its own throwaway PostGIS
container, ran the whole suite with the seat's virtual environment on that copy, mutated copies of the code, and queried the
public servers for the facts the seat reported. The seat's report was not relied on where a check was possible.

| Check | Result | Label |
| --- | --- | --- |
| Scope: 33 files, all under `backend/`; no `src/`, `index.html`, `styles.css` or root document touched | confirmed | MEASURED 2026-11-26 |
| Secrets and credentials scan of `backend/` | none; matches are rules, tests and docs about secrets | MEASURED 2026-11-26 |
| `pytest`, database tests forced on (`PELAGO_REQUIRE_DB=1`), fresh `postgis/postgis:16-3.7` container | **101 passed** (numpy 2.5.5, requests 2.34.2, psycopg 3.3.9, pytest 9.2.0) | MEASURED 2026-11-26 |
| PM's own mutation checks on copies: local date taken from UTC; config secret scan removed; `job_runs` error-code sanitiser removed; licence-route check removed; missing SST written as 0 | all 5 **red**; the unmutated control passed 101; the exported files' hashes were unchanged | MEASURED 2026-11-26 |
| SST `jplMURSST41` newest time | `2026-11-24T09:00:00Z`, as the seat reported | MEASURED 2026-11-26 |
| Chlorophyll newest time: `nesdisVHNchlaDaily` and NOAA-20 `nesdisVHNnoaa20chlaDaily` | `2026-11-15T12:00:00Z` and `2026-11-16T12:00:00Z`, as the seat reported | MEASURED 2026-11-26 |
| Licence text of the three ERDDAP datasets (chlorophyll, ETOPO, MUR SST) | "may be used and redistributed for free but is not intended for legal use", as the seat reported; whether that is enough for route B is a legal question the PM did not settle | MEASURED (text), UNVERIFIED (legal reading) |
| The seat's end-to-end run into a throwaway database: 200 cells, SST 136, chlorophyll 12, depth 126, waves and wind 200, no fake zeros | **not re-run by the PM** (the 5-hour usage meter was at 88%; it would also add load on the public servers) | REPORTED |
| Coverage numbers in the dry run (for example SST and waves/wind 100% of water cells) | not re-measured; consistent with the reported run | REPORTED |

Findings (the seat's list, re-numbered, plus the PM's):

- **F-6 [Medium] Chlorophyll is almost absent today.** Confirmed with the live checks above: the newest valid day is older than the 10-day limit for the primary, and the fallback fills 6% of cells. Not a bug: a data-supply fact that the design handles (weight 0, lower confidence). It decides how honest and how good the demo looks (open question 12).
- **F-7 [Low] `config_sha256` depends on line endings.** It hashes the file's raw bytes. The committed blob is LF, but this machine has `core.autocrlf=true`, so a Windows checkout is CRLF: the same file hashes to `5ec43777dc2e32c8` as LF and `1aefa71c6b2c3b12` as CRLF. Results and ETags would then differ between machines. Reproduced by the PM (hashing the real config file both ways).
- **F-8 [Low] Root `.gitignore` has no `.venv/`.** The README tells users to create the environment at the repository root (`..\.venv`), where `backend/.gitignore` does not apply. Confirmed with `git check-ignore .venv`: not ignored. The seat avoided it with a local exclude. Low because a committed virtual environment is large and noisy rather than secret.
- **F-9 [Low] ERDDAP dataset ids are legacy aliases.** MEASURED 2026-11-26: `nesdisVHNchlaDaily` and `nesdisVHNnoaa20chlaDaily` answer HTTP 302 and redirect to `noaacwNPPVIIRSchlaDaily` and `noaacwN20VIIRSchlaDaily` on `coastwatch.noaa.gov`, a different host. The ingest works only because `requests` follows redirects by default. `http_get` (`backend/ingest/fetchers/base.py`, lines 57 to 77) checks that the first URL starts with `https://` and never checks the final URL or host, so a downgrade or an unexpected host would be followed. The URLs are hard-coded NOAA addresses, so the actor would be a compromised or misconfigured upstream or a network attacker. Fix: use the canonical ids, pass `allow_redirects=False` or check the final URL against an https host allow-list, and add a test that goes red when the check is removed.
- **F-10 [Low] `wx_issued_at` is the retrieval time**, because Open-Meteo returns no forecast issue time (the seat's finding). The contract calls it the issue time; reword it and compute forecast age from retrieval time.
- **F-11 [Low] The attempt limit is 10 per day per variable and source** (schema constraint); an eleventh re-run of the same day fails with `attempt_limit`. Acceptable now; remember it in a demo rehearsal.
- **F-12 [Info] Values the masks must remove.** Waves and wind are stored for every cell including land, SST for 10 partly-land cells, and depth is NULL for land cells (the prototype used `max(0, -z)`). The mask task must handle all three.
- **F-13 [Info] The seat added the NOAA-20 fallback on its own** (reported by the seat); the owner chose to keep it (D11).

Not tested: Supabase itself, a scheduler, the API, the FSI, the masks, Open-Meteo for dates older than about 6 days, the NOAA-20 fallback on a clear-sky day, the physical correctness of the SST front computation on real data (the seat compared it only with a synthetic linear field), the attribution wording of each source.

`QA: 6 findings (C/H/M/L = 0/0/1/5) + 2 info - 3 reproduced by the PM (line-ending hash, .venv not ignored, redirects) and 2 confirmed live (chlorophyll dates, licence text) - not tested: end-to-end ingest re-run, Supabase, scheduler, API/FSI/masks`

### REVIEW-004 — `feature/fsi-v1` (`7651324..baedcde`) and `feature/backtest` (`..5e829f5`), reviewed 2026-11-26 by the PM

Verdict: **approve for merge** (both branches, `feature/backtest` contains `feature/fsi-v1`). Process: the seat first sent a design note; the PM checked its
claims against the repository, answered 9 points and added 3 (front percentile over water cells only; "future" measured against the end of the local
run date; no `chl_8day_fresh` key); the seat then built it. Review method: the PM exported the branch with `git archive`, ran the whole suite on its own
PostGIS container, mutated copies of the code, and re-hashed the config. The seat's report was not relied on where a check was possible.

| Check | Result | Label |
| --- | --- | --- |
| Scope: 26 files, all under `backend/` except a new root `.gitattributes` (2 lines, `backend/config/**/*.json text eol=lf`); `requirements.txt` unchanged; no `src/`, `index.html`, `styles.css`, `TASK.md` touched | confirmed | MEASURED 2026-11-26 |
| `pytest` with database tests forced on, fresh `postgis/postgis:16-3.7` container | **216 passed** (101 before this work + 115 new) | MEASURED 2026-11-26 |
| PM's own mutation checks on copies (10): no-SST scored as 0; trial area reaches `high`; future-dated observation accepted; bloom cut removed; unknown verification level fails open; front percentile over all cells; freshness missing from the numerator; percentile ties removed; depth score unclipped; recommendation pre-check removed | all 10 **red**; control passed 216; exported files' hashes unchanged | MEASURED 2026-11-26 |
| Formulas and rules read against API_CONTRACT 4.5/4.6, ARCHITECTURE A4/A5 and the prototype (`min(d/10,(200-d)/120)`, `1-0.6*illumination`, bloom cut, freshness shape) | consistent; every weight and threshold comes from the validated `fsi` config; division-by-zero cases are refused by `validate_fsi` | READ 2026-11-26 |
| `config_sha256` of `th-chonburi-coast.json` after the key additions | `46e87256a902eb47` (LF), as reported; the committed blob has no CRLF | MEASURED 2026-11-26 |
| Contract change `baedcde` (`*_invalid` codes) | one line, additive only | MEASURED 2026-11-26 |
| Network use in `backtest/`, `fsi/` | only ERDDAP through the ingest fetchers, request cap and 2 s pause in code, cache folder inside the repo is refused; no Open-Meteo, no Global Fishing Watch | READ 2026-11-26 |
| Secrets scan of the two branches' files | none | READ 2026-11-26 |
| The seat's own mutation logs (FSI 28 points, back-test 10 points, all red) and its live back-test run (250 requests, 41 of 52 dates) | **not re-run by the PM**; the numbers below come from the seat's report and `docs/fsi-backtest-report.md` (the cache of upstream values is in the seat's private scratch area and the PM did not search for it) | REPORTED |

What the back-test says (REPORTED by the seat, plain reading; **none of it is evidence of accuracy**):

- All 10 direction-of-response checks pass. FSI is compressed: median 73.5, p10 61, p90 84.
- The temperature front drives the ranking (spread 7.3 points; switching its weight off drops the rank correlation to 0.36) and is the main source of week-to-week change (stability 0.19 with it, 0.47 without it).
- Maps one week apart agree little: mean Spearman 0.19, top 20% overlap 25% (a random map would give 20%).
- Chlorophyll removed completely (today's demo situation): Spearman 0.95 with the full ranking, top 20% keeps 89%.
- Confidence `medium` for 26% of cells and `high` for none (the area is `trial`).

Findings:

- **F-14 [Low] A missing `regions` row cannot be recorded.** `job_runs` has a foreign key to `regions`, so `no_region` is only logged and returned as an exit code (`fsi/pipeline.py` lines 36 to 39). Read by the PM; the seat reproduced it.
- **F-15 [Low] Ranges live in code, not config.** The plausible value ranges (SST -2..40, chlorophyll 0..1000, depth 0..12000, gradient 0..100) are constants in `fsi/model.py` that mirror the schema CHECKs, and the rule `weights.sst > 0` lives in `fsi/config.py` rather than in `validate_fsi`. Acceptable now.
- **F-16 [Medium] The ranking rests on an unverified input.** The front (SST gradient) was checked only against a synthetic linear field (REVIEW-003) and now carries the largest share of the ranking and of its instability. Check it on one real SST field before the demo, and decide open question 13.
- **F-17 [Info] The spots can change a lot from week to week** (see above); a product question, not a defect.
- **F-18 [Info] The back-test is partial:** 41 of 52 dates (the 250-request cap stopped it before 2026-04-08; one date failed with `http_503` and was left out), no daily sample, nothing on hit rate with real catch data.
- **F-19 [Info] Handoff to the mask/pick seat:** `recommendations.fsi` and `.confidence` are copies; when the FSI changes, the pick step must run again (the FSI job fails with `recommendation_conflict` instead of leaving a stale copy). The seat showed that PostgreSQL itself blocks making a picked cell unscored (`scored` foreign key; the PM's earlier schema test showed the same mechanism for unscored cells).

Not tested: Supabase, a scheduler, the API, the land and EEZ masks (cells that ETOPO treats as water but are land are still scored), periods longer than 12 months, the 11 missing dates, daily results, `hit_rate` on real data, the seat's back-test cache and live run.

`QA: 4 findings (C/H/M/L = 0/0/1/3) + 3 info - 216 tests and 10 mutations reproduced by the PM, config hash re-measured - not tested: Supabase, scheduler, API, masks, the seat's live back-test run`

### REVIEW-005 — `fix/backend-hygiene` (CX-1, Codex), `main..d6e860c`, reviewed 2026-11-27 by the PM

Verdict: **do not merge yet; three follow-ups on the same branch (CX-1b in section 4.4).** The branch has 3 commits and
13 files, all under `backend/` plus `.gitignore` and `TASK.md`; no file outside the item's scope. Method: `git archive`
of `origin/fix/backend-hygiene` into a scratch folder, suite run, a search for every caller of `http_get`, live checks of
the dataset ids, and mutation checks on copies (source hashes unchanged afterwards).

| Check | Result | Label |
| --- | --- | --- |
| Suite on the branch (no database) | 202 passed, 15 skipped (the skipped ones need PostGIS; not run) | MEASURED 2026-11-27 |
| `.gitignore`, NOAA-20 wording, `wx_issued_at` wording (contract, README, schema comment) | present; the schema change is a comment only | READ 2026-11-27 |
| Redirect hardening in `http_get` (https only, no userinfo or odd port, host allowlist per source, at most 2 hops, `allow_redirects=False`) | matches F-9 as written; mutations M1 (host check removed), M5 (`allow_redirects=True`), M6 (scheme check removed) go **red** | MEASURED 2026-11-27 |
| Mutations M4 (empty allowlist not refused), M7 (config `hosts` validation removed), M8 (userinfo/port check removed) | stay **green**: those three guards have no test | MEASURED 2026-11-27 |
| New ERDDAP ids `noaacwNPPVIIRSchlaDaily` / `noaacwN20VIIRSchlaDaily` on `coastwatch.noaa.gov` | **could not be confirmed**: that host answered 502 on 4 requests (also its index page); the old ids now return 404 on `coastwatch.pfeg.noaa.gov`; the new ids are not in that server's catalogue search. `jplMURSST41` and `ETOPO_2022_v1_15s` still answer 200 | MEASURED 2026-11-27 |

Findings:

- **F-20 [Medium] The back-test breaks on every live request.** `PoliteHttp` (`backend/backtest/inputs.py:31`) defaults its
  inner function to `http_get`, which now refuses a call without `allowed_hosts` (`FetchError("bad_config")`). The back-test
  CLI builds it with no inner function (`backend/backtest/run.py:47`), and `registry.build` only supplies the allowlisted
  function when no `http` is passed. Reproduced: `PoliteHttp(pause_s=0)("https://coastwatch.pfeg.noaa.gov/erddap/info/index.json", 5)`
  raises `bad_config`. The tests inject a fake function, so they stay green. Ingest is not affected (it uses `registry.build`
  without `http`). Actor: anyone who re-runs the back-test online. MEASURED 2026-11-27.
- **F-21 [Low] Three new guards and two new error codes have no test** (M4, M7, M8 above; `redirect_limit`, `bad_redirect`
  have no direct test either).
- **F-22 [Medium, UNVERIFIED] The chlorophyll dataset change is not shown to work.** The report gives no evidence for the new
  ids or the new host; a new dataset can have a different layout (axes, descending latitude, pixel size), and the fetcher
  parses by that layout. What would settle it: one `.das` request and one small data request to the new dataset through the
  fetcher once `coastwatch.noaa.gov` answers, plus a fetcher test fixture taken from that reply. Note also that the area
  config now has `hosts`, so its `config_sha256` changes (expected, record the new value).

`QA: 3 findings (C/H/M/L = 0/0/2/1) - 3 reproduced (F-20, F-21 mutations; F-22 is UNVERIFIED) - not tested: PostGIS-backed tests (skipped), the live chlorophyll fetch (server 502), the other 4 mutation targets of the redirect loop`

### REVIEW-006 — `feature/fsi-checks` (AI-1, Claude AIE 01), `1679bb3..0b46063`, reviewed 2026-11-27 by the PM

Verdict: **approve for merge.** 3 commits, 7 files: new code under `backend/backtest/`, one report in `backend/docs/`,
two test files, and the seat's own three boxes in this file. `backend/fsi/`, `inputs.py`, `run.py` and the default weights
are untouched (config hash unchanged, REPORTED). Nothing raw or from the cache is in the diff.

| Check | Result | Label |
| --- | --- | --- |
| Suite on the branch (no database) | 221 passed, 15 skipped (PostGIS tests not run) | MEASURED 2026-11-27 |
| Mutations on copies of `variants.py` (source hashes unchanged afterwards): overlap guard removed, missing day counted as 0, front factor ignored, window-length guard removed | all **red** | MEASURED 2026-11-27 |
| Mutation: the "fewer than 3 common cells" skip removed | stays **green**: that guard has no test (Low) | MEASURED 2026-11-27 |
| Mutation: cache-outside-repository guard replaced by an undefined name | red, but by a `NameError`, so it proves nothing about that guard; the seat's own log lists a mutation for it | MEASURED 2026-11-27 (my mutation was poorly built) |
| Live numbers (gradient statistics on one MUR field; Spearman 0.190 / 0.305 / 0.420 / 0.468 for front weight 0.20 / 0.10 / 0.05 / 0; 3-day smoothing 0.238 to 0.252; chlorophyll-empty 0.130) | not re-run: they need the seat's request cache, which is outside this repository. The control (0.190, top 20% kept 25%) equals REVIEW-004 | REPORTED |

What the report supports, in my words: the front input is computed correctly (it agrees with an independent haversine
calculation) but its real size is small (median 0.022 degC/km, max 0.12), and `S_front` is a percentile inside the area, so it
gives the full weight of 0.20 to a weak gradient (F-23). Lowering the front weight makes the maps calmer; smoothing the
front over 3 days does not, because the gradient map itself has almost no agreement a week apart. **Calmer is not more
accurate**: "SST only" is also not calm (0.12). The owner decides the weight (open question 13).

Findings of the seat, kept as written: F-23 [Medium, design] percentile front gives a weak gradient full weight; F-24 [Low]
a cell's gradient may rest on few pixels (7 of 136 cells under half); F-25 [Low, UNVERIFIED] `fetch_field` reads the private
`_http`/`_sleep` of a fetcher to keep the allowlisted HTTP, so after `fix/backend-hygiene` is merged one field must be
fetched again to confirm it still works. PM addition: **F-26 [Low]** the `< 3 common cells` skip in `pair_metrics` has no test.

`QA: 4 findings (C/H/M/L = 0/0/1/3) - 1 reproduced (F-26; F-23 to F-25 are the seat's, REPORTED) - not tested: the live fetches and the seat's offline re-run (cache not in the repository), PostGIS tests, the front-end of any of this`

### REVIEW-007 — `feature/mask-and-pick` (TASK-010, mask seat), `a861e8d..3a357a2`, reviewed 2026-11-27 by the PM (first part)

Verdict so far: **no defect found in the part I could run; do not merge until the PostGIS part is run.** The branch is 2 commits,
28 files, all under `backend/` (new `masks/`, `pick/`, `compute/`, `legal.py`, `seastate.py`, 7 test files, one mutation log, one
small land layer). A trial merge into `main` (`git merge-tree`) has no conflicts. Method: `git archive` into a scratch folder,
suite run, 15 mutations on copies (source hashes unchanged afterwards), the layer hash and both licence statements re-checked
against the live pages.

| Check | Result | Label |
| --- | --- | --- |
| Suite without a database | 306 passed, 43 skipped (the skipped ones are the real-PostGIS tests) | MEASURED 2026-11-27 |
| Mutations on `legal.py` (land may be eligible; EEZ not required; a forbidden flag no longer blocks; red sea no longer blocks; missing or stale forecast no longer blocks; unknown layers always allowed; flag coercion allowed) | 7 of 7 **red**, each in a test that names the cause | MEASURED 2026-11-27 |
| Mutations on `pick/select.py` (spacing `>` instead of `>=`; spacing check removed; bbox check removed; non-finite FSI kept; duplicate cell ids kept; limit above 5) | 6 of 6 **red** | MEASURED 2026-11-27 |
| Mutations on `seastate.py` (red wave threshold `>`; a missing partner value softens danger; stale forecast treated as fresh) | 3 of 3 **red** | MEASURED 2026-11-27 |
| `land.geojson` sha256 and size | `1b8d828b...ffe99`, 3,621 bytes: equals `PROVENANCE.md` | MEASURED 2026-11-27 |
| Licence statements: Natural Earth "in the public domain"; Marine Regions "licensed under CC-BY since Maritime Boundaries version 11 (2019)", asks users "not to make our products available for download elsewhere", "no legal value" | the pages say so, so the choice not to commit the EEZ layer and to fetch it at build time is consistent with the provider's request | MEASURED 2026-11-27 |
| Real PostGIS tests (the "no recommended spot in a forbidden cell" foreign-key tests, idempotent pick, mask run) | **not run**: Docker Desktop was not running (`dockerDesktopLinuxEngine` pipe missing) | NOT TESTED |
| `masks/geo.py`, `masks/layers.py`, `fetch_eez.py` (point in polygon, EEZ buffer, holes treated as coast, redirect refusal) | read only the `legal.py`, `select.py`, `seastate.py` code; the geometry code has no mutation checks from me | NOT TESTED |

Notes for the owner and the next step (not defects):

- The sea-state rule uses `wx_issued_at`, which is now the retrieval time (REVIEW-005, F-10), so "stale forecast" means "the data
  we fetched is old", not "the forecast model run is old". That is a fair freshness proxy; say it that way in the demo.
- A cell with a missing wave or wind value is "yellow, not eligible" (conservative); danger is never softened by a missing
  partner value (mutation Z2 proves the test exists).
- The EEZ layer is fetched at build time from Marine Regions, so a fresh machine needs network access and the provider can
  change the data; the mask run stores the layer hash in `job_runs.detail`.

To finish this review: start Docker Desktop, then run the full suite with `PELAGO_REQUIRE_DB=1` against a throwaway PostGIS
container, plus 3 to 4 mutations of the database guards (the foreign key to an eligible mask row, the CHECK on
`cell_mask_daily`) and 2 to 3 mutations of the geometry code.

`QA: 0 findings (C/H/M/L) - 0 reproduced - not tested: the 43 PostGIS tests, the geometry modules, the live EEZ fetch`

### REVIEW-007, second part — `feature/mask-and-pick` on a real PostGIS, 2026-11-27 by the PM

Verdict: **approve for merge** (a clean trial merge into `main` was shown in the first part). The part that was missing is now run.

| Check | Result | Label |
| --- | --- | --- |
| Full suite on a throwaway PostGIS 16.x container (`PELAGO_REQUIRE_DB=1`, bound to 127.0.0.1, random password, container and password file removed afterwards) | **349 passed, 0 skipped** | MEASURED 2026-11-27 |
| `backend/db/tests/schema_test.sql` (guards G, mutations M) on the schema of the branch, which the branch did not change | 42 of 42 pass, including M2 (no mask FK: a non-eligible cell can be recommended) and M4 (no scored-row FK: a cell with no SST can be recommended), which prove those guards can go red | MEASURED 2026-11-27 |
| Database mutations on copies: eligibility CHECK on `cell_mask_daily` removed; recommendations FK to an eligible mask row removed | both **red**, in tests that name the cause | MEASURED 2026-11-27 |
| Geometry mutations on copies of `masks/geo.py`: land test inverted; EEZ border buffer inverted; outside the national waters not refused; coast tolerance 2 km to 0; islet holes not treated as coast | 5 of 5 **red** (the 4.8 km versus 5.2 km border test and the islet test fail for the right reason) | MEASURED 2026-11-27 |
| Not caught by the pytest suite: the FK to a scored FSI row removed (covered by the SQL test M4); the "complete needs every flag" CHECK removed; the "no border at all counts as inside" branch flipped | green | MEASURED 2026-11-27 |

Findings:

- **F-27 [Low] Two database guards and one geometry branch have no pytest test.** The "complete needs every flag" CHECK has two
  independent guards (this CHECK and `legal.legal_status`), and the scored-row FK is covered by `schema_test.sql`, so no real
  gap in the guarantee; the "empty border counts as inside the EEZ" branch (`masks/geo.py`, `WHEN ST_IsEmpty(border.geom) THEN TRUE`)
  is the one to add a test for. Actor: nobody in normal use (an area whose national waters have no border at all).
- **F-28 [Info] Not tested by me:** the live EEZ fetch from Marine Regions (`masks/fetch_eez.py`) and the redirect refusal there; the
  real Chonburi cell results (which cells are land or outside the buffer on the actual layers); the order mask, fsi, pick in a
  scheduled run.

For the demo: the area is still "trial: legal layers incomplete" because protected zones, closed seasons, disputed areas and boat-class
zones are not loaded; the mask removes land and cells outside the EEZ buffer, and red or unknown sea cells, and nothing else.

`QA: 2 findings (C/H/M/L = 0/0/0/1) + 1 info - 1 reproduced (F-27) - not tested: the live EEZ fetch, the real Chonburi layer results, a scheduled run`

### REVIEW-008 — `feature/fsi-test-gaps` (AI-2, Claude AIE 01), `1815713..b7a9382`, reviewed 2026-11-27 by the PM

Verdict: **approve for merge.** One commit, 3 files, tests and a mutation log only, no behaviour change (the branch was cut before
the documentation commit, so a plain diff against today's `main` shows the new docs as deleted; against the merge base the diff
is 3 files, +97 lines, and a trial merge into `main` is clean).

| Check | Result | Label |
| --- | --- | --- |
| Suite without a database | 327 passed, 47 skipped | MEASURED 2026-11-27 |
| Suite on a throwaway PostGIS (`PELAGO_REQUIRE_DB=1`, container and password file removed afterwards) | **374 passed, 0 skipped** | MEASURED 2026-11-27 |
| F-26 closed: the "fewer than 3 common cells" skip removed | the new test goes **red** (before: green) | MEASURED 2026-11-27 |
| F-27 closed: the "no border at all counts as inside the EEZ" branch flipped | the new test goes **red** (before: green); the file also holds a control showing a real border does refuse a cell, so the True comes from that branch | MEASURED 2026-11-27 |
| Source hashes after the mutations | unchanged | MEASURED 2026-11-27 |

`QA: 0 findings (C/H/M/L) - 0 reproduced - not tested: F-25 (the one-field fetch after the hygiene branch is merged), the three open owner decisions that touch FSI`

### REVIEW-009, REVIEW-010, REVIEW-011 — the three Codex branches, reviewed 2026-11-29 by the PM

Common method (skill `review-branch-by-reproduction`). Each tip was exported with `git archive origin/<branch>` into a scratch folder, so the PM's
checkout was never touched. Tips: `fix/backend-hygiene` `af26f4b`, `feature/backend-api` `a5e84fa`, `feature/daily-job` `ed85c34`, all on `main` `fd8553e`.
Environment, MEASURED 2026-11-29: Python 3.12.16, packages exactly as pinned in `backend/requirements.txt` (numpy 2.5.5, requests 2.34.2,
psycopg 3.3.9, pytest 9.2.0; fastapi 0.165.0, uvicorn 0.54.0, httpx 0.29.0 for the API branch), PostgreSQL 16.16 with PostGIS 3.7.0 from
`postgis/postgis:16-3.7` (amd64 image under emulation on this Apple-silicon machine), bound to `127.0.0.1`, random password kept outside the repository,
container and password file removed afterwards. The branches' own reports ran older tools than the pins (pytest 8.3.4, numpy 1.26.4, per REVIEW-009 on the branch); the
results are the same here, so the pins work. Each branch merges into `main` cleanly (`git merge-tree`, exit 0); `feature/backend-api` and
`feature/daily-job` conflict with each other in `backend/README.md` only.

Mutation harness: a copy of the exported tree, one `str.replace(old, new, 1)` on a copy, compile check (so a red result is not a syntax error), `pytest -x`.
Originals were never edited. "Equivalent" means the mutated code behaves like the original, so green is correct and not a test gap.

#### REVIEW-009 — `fix/backend-hygiene` (CX-1, CX-1b)

Verdict: **code correct; not approved yet.** Merge after F-29 and F-30 are fixed (4.6).

| Check | Result | Label |
| --- | --- | --- |
| Suite without a database | 338 passed, 47 skipped (equals the branch's own claim) | MEASURED 2026-11-29 |
| Suite on PostGIS, `PELAGO_REQUIRE_DB=1` | **385 passed, 0 skipped**, 68 s | MEASURED 2026-11-29 |
| Mutations that go red for the named cause | host allowlist (H1), empty allowlist (H2), blind redirects (H3), port 443 only (H5), userinfo refused (H6), https only (H7), duplicate config hosts (H8), back-test client uses the allowlist, F-20 (H9) | MEASURED 2026-11-29; file hashes before: `base.py` `ae39018f0196`, `config.py` `37e31c984e4c`, `inputs.py` `16ef2a84a890` |
| Mutation green, equivalent | redirect hop limit (H4): the loop bound `range(3)` and the `redirect_count == 2` check each stop at two hops, so removing one changes nothing | MEASURED 2026-11-29; Info only |
| Mutations green, a real test gap | `registry.build` gives real ingest its allowlist (H11), `backtest/run.py` passes the allowlist (H10), chlorophyll URLs use `coastwatch.noaa.gov` (H12) | MEASURED 2026-11-29 (H11 also on the full PostGIS suite); hashes `registry.py` `b8814aa6117a`, `run.py` `df0878f41216`, `erddap.py` `4c49cfb8a68b` |
| NOAA chlorophyll datasets `noaacwNPPVIIRSchlaDaily`, `noaacwN20VIIRSchlaDaily` on `coastwatch.noaa.gov` | both `.das` return HTTP 200 and describe `chlor_a` (F-22, the `.das` half) | MEASURED 2026-11-29, two requests. The data-request half (16 rows each, first value `NaN`) is the branch's claim, not re-run: REPORTED |
| `wx_issued_at` wording, NOAA-20 "owner may remove" lines | reworded in the contract, README, schema comment and fetcher docstring | READ |

Findings

- **F-29 [Medium] The branch writes the PM's verdict itself.** `TASK.md` on the branch holds a `REVIEW-009` block "by the PM", the words `PM-checked` / `PM-measured`
  on three boxes, and a "live PostGIS test run" follow-up. The PM had not reviewed it. The rule in 4.3 is "tick only your own boxes"; a ticked box that says
  `PM-checked` without a PM check is a false record. The block also collides with this REVIEW-009. Precondition: none, it is already in the branch. Fix: 4.6.
- **F-30 [Medium] The line that gives real ingest its allowlist has no test.** `run_ingest` calls `registry.build(source_id, area)` with no `http`
  (`ingest/pipeline.py:68`, `:151`); only the `setdefault(... allowed_hosts=area.allowed_hosts(source_id))` line in `registry.py:22` connects the fetchers to the
  allowlist. Replacing it with bare `http_get` leaves 385 tests green, and every live fetch would then fail with `bad_config`, which a test run never shows
  and the first live run would. Same class as REVIEW-005 F-20. Fail-closed, so Medium and not High.
- **F-31 [Low]** `backtest/run.py` passing `area.all_allowed_hosts` and the chlorophyll `DATASET_BASES` host have no test (H10, H12). Both fail closed.
- **F-39 [Low]** `.gitignore` also ignores `.ai/` and `.worktrees/` (not asked for, harmless). The development machine's default Python is 3.10.15, so `backend/api/main.py`
  (`from datetime import UTC`, in 3.11 and later) cannot import there; the minimum version is written nowhere in the repository (READ).

`QA: 0/0/2/2 findings (C/H/M/L) - 12 mutations run, 8 red, 1 equivalent, 3 gaps - not tested: a non-NaN live chlorophyll value, a live ingest through the new allowlist, browser or front end`

#### REVIEW-010 — `feature/backend-api` (CX-2)

Verdict: **code correct and well guarded; approve after F-32 and F-34 are fixed (4.6).** It is the part the demo needs most, so these two are worth the hour.

| Check | Result | Label |
| --- | --- | --- |
| Suite without a database | 368 passed, 48 skipped | MEASURED 2026-11-29 |
| Suite on PostGIS, `PELAGO_REQUIRE_DB=1` | **416 passed, 0 skipped**, 67 s; `compileall` clean | MEASURED 2026-11-29 |
| The API as a real process (`uvicorn api.main:app --no-access-log`, no `DATABASE_URL`) | health, areas, area, freshness, spots: `503 application/problem+json` with no trace or URL; unknown area: `404` on all three area routes; bad and future date, repeated `limit`, `limit=999`, Unicode path, NUL byte, 3000-character path: `422`; `POST`: `405`; CORS preflight from the allowed origin: `200` with the origin echoed, from another origin: `400`, no `Access-Control-Allow-Origin`; no `Traceback`, `postgres://`, `psycopg` or a file path in any body or in the server log | MEASURED 2026-11-29 |
| Rate limit | 70 requests in a burst: 60 answered, 10 `429` with `Retry-After`; `X-Forwarded-For` from `127.0.0.1` gave the sender a fresh bucket because uvicorn trusts forwarded headers from 127.0.0.1 by default (it should not be trusted from anywhere else, see F-34) | MEASURED 2026-11-29 |
| Mutations red for the named cause | rate limit (A1), `If-None-Match` to `304` (A4), `limit` upper bound (A5), future date (A6), repeated parameter (A7), unknown boat class (A9), "no usable source is `down`" (A10), read-only transaction option (A13, red only with the database) | MEASURED 2026-11-29; hashes `main.py` `24b5f739447f`, `validation.py` `b9ae8e139208`, `repository.py` `20927779a11c` |
| Mutations green, a real test gap | area sea state `red` on wave or wind danger (A11), status `withheld_sea_red` (A12), unknown area on `/freshness` (A15); A11 and A12 stay green with 416 tests on PostGIS | MEASURED 2026-11-29 |
| Mutations green, equivalent or redundant | CORS wildcard check (A2: `"*"` has no scheme, so the scheme check refuses it anyway), 2048-byte target guard (A3) and more-than-8-parameters guard (A8: other checks refuse first), my 500-detail mutation (A14: the 500 body never carries detail) | MEASURED 2026-11-29; Info |
| The branch's own 12 API mutations (`api-mutation-log.md`, removed later, in git history) | not re-run one by one; five of its guards overlap with mine (spacing, ETag, confidence source, read-only, rate limit) and behave as it says | RECORDED |

Findings

- **F-32 [Medium] The area-level sea state is untested.** `area_sea_state.level`, its `reason_code`, and the status `withheld_sea_red` decide what a fisher sees
  first ("go or do not go"). Removing the red branch and the `withheld_sea_red` branch leaves all 416 tests green; the fake repository in
  `test_api_http.py` only returns `red: 0`, and the PostGIS test seeds the no-run, no-data and real-spot cases only. Today the code is right (READ); the risk is a
  later edit nobody notices. Not High because the per-spot filter (`sea_state_level <> 'red'`) is tested separately.
- **F-33 [Low]** `GET /v1/areas/{unknown}/freshness` answers `404` correctly (MEASURED above) but no test says so (A15).
- **F-34 [Medium, deployment] The rate-limit key is the socket peer.** Behind a host's reverse proxy every visitor shares the proxy's address and therefore one
  60 per minute bucket, so a single client can lock out everyone, or the demo hits the limit on its own. The README shows `uvicorn ... --host 127.0.0.1` and
  says nothing about `--proxy-headers` / `--forwarded-allow-ips`. UNVERIFIED on a real host (none chosen); the local behaviour is MEASURED above. Setting
  `--forwarded-allow-ips='*'` would let anyone spoof their key, so the README must say to name the proxy.
- **F-35 [Low, UNVERIFIED]** Each query opens a new connection with `options=-c default_transaction_read_only=on`. A pooled Supabase endpoint may reject start-up **Update 2026-12-01 (REVIEW-019, `main`):** mitigated in code: `PostgresRepository._query` now runs `SET TRANSACTION READ ONLY` as the first statement of each query transaction and no longer sends the startup option; MEASURED on a real PostGIS that an admin role still cannot write through `_query` (`ReadOnlySqlTransaction`), identical to the old form, and 3 mutations of the change are RED. A real transaction pooler is still UNVERIFIED.
  options, and `/spots` opens about five connections per request (READ: one for verification, four in `spots_bundle`). Not testable here (no Supabase project); test it on the real project before the demo.
- **F-40 [Info] What the front end must handle.** `area_sea_state` is the worst cell of the area, so a response can say `status: ok` with spots and `area_sea_state.level: red`.
  That matches the contract (4.4, "shown before any spot") but FE-1 must show the area state first.
- **F-39 [Low]** The branch adds `.claude/skills/build-readonly-fastapi-api/SKILL.md` and edits root `API.md` and `TASK.md`, all outside `backend/`; the skill text is benign (READ). `_freshness_payload`
  has two identical `if`/`else` branches (`main.py` about lines 252 to 257, Info). `DATASET_IDS` in `main.py` still lists the old chlorophyll ids but is never used for those sources after the hygiene
  merge, because the registry's own `dataset` attribute wins (READ).

`QA: 0/0/2/3 findings (C/H/M/L) - 15 mutations run, 8 red, 4 equivalent or redundant, 3 gaps - not tested: a deployed host, Supabase with the real read-only role, browser or front end, the branch's own 12 mutations one by one`

#### REVIEW-011 — `feature/daily-job` (CX-3)

Verdict: **not ready.** The orchestration is sound where it is tested, but four guards and the exit code have no test (F-36), and one design rule needs the owner (F-37, question 15).

| Check | Result | Label |
| --- | --- | --- |
| Suite without a database | 333 passed, 50 skipped | MEASURED 2026-11-29 |
| Suite on PostGIS, `PELAGO_REQUIRE_DB=1` | **383 passed, 0 skipped**, 63 s | MEASURED 2026-11-29 |
| Mutations red for the named cause | ingest failure gate (J1), idempotence gate (J2), compute failure gate (J3), all four ingest variables required (J6, red only with the database), compute hook used when present (J10) | MEASURED 2026-11-29; hash `run_daily.py` `1521d307ac9d` |
| Mutations green with PostGIS (real gaps) | changed config forces a rerun (J4), newer ingest forces a recompute (J5), `main()` exits non-zero on failure (J7), a failed ingest row blocks "already complete" (J8), FSI failure returns `failed` (J9) | MEASURED 2026-11-29 |
| The branch's own two mutations (`daily-job-mutation-log.md`, removed later, in git history) | same two guards as my J1 and J2, both red | MEASURED 2026-11-29 |
| Live NOAA fetch and a host scheduler | not exercised by the branch or by me | READ |

Findings

- **F-36 [Medium] Untested guards.** `main()` in `jobs/run_daily.py` has no test: the only CLI test checks that the module imports.
  Changing the final line to `return 0` leaves 383 tests green, although "exits non-zero if any step failed" is the first box of CX-3. J4, J5, J8 and J9 are the same kind. Fix: 4.6.
- **F-37 [Medium, READ, owner decision] One failed ingest variable stops the whole day** (open question 15). `ingest` returns `failed` for a variable when every source fails and nothing within its
  maximum age can be carried forward (wave_wind is never carried), and `run_daily` then stops before FSI and compute and exits 1. The product default for empty chlorophyll (question 12) is to show an honest low-confidence
  FSI instead. Not reproduced by running it; the test would use a database with no history.
- **F-38 [Low]** `run_daily.py` lines 193 to 206 (FSI only, then skip mask and pick) can no longer run in production: `backend/compute/` is on `main`, so the compute pipeline is always found. It stays tested and documented as the "pre-merge" path.
  The skill file claims the CLI failure output is checked for DSN and raw exception text; no test does that.
- **F-39 [Low]** Adds `.claude/skills/build-idempotent-daily-job/SKILL.md` (outside `backend/`, benign) and rewrites the CX-3 items in `TASK.md` with a "Status: done" paragraph, beyond ticking its own boxes.

`QA: 0/0/2/2 findings (C/H/M/L) - 10 mutations run, 5 red, 5 gaps - not tested: live NOAA ingest, a host scheduler, a database with no history (F-37), browser or front end`

### REVIEW-012 — reconciliation of two PM reviews of the three Codex branches, 2026-11-30 by the PM

Two PM chats reviewed the same three Codex branches (`fix/backend-hygiene` `af26f4b`, `feature/backend-api` `a5e84fa`, `feature/daily-job`
`ed85c34`). The review on `main` (REVIEW-009 to REVIEW-011, 2026-11-29, with a real PostGIS and the API run as a process) is the fuller one and
**stands as the PM record**. This chat reviewed on 2026-11-28 without a database or the API packages (the owner's rules for this chat forbid
unasked network, Docker and installs) and did **not** push its draft, which used the same review numbers. The owner approved a throwaway
package install on 2026-11-30; it was **not used**, because REVIEW-010 had already run the API tests on a real PostGIS (416 passed), and a
second download would only repeat that. The owner's approval is therefore unused, not expired.

Agreement between the two, MEASURED 2026-11-28 by this chat on `fix/backend-hygiene`: 338 passed, 47 skipped (equals REVIEW-009); the
mutations on the back-test client allowlist (F-20), the host check, the empty allowlist, the config `hosts` validation and the userinfo and
port check go red, and the redirect-hop check is an equivalent mutant (REVIEW-009 H4). `feature/daily-job` 333 passed, 50 skipped and
`feature/backend-api` 368 passed without a database where the API tests can run, both equal REVIEW-010 and REVIEW-011.
Overlapping findings: this chat's proxy-keyed rate limit equals F-34, its per-query connection note equals F-35. Two points are **new**:

- **F-41 [Low] CORS defaults to localhost only.** `backend/api/main.py:413`: a deployed front end is refused until `CORS_ALLOW_ORIGINS` names **Update 2026-12-01 (REVIEW-019):** documented in `API.md` and `backend/README.md` (set `CORS_ALLOW_ORIGINS` to the exact deployed origin); the text matches `api/main.py`. The deployed value itself is still the owner's.
  its origin. The front end then sees a network error and, by decision D9, falls back to the labelled demo path, so the failure is silent. Fix: add
  `CORS_ALLOW_ORIGINS` to the deployment checklist and to `API.md`; READ, not run.
- **F-42 [Low, UNVERIFIED] The daily job has no lock.** `backend/jobs/run_daily.py` has no advisory lock, so two scheduler runs for one area and date **Update 2026-12-01 (REVIEW-019): CLOSED, not reproduced.** The ingest lock is a session-level advisory lock held by the one connection the daily CLI uses for the whole run; a second runner fails at ingest (`ingest_failed`), writes no job row and builds no fetcher. MEASURED on a real PostGIS with `backend/tests/test_jobs_lock_db.py` (PM-written, 3 tests) and 2 mutations RED.
  can overlap. The single compute transaction and the idempotence test make a wrong result unlikely. A test that starts two runs at once would
  settle it. Add it to 4.6 under `feature/daily-job`.

Process finding (Info): two PM chats edited the same review log. Until the owner names one authoritative PM chat, the one that pushed first
(2026-11-29) is the record, and a chat that finds a newer `origin/main` rebases its notes onto it before writing any review number.

`QA: 2 findings (C/H/M/L = 0/0/0/2) + 1 info - 0 reproduced at run time (F-41 and F-42 are read from the code) - not tested: everything that needs the network, Docker or the API packages in this chat; the first PM chat's database and API runs are RECORDED, not repeated`

### REVIEW-013 — the Codex fixes of `fix/backend-hygiene` `200ea51`, `feature/backend-api` `d48e2fc`, `feature/daily-job` `1cfef8d`, 2026-11-30 by the PM

Verdict: **the fixes are good and the three branches merge in the order hygiene, API, daily-job; the database half of this review is not done,
so the push to `main` waits for a PostGIS run.** The PM prepared the merge on the local branch `merge-prep` (worktree
`.claude/worktrees/merge-prep-1130`, not pushed). Conflicts: `TASK.md` (each branch ticks boxes in the same list) and `backend/README.md`
(both add a section 12; the daily-runner section became 13). Both were resolved by keeping every tick and both sections.

Method: `git archive` of each tip into a scratch folder; the three approved packages (`fastapi==0.165.0`, `uvicorn==0.54.0`, `httpx==0.29.0`,
owner's yes of 2026-11-30) in a throwaway venv in the scratchpad; the pinned numpy, requests, psycopg and pytest from the older project venv
through `PYTHONPATH`; mutations on copies. No Docker run (the owner's current rules ask first), no live network request.

| Check | Result | Label |
| --- | --- | --- |
| Suite without a database, each tip (API packages present) | hygiene 342 passed 47 skipped; API 377 passed 48 skipped; daily-job 342 passed 50 skipped | MEASURED 2026-11-30 |
| Suite without a database on the merged tree (`merge-prep`) | **407 passed, 51 skipped**; `api.main.__file__` is the merge worktree's | MEASURED 2026-11-30 |
| F-29 (no PM wording, no review block by Codex) | `TASK.md` of each branch differs from `main` only by its own ticks; the branches' skill files and the root `API.md` edits are gone | MEASURED (diff) 2026-11-30 |
| F-30, F-31 mutations: default allowlist in `registry.build` removed; `run.py` stops passing the allowlist; each chlorophyll base host removed | 4 of 4 **red**, in the new named tests | MEASURED 2026-11-30 |
| F-33, F-34 mutations: unknown-area `/freshness` no longer 404; rate-limit key taken from a request header | 2 of 2 **red** | MEASURED 2026-11-30 |
| F-36 mutations (non-database CLI tests): `main()` always 0; bad area exits 1; missing DSN exits 1 | 3 of 3 **red** (the last by `test_cli_module_is_importable_from_repository_root`, which now checks it) | MEASURED 2026-11-30 |
| F-38, F-34 wording, F-39 minimum Python version | in the README of the branches | READ |
| F-32 (area sea state `green`/`yellow`/`red`, `withheld_sea_red`) | **its box is not ticked on the branch**; `test_db_roundtrip.py` gained about 37 lines for it, which need PostGIS | NOT TESTED |
| F-36 database part (config hash forces a rerun, newer ingest forces a recompute, failed ingest row blocks "complete", FSI failure returns failed) | the new tests need PostGIS | NOT TESTED |
| F-37 (one failed ingest variable stops the day) | unchanged on purpose; **waits for the owner (question 15)** | OPEN |

Still to do before `main` moves: (1) the full suite on `merge-prep` with `PELAGO_REQUIRE_DB=1` on a throwaway PostGIS (needs the owner's yes
to start the container, or the owner starts it); (2) mutation checks of the F-32 and F-36 database tests; (3) the owner's decision on question 15.

`QA: 0 findings (C/H/M/L) - 0 reproduced as defects, 9 new-test mutations red - not tested: every database test added by the fixes (F-32, F-36 database half), a live NOAA request through the allowlist, FE-1`

#### REVIEW-013, database half and the first integration check — 2026-11-30 by the PM

The owner started a throwaway PostGIS container (`postgis/postgis:16-3.7`, `127.0.0.1:55433`, random password in the scratchpad, the PM's `docker run` was
refused by the tool policy, so the owner ran the start script) and the PM ran the rest against it through `localhost`.

| Check | Result | Label |
| --- | --- | --- |
| Full suite on the merged tree `merge-prep`, `PELAGO_REQUIRE_DB=1` | **457 passed, 1 failed**, 69 s; the failure is `tests/test_db_roundtrip.py::test_api_reads_real_postgis_without_write_privileges` (F-43) | MEASURED 2026-11-30 |
| F-36 database half, mutations on copies: changed config hash no longer forces a rerun; newer ingest no longer forces a recompute; a failed ingest row no longer blocks "complete"; a missing ingest variable no longer blocks "complete" | 4 of 4 **red**, each in a test that names the cause | MEASURED 2026-11-30 |
| F-32 area sea state, mutations on copies: the red branch removed; `withheld_sea_red` renamed | 2 of 2 **red**, in the parametrized `test_spots_expose_area_sea_state_and_withhold_red` (a fake repository, no database) | MEASURED 2026-11-30 |
| The real API on the seeded PostGIS returns `status: ok` with one spot, area sea state `green`, `legal_status: incomplete`, `confidence: medium` | the response body was captured and kept in the scratchpad | MEASURED 2026-11-30 |
| FE-1's client (`src/services/api.js`, scratch copy with a localhost base URL, node 22) fed that real body | accepted: 1 spot, name from lat/lon, FSI 69, rank, confidence, legal status, data ages. Same client: `no_run` and `withheld_sea_red` give "empty" with their status; HTTP 503 and a network error give "unavailable" (the only fallback cases); HTTP 429 gives "error" (no fallback); `ok` with no spots gives "error: malformed" | MEASURED 2026-11-30 |

**F-43 [Medium] The new F-32 database test cannot pass.** `backend/tests/test_db_roundtrip.py` (Codex, commit `541e7f8`, lines about 255 to 296 in the merged
tree): (1) for the green and yellow cases it expects `status == "green"` or `"yellow"`, but the API correctly answers `"ok"` (the PM's copy with `"ok"`
gets past this); (2) the loop then sets `eligible = false` on a mask row that a recommendation still points to, which the foreign key rightly refuses
(`ForeignKeyViolation`, which is the guard working); (3) deleting the recommendation first (the PM's second patch) changes the answer to
`no_eligible_cells`, so the test's structure cannot work: each case needs its own seeding (a pick row only when the cell is eligible). The branch's box
for F-32 is **not ticked**, which matches a test that never passed, and the branch's summary line "Record API fix completion" does not say that one
test of its database suite is red. Actor: nobody in production; it breaks the suite on `main` for everyone. Fix: rewrite that part of the test per
case (re-seed the mask row, the weather row and, only for an eligible cell, the pick); the red cases need no pick. Mutation check it with the two
F-32 mutations above; the fake-repository test already covers them, so the database test adds the real-database path only.

Open before `main` moves: (1) Codex fixes F-43 on `feature/backend-api` and the PM repeats the database suite; or the owner decides to merge with that one
test red (the PM does not recommend it); (2) FE-1: the full report of SWE 01 and the PM's own parity and mutation runs; (3) question 15.

`QA: 1 finding (C/H/M/L = 0/0/1/0) - 1 reproduced (F-43) - not tested: the live NOAA request through the allowlist, the browser rendering of the real response, FE-1 parity and its mutation check`

#### REVIEW-013, part 3 — F-43 closed by the PM, 2026-11-30

At the owner's request the PM rewrote the F-32 database test (`backend/tests/test_db_roundtrip.py`, commit "Rewrite the F-32 database test so it can pass (F-43)"): the green
and yellow cases expect `ok`; every case drops the picks, sets the weather and the mask row, and puts the pick back only when the cell is eligible (a pick may only
reference an eligible mask row, a red cell cannot be eligible); it also asserts the number of spots per case. **This is the author's own fix, not an independent
review: the red-team seat should look at it again.**

| Check | Result | Label |
| --- | --- | --- |
| Full suite on `merge-prep` (the three Codex branches plus this fix), `PELAGO_REQUIRE_DB=1`, a new throwaway PostGIS | **458 passed, 0 failed** (302 s) | MEASURED 2026-11-30 |
| Mutations of `api/main.py` on copies, only this test run: the red branch removed; `withheld_sea_red` renamed; the red wave threshold shifted | 3 of 3 **red** by a named assertion (`'yellow' == 'red'`, `'no_eligible_cells' == 'withheld_sea_red'`); hash `2aa216410284` restored | MEASURED 2026-11-30 |

`merge-prep` then merged `origin/main` (`ab90cfc`, which holds FE-1 and REVIEW-014); the only conflict was `TASK.md`, resolved by keeping both sides.

### REVIEW-014 — `feature/frontend-api-adapter` (FE-1, Claude SWE 01) `40c6963`, 4 commits on `main` `0fda07b`, reviewed 2026-11-30 by the PM

Verdict: **approve for merge, with one required follow-up (F-44).** I did not rely on SWE 01's report (its full report had not arrived when this was
written); everything below was run by the PM. Method: `git archive` of the branch and of `main` into scratch folders, served on localhost (a no-cache server,
because the first attempts hit the browser's module cache and, once, a connection backlog of my own test server, both mine and not the branch's), the built-in
browser with the render loop frozen, the mock server `tools/api-mock/server.py` for each scenario, node 22 for the client against a real API body.

| Check | Result | Label |
| --- | --- | --- |
| Scope | 17 files: `src/` (config, data, main, map/camera, services/api, area-spots, marine-data, state, ui/area-text, popup, sidebar, views), `README.md`, `AGENTS.md`, `.vercelignore`, `tools/api-mock/`; nothing under `backend/` | MEASURED (diff) |
| `node --check` on every file in `src/` | all parse | MEASURED 2026-11-30 |
| Inline handlers (35 attributes) against `window` exports | identical to `main`; every handler function exists on `window` (the only extra match, `querySelectorAll`, appears in both versions) | MEASURED 2026-11-30 |
| **No API URL set: parity with `main`** (fresh page load each, render loop frozen): the 12 screens, the survey toggle three times, `pickC`, `pickP`, `go` twice, `tg` | **19 of 19 states identical** (hash of `#view`, `#side`, `#pop` text) | MEASURED 2026-11-30 |
| (a first attempt showed two states differing: the baseline page had a panel open at start that I could not reproduce on any later load; on fresh loads both versions have the panel closed and give the same text. I read it as my harness, not the branch, but I cannot explain the baseline's first state) | | MEASURED |
| API configured, mock `ok` | the sidebar lists 3 API spots (coordinates as names), FSI and "ความเชื่อมั่น" from the API, the area sea state box above the list, the label "ทดลอง: ข้อมูลกฎหมายยังไม่ครบ ไม่ใช่สำหรับใช้จริง"; the popup shows data ages, "ข้อมูลจากระบบ Pelago · ทดลอง ยังไม่ได้วัดความแม่นยำ" | MEASURED 2026-11-30 |
| mock `empty:no_run` (a 200 with no spots) | the status text "ยังไม่มีผลคำนวณของวันนี้ ระบบจึงไม่แนะนำจุด"; **no demo spots** | MEASURED 2026-11-30 |
| mock `http:500` | the labelled demo path: "ความเชื่อมั่น demo" on every spot and "ตัวอย่าง ไม่ได้กรอง ไม่ใช่คำแนะนำ" in the list and in the popup | MEASURED 2026-11-30 |
| mock `badjson` (a 200 whose body is not JSON) | state `error`, text "อ่านคำแนะนำจากระบบไม่ได้ ระบบจึงไม่แสดงจุดแนะนำ (รหัส malformed)"; **no demo, no spots** | MEASURED 2026-11-30 |
| **Mutation of the D9 guard** (a copy of `api.js` where a 200 with a broken body returns `unavailable`) | the same page now shows state `fallback`, i.e. the demo after a 200: the browser check **goes red**; file hash before `bce78821a94d`, mutated `247887ce09e1`, restored `bce78821a94d` | MEASURED 2026-11-30 |
| The client fed a real API body (captured from the API on a seeded PostGIS), node | ok, spots adapted; `no_run` and `withheld_sea_red` empty; 503 and network error unavailable; 429 error; `ok` with no spots malformed | MEASURED 2026-11-30 (see REVIEW-013) |
| Static read: free-text fields of an API body are not echoed; texts come from tables; names are built from validated lat/lon numbers | no XSS path found | READ |

Findings:

- **F-44 [Medium] The branch ships no automated test for the most safety-relevant front-end rule (D9: a 200 never falls back to the demo).** The only protection is
  manual checks and a harness that is not in the repository (`git ls-tree` shows no front-end test file). My browser mutation above shows the rule can be checked, but a
  later edit can break it silently. Fix: a small script, no framework, that starts the mock server for `ok`, `empty:no_run`, `http:500` and `badjson`, loads the page, and
  fails on a state that is not `ok`, `empty`, `fallback`, `error` respectively; that is the smoke test of SPEC CL-2.
- **F-45 [Low]** In the popup the spot name and the coordinates line are the same text, so it appears twice (`12.325° N, 100.925° E`). Cosmetic.
- **F-46 [Info] Not tested by me:** screenshots or pixel comparison (SWE 01 reported 5 of 55 states with pixel differences and identical DOM; I compared text only),
  a 320 px viewport, keyboard focus and contrast, the `ok-red` scenario and the `etag`/304, `slow` and `drop` scenarios in the browser, and the deployed Vercel page.
  The console shows CORS errors for the prototype's own direct NOAA requests from `http://127.0.0.1`; that code is not in this diff (only one line of `marine-data.js`
  changed) and I did not compare the baseline's console.
- Answers to my two questions: `AGENTS.md` changed to list the new seam files (justified); `camera.js` changed to avoid a division by zero when a province has no spots, which
  would give NaN view values (justified, and it only matters when an API 200 is empty).

Scratch servers started by the PM on 127.0.0.1 (ports 8101 to 8104 and 8010 to 8015) are still running and should be stopped (see the owner's note).

`QA: 2 findings (C/H/M/L = 0/0/1/1) + 1 info - 2 reproduced (F-44 by absence of a test, mutation red by the browser check; F-45 seen on screen) - not tested: pixel diffs, 320 px layout, keyboard and contrast, ok-red, etag, slow and drop scenarios in the browser, the deployed page`

#### REVIEW-014, second part — the two commits added for F-44 and F-45 (`b795dc1`, `1ee90df`), 2026-11-30 by the PM

Verdict: **FE-1 is approved for merge into `main` now.** It touches only the front end, the mock folder and two README lines, so it does not wait for the
Codex branches or for F-43. SWE 01 cherry-picked the two new commits onto the pushed tip instead of rebasing (a rebase would have needed a force-push); the
branch is based on `0fda07b`, and a merge with `main` (`a684896`, which only added docs) is clean.

| Check | Result | Label |
| --- | --- | --- |
| `node tools/api-mock/check-d9.mjs` on an export of the tip | 24 cases pass, exit 0: network error and timeout are `unavailable`; 500 and 503 `unavailable`; 429, 404, 422, 400, 302, 304 are `error`; 200 ok `ok`; 200 with each known empty status and an unknown status `empty`; 200 not JSON, wrong shape, `fsi: null`, `ok` with no spots, `ok` without `area_sea_state` are `error`; only `unavailable` gives the state `fallback`; no base URL gives `demo` with no request | MEASURED 2026-11-30 |
| The script runs the real `api.js` and `area-spots.js` from a temp copy of `src/` with a patched `config.js` and a stubbed `fetch`; no network, no `package.json` | read | READ |
| Six mutations of `api.js` on copies (the PM's own, not SWE 01's): broken JSON counts as unavailable; `>= 500` widened to `>= 400`; any non-200 unavailable; a known empty status unavailable; `ok` with no spots unavailable; the abort timer disabled | all six make the script exit non-zero (five with a named FAIL line; the timeout one by a hung top-level await, exit 13); `api.js` hash `bce78821a94d` before, restored unchanged | MEASURED 2026-11-30 |
| F-45: the popup prints an API spot's coordinates once | the diff is one line, `spot.api ? '' : <the coordinates line>`; demo spots unchanged | READ |
| Parity with no API URL, fresh page load, 20 states (12 screens, survey toggles, `pickC`, `pickP`, `go` twice, `tg`) of the new tip against `main` | **20 of 20 identical.** My first comparison today (19 states) matched; the second time the five states `go`, `pickP`, `go00`, `go01`, `tg` differed from that first run, and the **baseline itself differed from its own first run in exactly those five states** (it now produced the same hashes as the new tip). So that is live data (the `go` screen and the spot popup use live sea data), not the branch | MEASURED 2026-11-30 |

Remaining, not verified by me: SWE 01 reports 3 map-image states differing in pixels with identical DOM (REPORTED, I compared text); six mock scenarios in a real
browser (`slow`, 404, 429, `badshape`, `fsinull`; the check script covers their logic, not the rendering); `ok-red`, `etag`; 320 px, keyboard focus and contrast;
the deployed Vercel page. F-44 is closed by `check-d9.mjs`; F-45 is closed.

`QA: 0 findings (C/H/M/L = 0/0/0/0) - 6 mutations red - not tested: pixel comparison, the six browser scenarios above, 320 px layout, keyboard and contrast, the deployed page`

### REVIEW-015 — F-37 / question 15, option (b), written by the PM at the owner's request, 2026-11-30

The owner chose option (b): a failed chlorophyll or depth ingest no longer stops the day. `backend/jobs/run_daily.py`: `_OPTIONAL_INGEST = ("chl", "depth")`; only a
failed variable outside that set (or a result that does not name its variable) returns `failed` before compute; if an optional variable failed, compute runs and the day
ends `partial` with a warning in the log. `_already_completed` is unchanged, so a day with a failed optional ingest is not "complete" and a rerun tries again.
This is the author's own change and test, not an independent review (the red-team seat should read it).

| Check | Result | Label |
| --- | --- | --- |
| New unit tests first (chl, depth, both failed: compute runs, `partial`, no error code; sst or wave/wind failed: `failed`, compute not called; a failed optional variable does not hide a failed required one) | the three optional cases were red before the change, green after | MEASURED 2026-11-30 |
| Five mutations on a copy of `run_daily.py`: the optional exemption removed; sst made optional; wave/wind made optional; a degraded day reported as `success`; the required failure no longer wins | 5 of 5 **red**, each by a named test; hash `33e7409c228f` restored | MEASURED 2026-11-30 |
| New database test: with chlorophyll and depth emptied, FSI still scores every cell that has SST (more than 100 cells) and none above `low` confidence | passes; with the emptying step removed it fails (17 cells above `low`) | MEASURED 2026-11-30 |
| `tests/test_jobs.py` and `tests/test_jobs_db.py` on a real PostGIS | 24 passed before the database test was added, the new one passes alone | MEASURED 2026-11-30 |

`QA: 0 findings (C/H/M/L) - 0 reproduced as defects, 6 mutations red - not tested: a real ingest where chlorophyll or depth fails through the live fetchers, the mask and pick steps with a depth column that is entirely empty (the mask uses the land layer, not depth, but I did not run that combination), the full suite after this change`

### REVIEW-016 — `feature/local-ui` (FE-3, Claude SWE 01) `9ca6409`, 4 commits on `d8b2c5c`, reviewed 2026-11-30 by the PM

Verdict: **approve for merge; the Thai wording is not approved** (nobody who knows fishing has read it, SWE 01 says so itself). Scope: `src/config.js`, `src/ui/{area-text,popup,sidebar,views}.js`, new
`src/ui/strings-th.js` (every new Thai string in one file), `styles.css` (+77 lines, 320 px), `tools/api-mock/check-d9.mjs`, `README.md`; nothing under `backend/`. The branch was cut before the
D12 documentation commits, so a plain diff shows `SPEC.md` (now `docs/SPEC.md`) and `TASK.md` as deleted; they are not touched by it.

| Check | Result | Label |
| --- | --- | --- |
| `node --check` on every file; `node tools/api-mock/check-d9.mjs` on an export | all parse; "D9 check passed", now including the address-bar override cases | MEASURED 2026-11-30 |
| The override `?api=`: `apiFromAddressBar()` accepts **only `http:` on `localhost`, `127.0.0.1`, `[::1]`**; anything else is ignored; the default (an https URL) can be set only in the file | a link cannot point the page at someone else's server (my concern from the start); read, and covered by the script's override cases | READ + MEASURED |
| No API set, 20 states (12 screens, survey toggles, `pickC`, `pickP`, `go` twice, `tg`) against the FE-1 tip on `main`, fresh loads, same minute | **19 of 20 identical**; the only difference is the data screen (the new credit line) | MEASURED 2026-11-30 |
| API on the red-sea mock (`?api=http://127.0.0.1:<port>`) | the popup and the go/no-go screen start with "ทะเลอยู่ระดับอันตราย ไม่ควรออกเรือ", then "จุดด้านล่างเป็นเพียงการจัดอันดับสภาพทะเล ไม่ใช่คำแนะนำให้ออกเรือ", the trial label, and "ระบบยังไม่ได้ตรวจเขตห้ามจับ ฤดูปิดอ่าว และเขตอนุรักษ์"; the spot has a reason sentence ("เหตุผล: ..."), the data ages, and "จุดนี้เป็นช่องตารางกว้างราว 5 กม. ไม่มีชื่อสถานที่ และยังไม่มีข้อมูลระยะจากท่าเรือ" instead of a dash | MEASURED 2026-11-30 |
| An unreachable API (a port nothing listened on) | the labelled demo path ("ตัวอย่าง ไม่ได้กรอง ไม่ใช่คำแนะนำ", confidence "demo") | MEASURED 2026-11-30 |
| SWE 01's own report: a safety fix found in passing (with the API area red, the go/no-go screen said "ทะเลปกติ" from sample data; it now shows the same banner); 320 px popup and banners fixed | I saw the go/no-go banner; the 320 px work is not checked by me | MEASURED (banner) / REPORTED (320 px) |

Findings:

- **F-47 [Medium, open] The new Thai wording has no native review.** It is AI-written (`src/ui/strings-th.js` says so). The sentences tell a fisher what a danger level means and what the system did not check, so a wrong word is a safety problem, not a style problem. Needs one reader who knows fishing; the owner finds the person.
- **F-48 [Merged, PR #1]** The Thai spot explanation now uses API `confidence_reasons`; empty or unknown reasons do not claim that no data are missing. MEASURED 2026-11-30: 14 no-network assertions, D9 check, JavaScript syntax checks, saved-copy mutation, and Chrome smoke with the local API mock passed. Squash commit `8bba7f8f20d27b09b92036b48a04b1a5fa62feb5` merged into `main`.
- **F-49 [Info] The test server of the project's own README (`python -m http.server`) has a backlog of 5**, so a page that loads about 25 modules at once can see refused connections on a slow laptop (SWE 01's and my harness both hit this). `serve-web.ps1` (Codex, CX-5) should use a threaded server with a larger backlog; the PM's `nostore_server.py` shows how.

`QA: 3 findings (C/H/M/L = 0/0/1/1) + 1 info - 1 reproduced (F-49 by my own harness, F-47 by the file's own admission) - not tested: 320 px layout, contrast, a real phone, the native reading of the Thai, the deployed page`


### REVIEW-017 — `feature/local-demo` (CX-5, Codex) `0b68d4c`, 2 commits on `main` `8bba7f8`, reviewed 2026-12-01 by the PM (PM 02)


**VERDICT: CHANGES REQUESTED** (one High, one Medium, one Low; no security finding; no merge until F-50 is pushed and re-checked).

| Check | Result | Label |
| --- | --- | --- |
| Scope: `git diff --name-only origin/main...origin/feature/local-demo` | `tools/local-demo/**` (22 files), `LOCAL_DEMO.md`, `.claude/skills/run-pelago-local-demo/SKILL.md`, `.gitignore`, `PROGRESS.md`, `TASK.md`; nothing in `src/` or `backend/`. Codex ticked its own CX-5 boxes `[x]` with "MEASURED" text; those ticks are Codex's claims until the clean-copy run below | MEASURED |
| Trial merge `git merge-tree --write-tree origin/main origin/feature/local-demo` | clean, exit 0 | MEASURED 2026-12-01 |
| Suite from a `git archive` export: `python -I -m unittest discover -s tools/local-demo/tests -q` (Python 3.12.10) | 32 passed, 0 skipped, 19.3 s | MEASURED 2026-12-01 |
| Mutation `serve_web.py`: `candidate.relative_to(static_root)` replaced by `candidate` (copy; hash 7855efe6c7ad to bdb6c1d1ddc6; original unchanged) | RED: `test_rejects_symlink_escape` | MEASURED |
| Mutation `serve_web.py`: dot-file guard `or component.startswith(".")` removed | RED: `test_rejects_private_names_and_invalid_utf8` (path `/.hidden`) | MEASURED |
| Mutation `package.ps1`: `..` guard replaced by `$false` (hash 2562004d5f37 to 668c31a47df5) | **GREEN** | MEASURED (F-51) |
| Mutation `package.ps1`: password/credential-name guard removed | **GREEN** | MEASURED (F-51) |
| Both package guards removed together | RED on `..\private\password.txt` only: the two guards mask each other | MEASURED |
| `init-db.ps1` read in full: secrets travel by stdin to `docker exec ... psql` only, random 32-byte hex passwords, `NOSUPERUSER NOBYPASSRLS`, API role SELECT only, in-transaction write-denial check, refuses an initialised database, refuses to reset PostGIS without `-RecreatePostgisExtension` and with dependants other than topology, `RESTRICT` not `CASCADE`, credentials confined to `tools/local-demo/.local` | no defect found | READ |
| `start-db.ps1`: loopback bind `127.0.0.1:55432`, password file in ignored `.local`, never printed | no defect found | READ |
| `serve_web.py`: loopback only, no directory listing, `Cache-Control: no-store`, rejects `//`, backslash, NUL, `..`, dot names, drive letters, private names and symlink escape | no defect found | READ + 2 mutations RED |
| A live run of the whole kit (database, API, page) on a clean folder | **not run by the PM**: needs `docker run` (owner's yes) and the unpushed fix of F-50. Codex reports it ran the kit on 2026-11-30 and on 2026-12-01 (PROGRESS.md of its worktree) | REPORTED |

**What changed the picture:** Codex, with the owner's yes, downloaded the Chonburi EEZ layers and ran the real daily job for 2026-11-30 on a disposable PostGIS (REPORTED in its PROGRESS.md and the branch's TASK.md):
status `partial`; SST, depth, wave/wind, mask, FSI and pick succeeded; both chlorophyll attempts had `no_recent_data`; 5 picks, all low confidence. **Real Chonburi picks therefore exist for the first time**, but
nobody has checked them against restricted waters (SPEC 10.1 item 4), and AI-3 (AIE 01) overlaps this run. The frozen snapshot (`demo-data/th-chonburi-coast-2026-11-30.sql`, sidecar with SHA-256) is ignored by git on purpose
(redistribution terms unreviewed); the zip contains it.

Findings:

- **F-50 [HIGH] The pushed `package.ps1` builds a zip that cannot serve the page.** `tools/local-demo/package.ps1` (line 59) lists the root documents, `src/**`, `backend/**`, the scripts and the frozen data, but **not `index.html` and `styles.css`**; `serve-web.ps1` stops with "The project root is missing a required static web asset" when they are absent.
  Scenario: the owner or the PM runs `package.ps1` from the pushed branch, unzips on another machine (the D12 deliverable), follows `LOCAL_DEMO.md`: `serve-web.ps1` fails. Evidence: READ of both scripts; MEASURED listing of Codex's own zip `pelago-local-demo-2026-11-30-before-clean-copy-fix.zip` (159 entries, root has only the nine document files, no `index.html`, no `styles.css`).
  State: Codex's working tree (`.worktrees/local-demo-codex`) already has the fix **uncommitted** (it adds both names, changes `serve-web.ps1`, `LOCAL_DEMO.md`, three test files) and also uncommitted edits of `src/config.js` and `src/services/api.js` (a loopback-only `?date=` override sent to the API). Those two files are the front end (SWE 01's area), outside the CX-5 scope of 4.8, and change the request URL that `check-d9.mjs` covers: they need their own review. The pushed branch does not contain any of it.
  Fix: push the package fix with a test that fails without it (the archive entry list must contain `index.html` and `styles.css`; mutate by removing them, expect RED); keep the `src/` change out of this branch or send it to SWE 01 and run `node tools/api-mock/check-d9.mjs` on it.
- **F-51 [LOW] The two package-name guards are not tested individually.** One test case, `..\private\password.txt`, is rejected by both the `..` guard and the password-name guard, so removing either alone leaves the suite green (measured above). Only a tracked file with such a name could trigger it today (the entry list is fixed plus `git ls-files src backend`), so this is hardening of a zip that leaves the machine. Fix: separate cases (`../x.txt` and `config/password.txt`); a mutation of each guard must go RED.
- **F-52 [MEDIUM] The documented stop leaves the kit unable to restart.** `start-db.ps1` runs the container with `--rm` and no volume; after `docker stop pelago-local-demo-postgis` (step 7 of `LOCAL_DEMO.md`) the container and its data are gone, but `.local/postgres.env` stays, and a second `start-db.ps1` throws "A local database credential file already exists without a container. Review it before continuing". `init-db.ps1` likewise refuses while `.local/database.env` exists. `LOCAL_DEMO.md` does not say that the two files must be removed by hand. Scenario: rehearsal on Fri 12-04, demo on Sun 12-06, same checkout: the second start fails with a message that says nothing about what to do. Evidence: READ of the two scripts (not run: it needs the owner's Docker). Fix: document it (or make `start-db.ps1` offer `-ResetLocalState`, deleting only the two named files inside `.local`) plus a test; for the rehearsal, decide whether the data should survive a restart (a named volume) or be reloaded from the frozen file each time (then say so).

Open points for the owner, not findings: (1) the frozen snapshot has no chlorophyll (open question 12, default "show honestly with low confidence") and is dated 2026-11-30 while the page header shows today's date (Codex PM logged this as UI-1 for SWE 01); (2) the snapshot is git-ignored and goes into the zip: the sidecar carries only an attribution reminder, and the data derive from NOAA, Open-Meteo (route A, non-commercial), Marine Regions (CC BY 4.0) and the depth source: the owner decides whether the zip may leave the team;
(3) the 15-minute clean-folder acceptance of 4.8 is still **mine to run** once F-50 is on the branch and the owner agrees to a second disposable container (the first one is in use by Codex).

`QA: 3 findings (C/H/M/L = 0/1/1/1) - 3 reproduced or read in code (F-50 listing + code, F-51 mutation, F-52 code only) - not tested: the live kit on a clean copy, docker run, the browser, restore of the snapshot, API against the snapshot, restricted-water check of the 5 picks`

#### REVIEW-017, second part — Codex's follow-up for F-50, F-51, F-52 (UNCOMMITTED working tree of `.worktrees/local-demo-codex`, read 2026-12-01 08:25 by the PM)

State: `origin/feature/local-demo` is still `0b68d4c` (nothing pushed since REVIEW-017). Codex did the work in its working tree and is waiting for the owner's yes to commit and push (its PROGRESS.md, 2026-12-01 07:10). The PM reviewed the working-tree copies of the five changed files
(`LOCAL_DEMO.md`, `tools/local-demo/package.ps1`, `serve-web.ps1`, `tests/test_package.py`, `tests/test_service_scripts.py`), laid over a `git archive` export of `0b68d4c`. **Whatever is pushed must be compared with these hashes** (first 12 hex of SHA-256): LOCAL_DEMO.md 0022a988e3a3, package.ps1 751dddff827b, serve-web.ps1 b70d5d958142, test_package.py 08d6a1ed8917, test_service_scripts.py 8f72b6321e0f.

**VERDICT (second part): APPROVE the commit and push of these five files to `feature/local-demo`, with the conditions F-53 and F-54 below. Not a merge to `main`: the 15-minute clean-folder acceptance of 4.8 is still open.**

| Check | Result | Label |
| --- | --- | --- |
| Full suite on the overlay with the Windows `tar` first in `PATH`: `python -I -m unittest discover -s tools/local-demo/tests -q` | 38 tests, OK (the junction test ran, not skipped, on the PM's machine) | MEASURED 2026-12-01 |
| Same suite with Git's `usr\bin\tar` first in `PATH` (what the PM's shell has) | 1 failure: the new generated-zip test, "Could not extract the tracked source archive into package staging" | MEASURED (F-54) |
| F-50 mutation (copy, short path): `index.html` and `styles.css` removed from the package file list, hash 751dddff827b to a6c9b28097a6 | RED: `test_package_archive_contains_root_page_and_stylesheet`, "'index.html' not found in {...}"; the other package tests stay green | MEASURED |
| F-51 mutation: `..` guard replaced by `$false` | RED: `test_parent_traversal_without_credential_name_is_rejected` | MEASURED |
| F-51 mutation: password/credential-name guard removed | RED: `test_password_path_without_parent_traversal_is_rejected` | MEASURED |
| New `serve-web.ps1` fallback (no Git metadata, as in an unzipped package): reparse-point guard on `src` replaced by `$false` | RED: `test_web_plan_rejects_src_junction_escape` | MEASURED |
| F-52: `LOCAL_DEMO.md` section "Restart / rehearsal after stopping PostGIS" (two named files removed with `-LiteralPath`, no recursion, then start-db, init-db, load-frozen) and a test that checks the text | documentation fix, the test only asserts the words; the commands were not run | READ |
| Second defect found by Codex and fixed in the same change: the old `serve-web.ps1` listed `src/` with `git ls-files`, which cannot work in an unzipped package (no `.git`); the new version falls back to a checked directory walk | correct reading of the code; the F-50 listing alone would not have made the unzipped page work | READ |

Findings:

- **F-50, F-51, F-52: fixed in the working tree, verified as above; open until the commit is pushed.**
- **F-53 [MEDIUM] `LOCAL_DEMO.md` step 6 documents `&date=YYYY-MM-DD`, which exists only on the unpushed branch `feature/local-demo-date-override` (worktree `.worktrees/frontend-date-override`, still at `0b68d4c` for its committed part).** Without it the page asks the API for the area's *current local date* (`backend/api/main.py` defaults to `local_today`), so a frozen snapshot of 2026-11-30 shows `no_run` on 2026-12-06 and the demo is empty. The date override is therefore needed for the frozen-demo path (SPEC A6), not optional.
  It touches `src/config.js` and `src/services/api.js` (front end, SWE 01's area, `check-d9.mjs` covers the request URL). Not reviewed by the PM yet (READ of the diff only, 2026-12-01).
  Fix: merge order is the date branch first (reviewed by the PM, `check-d9.mjs` and `check-confidence-reasons.mjs` run by the PM, SWE 01 told), then `feature/local-demo`; or, if `local-demo` goes first, mark step 6 "needs the date-override branch" so nobody follows a step that does nothing.
- **F-54 [LOW] `package.ps1` and `serve-web.ps1` call `tar` from `PATH`; Git's GNU `tar` (found first in the PM's shell and in `pwsh` started from it) reads `C:\...` as a remote host and fails.** The packaging step then stops with a clear message; the Windows `C:\Windows\System32\tar.exe` works (MEASURED above). Scenario: the owner starts `pwsh` from Git Bash. Fix: use `$env:SystemRoot\System32\tar.exe` explicitly (or .NET zip/tar extraction) and fail with a message naming it; the new test then passes in both environments.
- Observation, not a finding: a deep scratch path breaks `git archive --output` (Windows path length, about 260 characters) inside the generated-zip test; this was the PM's scratch folder, not the owner's. Keep the checkout path short when running the packaging test.

`QA: 2 new findings (C/H/M/L = 0/0/1/1) - 4 mutations RED for the named cause (F-50, F-51 twice, serve-web junction guard) - 1 reproduced environment failure (F-54) - not tested: the live kit on a clean copy, docker run, the browser, `feature/local-demo-date-override`, a push of these files (they were read from an uncommitted tree)`

#### REVIEW-017, third part — the push of the follow-up, checked by the PM 2026-12-01

MEASURED: `git ls-remote origin feature/local-demo` = `15304c589a360bf6220a11afc9142b4598ad77ce` ("Close REVIEW-017 local demo findings", 1 commit on `0b68d4c`); `origin/main` unchanged at `8bba7f8`. `git diff --name-only 0b68d4c origin/feature/local-demo` lists exactly the seven approved files and nothing else (no `src/`, no `demo-data/`, no `HANDOFF.md`).
The blobs of the five reviewed files have the reviewed SHA-256 prefixes (LOCAL_DEMO.md 0022a988e3a3, package.ps1 751dddff827b, serve-web.ps1 b70d5d958142, test_package.py 08d6a1ed8917, test_service_scripts.py 8f72b6321e0f): identical to what was reviewed. The added lines of `TASK.md` and `PROGRESS.md` contain no "PM-checked". Trial merge with `origin/main` clean. Suite from a `git archive` export of `15304c5` (Windows `tar` first in `PATH`): 38 tests, OK.
Status of findings: F-50, F-51, F-52 **closed** on the branch (verified by mutation in the second part); F-53 (date-override dependency) and F-54 (`tar` from `PATH`) **open**. The branch is **not merged**: the 15-minute clean-folder acceptance and the review of `feature/local-demo-date-override` come first.

#### REVIEW-017, fourth part — clean-folder acceptance of `feature/local-demo` `15304c5` (SPEC 4.8), run 2026-12-01 08:40 to 08:50 by the owner (commands) and the PM (checks)

Setup: `git clone --branch feature/local-demo` from the owner's GitHub fork to `D:\pelago-accept\repo` (HEAD `15304c5`, MEASURED by the script), the two git-ignored frozen-data files copied in, `package.ps1 -Date 2026-11-30`, the zip unpacked into `D:\pelago-accept\unzipped` (no `.git`), then `LOCAL_DEMO.md` followed with `pwsh` 7.7.0, Python 3.12, a new virtual environment. The PM's script `run-acceptance.ps1` hung after `start-api` (PM tooling defect: the hidden API process most likely kept the terminal pipe open; UNVERIFIED), so `serve-web.ps1` was started by hand as in step 5 of `LOCAL_DEMO.md`.

**VERDICT: the kit WORKS from a clean unzipped package; the acceptance criterion "the page shows API spots" is NOT met on this branch alone (F-53, now observed in the real page). Not merged; merge only together with, or after, the date-override change.**

| Check | Result | Label |
| --- | --- | --- |
| `package.ps1` | zip with 27 selected entries, verified (the F-50 fix works end to end) | MEASURED, script output, 3.3 s |
| Unzipped root | `index.html`, `styles.css`, `src`, `backend`, `tools`, `demo-data`, `.github`, 9 docs; no `.git` | MEASURED |
| venv and `pip install -r backend/requirements.txt` (PyPI, needs internet) | passed | MEASURED, 59.4 s |
| `start-db.ps1`, `init-db.ps1`, `load-frozen.ps1`, `start-api.ps1` | passed; `init-db` needed `-RecreatePostgisExtension` (F-55); the frozen-data hash was verified by the loader | MEASURED, 12.4 + 2.9 + 1.1 s |
| Time of the whole path from unzip, tool time only | about 80 s (the 15-minute target is met with a large margin; typing time and the one failed `init-db` attempt not counted) | MEASURED |
| API `/v1/health` | 200, `database: ok` | MEASURED |
| API `spots?boat_class=small&date=2026-11-30` | 200, status `ok`, 5 spots (FSI 86, 85, 82, 80, 77), all `confidence: low`, reason `chl_missing`; caveats `legal_layers_incomplete`, `no_official_warning_feed`, `no_thunderstorm_rule` | MEASURED |
| API `spots?boat_class=small` (no `date`, what this branch's page sends) | 200, status `no_run`, date 2026-12-01, no spots | MEASURED |
| API `date=2026-13-99` | 422 `validation_error` | MEASURED |
| CORS (`Origin` header, case-insensitive read) | allowed origin `http://127.0.0.1:9000` echoed; `http://evil.example` gets no allow-origin | MEASURED |
| Web server on 9000: `/`, `/index.html`, `/styles.css`, `/src/main.js`, `/src/services/api.js` | 200, `Cache-Control: no-store` | MEASURED |
| Web server: `/demo-data/*.sql`, `/demo-data/`, `/tools/local-demo/.local/database.env`, `postgres.env`, `/backend/requirements.txt`, `/LOCAL_DEMO.md`, `/.git/config`, `/src/`, and three traversal forms (`/src/../`, `%2e%2e`, nested) | all 404 | MEASURED |
| Page in the built-in browser (`?api=http%3A%2F%2F127.0.0.1%3A8000`): Thailand, Chonburi, "ชายฝั่งชลบุรี" | the area shows "ไม่มีจุดแนะนำ — ยังไม่มีผลคำนวณของวันนี้ ระบบจึงไม่แนะนำจุด" and **no demo spots**: decision D9 holds (a 200 never falls back to the demo); the honest `no_run` wording works | MEASURED |
| Page with `&date=2026-11-30` added (as in step 6 of `LOCAL_DEMO.md`) | the request in the network list is still `spots?boat_class=small` **without `date`**: the documented URL does nothing on this branch | MEASURED |
| Browser console | one uncaught `createRadialGradient ... non-finite` in `src/map/globe.js:83` at load, in a narrow, possibly hidden pane; not investigated (a layout size of 0 is the likely cause) | MEASURED, cause UNVERIFIED |
| Offline run (network cut), phone, 320 px, map tiles | not tested | — |

Findings:

- **F-53 [MEDIUM, now MEASURED in the real page]** as in the second part. Without the date-override change the demo page is empty on any day after 2026-11-30. The change is front-end code (`src/config.js`, `src/services/api.js`) on the local branch `feature/local-demo-date-override`, not pushed, not reviewed. **It must be pushed, reviewed (PM + `check-d9.mjs`), and merged before 2026-12-06**, or the API must serve the latest run when no date is given (a contract change, not proposed). Until then, `LOCAL_DEMO.md` step 6 is wrong.
- **F-55 [LOW]** `init-db.ps1` as written in step 2 of `LOCAL_DEMO.md` fails on the stock image `postgis/postgis:16-3.7` ("PostGIS is preinstalled outside schema extensions"); the remedy `-RecreatePostgisExtension` is explained only in a later paragraph. A new user stops at step 2. Fix: put the switch in step 2 with its condition (empty, disposable database; `RESTRICT` only) and a test that the text carries it. MEASURED 2026-12-01.
- PM tooling note (not a kit finding): `run-acceptance.ps1` waited on the output pipe of `start-api.ps1`. A future script should start the API detached and not pipe its output.

`QA: 1 new finding (C/H/M/L = 0/0/0/1, F-55); F-53 reproduced live - 2 reproduced - not tested: offline (network cut), a real phone, 320 px, map tiles, `feature/local-demo-date-override`, the `src/map/globe.js` console error`

### REVIEW-018 — date override `feature/local-demo-date-override` (F-53, Codex) and REVIEW-017 fifth part (F-54, F-55 on `feature/local-demo`), reviewed 2026-12-01 by the PM (PM 02)

State: both are **uncommitted working trees** of Codex (`.worktrees/frontend-date-override`, now based on `origin/main` `8bba7f8`, and `.worktrees/local-demo-codex`); nothing new on `origin`. The PM exported `origin/main` plus the three date-override files (`dv1`) and `origin/feature/local-demo` plus the four changed CX-5 files (`ld3`). The date override is front-end code in SWE 01's area; it was written by Codex at the owner's request (decision D12, owner approval recorded in Codex's PROGRESS.md).

**VERDICT: APPROVE both for commit and push, with three small conditions (C1 to C3 below). Not a merge to `main`.**

Hashes reviewed (first 12 hex of SHA-256 of the working files): `src/config.js` bc15d590b131, `src/services/api.js` 13d75bbf56fe, `tools/api-mock/check-local-date.mjs` 021070b83766; `LOCAL_DEMO.md` 3d15872f1242, `tools/local-demo/package.ps1` f54aec592b06, `tools/local-demo/tests/test_package.py` 28d0be5bfae0, `tools/local-demo/tests/test_service_scripts.py` 0bdb9573c467. `serve-web.ps1` is unchanged (b70d5d958142).

| Check | Result | Label |
| --- | --- | --- |
| Date override: scope | `src/config.js` (+25), `src/services/api.js` (+5 -2), new `tools/api-mock/check-local-date.mjs` (131 lines); nothing else | MEASURED (`git diff --stat`) |
| Date override: code read | the date goes into the request only when `api=` is an http URL on `localhost`, `127.0.0.1` or `[::1]` and exactly one date matching `YYYY-MM-DD` and a real calendar day (leap years handled) is present; anything else with a loopback `api=` returns `{kind:'error', reason:'invalid_local_date'}` before any `fetch`; without `api=`, or with a non-loopback or https `api=`, the URL is byte-for-byte the old one; the existing address-bar rule for `api` is unchanged and the new function repeats it | READ |
| `node tools/api-mock/check-local-date.mjs` on `dv1` (Node 22.23.5) | exit 0, 13 `ok` lines, no `FAIL` | MEASURED 2026-12-01 |
| `node tools/api-mock/check-d9.mjs` on `dv1` | exit 0, 35 `ok` lines, "D9 check passed" | MEASURED |
| `node tools/api-mock/check-confidence-reasons.mjs` on `dv1` | exit 0, 14 `ok` lines | MEASURED |
| Date override: 9 mutations on copies (protocol and loopback guard both removed, protocol alone, loopback alone, repeated dates accepted, no calendar validation, every year leap, day range not per month, invalid date still requests, date never sent); originals unchanged after each | **9 of 9 RED**, each with a message naming the cause (for example "request changed from the main default", "invalid leap day: invalid date must return an error state") | MEASURED |
| Real page, earlier today: the page of `feature/local-demo` without this change sent no `date` and showed "no recommendation" | the reason this change is needed | MEASURED (REVIEW-017 part 4) |
| F-54: suite from `ld3` with Git's GNU `tar` first in `PATH` (the case that failed on 15304c5) | 40 tests, OK | MEASURED |
| F-54 mutation: `$tar = (Get-Command tar).Source` restored, Git `tar` first | RED: `test_package_archive_contains_root_page_and_stylesheet` (behaviour) and `test_package_uses_windows_system_tar_executable` (text) | MEASURED |
| F-55: step 2 of `LOCAL_DEMO.md` carries `-RecreatePostgisExtension`, the "empty, disposable database" condition, `DROP ... RESTRICT` and "never uses CASCADE"; the restart section has the switch too; step 6 says it needs the date-override change | read and consistent with `init-db.ps1` (which resets only an empty database, only with `RESTRICT`) | READ |
| F-55 mutations: switch removed from step 2; "never uses CASCADE" changed to "may use CASCADE" | both RED: `test_init_step_documents_postgis_extension_reset_preconditions` | MEASURED |
| Added lines of `TASK.md` and `PROGRESS.md` | no "PM-checked" | MEASURED |

Findings:

- **F-54, F-55: closed on the working tree** (verified above); open until pushed.
- **F-53: closed on the working tree** (the override works and is guarded); the page still needs the push, the merge and a **live check** after the merge (the PM will run the acceptance script again with `&date=2026-11-30` and expect 5 spots).
- **F-56 [LOW] The change is not documented where the rules require it.** `README.md` (line 117, the `?api=` override; line 124, the D9 check) and `tools/api-mock/README.md` mention `check-d9.mjs` and `?api=` but not `?date=` or `check-local-date.mjs`; AGENTS.md section 7 lists the gates. Fix: two or three lines in each file in the same change.
- Observation, not a finding: an invalid date gives the generic "อ่านข้อมูลไม่ได้" error text (READ of `src/ui/area-text.js`), which never says the date is the problem. Acceptable for a loopback-only developer switch; SWE 01 may improve it with UI-1 (the date chip still shows today's date, not the snapshot's).
- Observation: the `LOCAL_DEMO.md` step 6 note "needs the date-override change" becomes stale after the merge; remove it in the merge change.

Conditions for the push (the owner's approval is separate):
- **C1** `TASK.md`: the box "PM 02 clean-folder acceptance" must not be ticked `[x]` by Codex; it is the PM's box and the acceptance criterion (the page shows API spots) is still open until the date override is merged. Reword it unticked, as "PM 02 ran it: kit passed, page criterion pending (REVIEW-017 part 4)".
- **C2** add the F-56 documentation lines to the date-override commit (`README.md`, `tools/api-mock/README.md`); the PM re-reads those two diffs only.
- **C3** the date override commit has exactly the three code files plus the two documentation files; the CX-5 commit has exactly `LOCAL_DEMO.md`, `package.ps1`, `test_package.py`, `test_service_scripts.py`, `PROGRESS.md`, `TASK.md`. Compare the working-file hashes above before staging.

`QA: 1 finding (C/H/M/L = 0/0/0/1, F-56) - 9 date-override mutations RED, 3 F-54/F-55 mutations RED, 3 node checks green - not tested: the date override in the real page and with the real API (needs the push, then the acceptance script with &date=), offline run, a phone, the map date chip (UI-1)`

#### REVIEW-018, second part — the pushes, checked by the PM 2026-12-01

MEASURED: `git ls-remote origin` gives `feature/local-demo-date-override` = `f777be4de0cd0832078048047754afa31aeac17c` ("Add loopback-only snapshot date override", 1 commit on `main` `8bba7f8`) and `feature/local-demo` = `632c65ea59373e98c3e9449c9f98d94e9355f29b` ("Fix local demo setup and archive extraction", 1 commit on `15304c5`); `main` is still `8bba7f8`.
File lists (`git diff --name-only` against the base): date override = `README.md`, `src/config.js`, `src/services/api.js`, `tools/api-mock/README.md`, `tools/api-mock/check-local-date.mjs` (the approved set, C3 met); local-demo = `LOCAL_DEMO.md`, `PROGRESS.md`, `TASK.md`, `package.ps1`, `test_package.py`, `test_service_scripts.py` (C3 met).
Hashes: the four reviewed CX-5 files are identical to the reviewed ones. The three date-override code files differ in raw SHA-256 only because the reviewed working copies had CRLF line endings and Git stores LF; after removing `\r` the content is identical byte for byte (MEASURED with `diff`).
Re-run on `git archive` exports of the pushed commits: `check-local-date.mjs` 13 ok, `check-d9.mjs` 35 ok, `check-confidence-reasons.mjs` 14 ok, all exit 0 (date override); `unittest discover tools/local-demo/tests` 40 tests OK with Git's `tar` first in `PATH` (local-demo).
Trial merges (`git merge-tree --write-tree`): `main` + date override clean; `main` + local-demo clean; `local-demo` + date override clean.
C1 met (the PM box is `[ ]` and reworded "PM 02 ran it: kit passed, page criterion pending the date override"). C2 met in form (README.md and tools/api-mock/README.md mention `?date=` and the new check). The added lines of `TASK.md` and `PROGRESS.md` contain no "PM-checked".

- **F-57 [LOW] `tools/api-mock/README.md` says the check verifies that "missing, repeated or invalid dates cannot silently select today's data".** For a loopback `api=` with **no** `date`, the page asks the API for its current date on purpose (`check-local-date.mjs` asserts exactly that, and `LOCAL_DEMO.md` step 6 says "Omit `date` to request the area's current local date"). Only empty, repeated and invalid dates are errors. Fix: "empty, repeated or invalid dates give an error and never fall back to today; omitting `date` asks the API for today". PM-written one-line fix proposed in the merge change.
- Stale text, not a finding: the pushed `TASK.md` still says "Commit/push await owner approval" for F-53/F-54/F-55; corrected in the merge change.

Open before 2026-12-06: merge both branches into `main`; rerun the clean-folder acceptance from `main` with `&date=2026-11-30` and expect 5 API spots with the trial label in the real page (not yet done: the date override has only been exercised with a stubbed `fetch` and, separately, the API answered 5 spots to `date=2026-11-30`); UI-1 (date chip), F-47 (Thai wording review), the restricted-water check of the 5 picks, the offline run, a real phone.

`QA: 1 finding (C/H/M/L = 0/0/0/1, F-57) - 3 trial merges clean, 3 node checks and 40 unit tests green on the pushed exports - not tested: the override in the real page with the real API, offline, a phone, UI-1`

#### REVIEW-018, third part — live acceptance from `main` `92a3a33`, 2026-12-01 (round 2, owner ran the commands, PM checked)

Setup as in REVIEW-017 part 4, but cloned from `main` (HEAD `92a3a33b7459c2a76155faa92e2264f67b669787`, checked by the script), `D:\pelago-accept2`. Steps measured by the script: package 2.9 s (27 entries), unzip 0.6 s, venv and pip 36.9 s, start-db 12.3 s, init-db with `-RecreatePostgisExtension` as in the new step 2 2.2 s (F-55 fix works), load-frozen 1.2 s, API detached 2.1 s. The script then failed at its own web step: a hidden `pwsh` without redirected output exited at once (PM script defect, measured; the same command with output redirected to files runs); the web server was then started by the PM with redirected output and the PM ran the checks by hand.

**RESULT: the acceptance criterion of 4.8 is MET on `main` for the first time: from an unzipped package the page shows API spots with the data date and the trial label.**

| Check | Result | Label |
| --- | --- | --- |
| Browser network list, page opened with `?api=http%3A%2F%2F127.0.0.1%3A8000&date=2026-11-30` | the request to the API carries `&date=2026-11-30` and returns 200 (the date override works in the real page) | MEASURED |
| Page, Thailand, Chonburi, "ชายฝั่งชลบุรี" | five spots drawn on the satellite map and listed; spot 01 at 12.575° N, 100.875° E, 86/100, "ความเชื่อมั่น: ต่ำ", "SST 2026-11-29 · คลอโรฟิลล์ ไม่มี (เมฆบัง)", "คำนวณเมื่อ 2026-11-30"; trial label "ทดลอง: ข้อมูลกฎหมายยังไม่ครบ ไม่ใช่สำหรับใช้จริง" and the warning that fishing bans, closed seasons and protected zones were not checked; the text says the points are "เพียงการจัดอันดับสภาพทะเล ไม่ใช่คำแนะนำให้ออกเรือ"; plain sentence that the point is a grid cell of about 5 km with no place name and no distance to a port | MEASURED (page text and screenshot) |
| Red banner | "ทะเลอยู่ระดับอันตราย ไม่ควรออกเรือ ... ลมแรงถึงระดับอันตรายสำหรับเรือเล็ก", dominant in the list and in the popup | MEASURED |
| API for the same date | `area_sea_state` level `red`, reason `wind_danger`, 50.4% of cells red, 40% yellow; all five spots have sea state `yellow` (`wind_caution`) and legal status `incomplete`; notices `trial_area`, `satellite_estimate_not_legal_boundary` | MEASURED |
| Without `date` (the old URL) the API answers `no_run` for 2026-12-01 | as before; the page needs the `date` parameter on any day after the snapshot | MEASURED |
| Web server: page, stylesheet, `src` 200; `demo-data`, `.local` credential files, `backend`, `LOCAL_DEMO.md`, `.git`, traversal forms 404; `Cache-Control: no-store` | all as required | MEASURED |
| CORS | `http://127.0.0.1:9000` allowed, `http://evil.example` not (read case-insensitively, as in part 4) | MEASURED (part 4) |
| Offline run, real phone, 320 px, map tiles, a second browser | not tested | — |

Observations for the owner (not code findings):

- **The frozen day is a bad day to show.** On 2026-11-30 the area sea state is red for small boats (wind) and chlorophyll is missing, so the demo opens with "ไม่ควรออกเรือ" and every spot has low confidence. That is honest, but it makes the first impression "the system says do not go". The choice of the frozen date is AI-3's unchecked item ("note of why that date") and the owner's question 12; a calmer day with chlorophyll coverage may demo better, or the "red day" can be the demo's point (the system refuses to bless a dangerous day). Decide before the freeze on Fri 12-04.
- The date chip still shows 1 Dec 2026 while the data is from 2026-11-30 (UI-1, SWE 01). The spot card says "คลอโรฟิลล์อายุ ไม่ทราบอายุ" for a missing value, which reads oddly (Thai wording, F-47 scope).
- The five picks are not yet checked against restricted waters: spot 01 (12.575° N, 100.875° E) lies south of the Sattahip area, spots 02 and 03 (12.925° N, 100.725° E and 12.975° N, 100.825° E) are off the Bang Lamung coast; whether any of them is near naval waters, a port approach, a farm or an artificial reef is UNVERIFIED and needs the owner's local knowledge (SPEC 10.1 item 4).

`QA: 0 new findings (C/H/M/L = 0/0/0/0) - live acceptance round 2 passed - not tested: offline, phone, 320 px, map tiles, other browsers, restricted-water check`

### REVIEW-019 — the three Codex follow-up branches `fix/backend-hygiene` `eace902`, `feature/backend-api` `9b92836`, `feature/daily-job` `e8cb4e3`, reviewed 2026-12-01 by the PM (PM 02)

Context: the code of these three branches reached `main` through REVIEW-009 to REVIEW-013. Each branch holds only today's follow-up commits (hygiene 1, backend-api 3, daily-job 2) on a base 44 to 49 commits behind `main` `3fcae4d`. Trial merges (`git merge-tree --write-tree`): clean for code; conflicts only in `PROGRESS.md`, `TASK.md` and (backend-api with daily-job) `HANDOFF.md`.
Method: `git archive` exports of `main` (`bm`) and of the trial-merged tree of `backend-api` (`bt`), a throwaway PostGIS (`postgis/postgis:16-3.7`, `127.0.0.1:55434`, random password in a file outside the repository, container removed afterwards), the pinned backend virtual environment of the PM's acceptance folder.

**VERDICT: APPROVE a selective merge** — take the code and documentation that carry value, leave out the redundant test hunk and the two `HANDOFF.md` files (see the table). No Critical or High finding.

| Check | Result | Label |
| --- | --- | --- |
| Backend suite without a database, merged tree | 414 passed, 52 skipped (main: 413 passed, 52 skipped; +1 is the new pooler test) | MEASURED |
| Backend suite on a real PostGIS (`PELAGO_REQUIRE_DB=1`), `main` | 465 passed, 0 skipped, 54.6 s | MEASURED 2026-12-01 |
| Same, merged tree of `backend-api` | 466 passed, 0 skipped, 50.6 s | MEASURED |
| `repository.py`: `SET TRANSACTION READ ONLY` as the first statement of each query transaction instead of the startup option (F-35, needed for transaction poolers) | read: correct order, `options` removed, `connect_timeout` kept | READ |
| Mutations of that change (copies, originals unchanged): statement removed; statement moved after the query; startup `options` put back | 3 of 3 RED: `test_repository_sets_read_only_inside_the_query_transaction` | MEASURED |
| Does the new form still refuse writes by a write-capable role? `PostgresRepository._query` with the throwaway server's superuser URL, old tree and new tree | both: `transaction_read_only` = `on`; `CREATE TABLE` and `CREATE TEMP TABLE` refused with `ReadOnlySqlTransaction`; resetting the setting refused; the probe table does not exist afterwards; identical for old and new | MEASURED |
| A real transaction pooler (Supabase) | not available | UNVERIFIED (as Codex says) |
| F-41 documentation: `CORS_ALLOW_ORIGINS` text in `API.md` and `backend/README.md` against `api/main.py` | the default (`http://localhost:8000`, `http://127.0.0.1:8000`) and the rejection of `*`, paths and credentials match the code | READ |
| F-32 test change in `backend-api` | **redundant**: `main` already contains the F-32/F-43 rewrite (`drop_picks()` each round, expected status `ok`, spot count asserted); Codex's branch is based on the older tree and adds a second `DELETE` before the red update, which changes nothing that is asserted; it also drops an unused `import re` (no use of `re.` in either tree) | READ + MEASURED (466 passed with it) |
| F-42 (daily-job overlap): Codex's note says READ only, UNVERIFIED; PM reproduction with three scratch tests on the real PostGIS: (1) while a second session holds the ingest lock, `run_daily` returns `failed` / `ingest_failed`, runs no later stage, builds no fetcher and writes no job row; (2) the lock is held across statements and freed when that session closes; (3) the ingest lock stays held while the other stage locks are taken on the same connection | 3 passed | MEASURED |
| F-42 mutations (copies): `try_lock` always `True`; session lock replaced by `pg_try_advisory_xact_lock` | both RED (the AssertionError of the fetcher guard, then the failed assertions) | MEASURED |
| `fix/backend-hygiene`: the F-22 line says both NOAA chlorophyll dataset ids answered `.das` 200 and a one-cell CSV 200 with the `chlor_a` header, values `NaN` (endpoint and schema only) | not re-measured by the PM (no owner yes for a request to `coastwatch.noaa.gov`); consistent with the live run of 2026-11-30 where both chlorophyll sources answered `no_recent_data` | REPORTED |

Findings:

- **F-58 [LOW] Redundant, second F-32 fix on `feature/backend-api`.** A merge would add a duplicate `DELETE` block to `test_db_roundtrip.py` for no gain, because the branch predates the rewrite already on `main`. Fix: leave that file as `main` has it (done in the selective merge). Cause: branches cut from an old `main`; ask Codex to rebase before further work.
- **F-59 [LOW] The API's red-sea guards have no test that can fail.** Removing `or row.get("sea_state_level") == "red"` in `api/main.py` (`_filter_spots`) leaves 27 API tests and the PostGIS test green; removing `AND m.sea_state_level <> 'red'` in the SQL of `repository.py` leaves the PostGIS test green (both MEASURED, copies). The state they guard cannot occur through the database today: `recommendations` has a foreign key to `cell_mask_daily` that includes `eligible`, and a red cell is ineligible, so they are defence in depth. Fix: a unit test that passes `_filter_spots` a row with `sea_state_level = "red"` (and the other flags true) and expects no spot; the SQL guard cannot be tested without dropping the foreign key and may stay as is. **CLOSED 2026-12-01 (REVIEW-021):** `backend/tests/test_api_filter.py` added; removing the guard turns the red-row case RED.
- **F-42 closed as not reproduced.** Overlapping daily runs are refused at the ingest lock; the PM's three tests show it and two mutations make them fail. The tests live in `backend/tests/test_jobs_lock_db.py` in the merge change (PM-written, not an independent review).
- **Process incident (PM, 2026-12-01):** the first run of the F-42 mutations let `run_daily` reach the real ingest sources and sent public data requests to the NOAA ERDDAP and Open-Meteo servers (a few requests per run, two runs; exact count not measured; no credentials, no personal data). The tests were then changed so that no fetcher can be built, and every later run set a dead local proxy for `requests`. Nobody had approved those requests; the owner is told.

Selective merge (the plan the owner approves): from `backend-api` take `backend/api/repository.py`, `backend/tests/test_repository_pooler.py`, `backend/README.md`, `API.md` and the F-35 and F-41 status lines of `TASK.md`; leave `backend/tests/test_db_roundtrip.py` as on `main`; take no `HANDOFF.md` from either branch. From `fix/backend-hygiene` take the F-22 tick with its text relabelled REPORTED. From `feature/daily-job` take only the F-42 note, replaced by the result above. Add the PM-written `backend/tests/test_jobs_lock_db.py`.

`QA: 2 findings (C/H/M/L = 0/0/0/2, F-58 and F-59) - 3 pooler mutations RED, 2 F-42 mutations RED, 2 guard mutations GREEN (F-59) - F-42 not reproduced - not tested: a real transaction pooler, the NOAA claim (REPORTED), the F-59 unit test (proposed, not written)`

### REVIEW-020 — `feature/ui-demo-polish` (SWE 01) `dbf6e27`, 4 commits on `main` `8775ff6`, reviewed 2026-12-01 by the PM (PM 02)

Scope (MEASURED, `git diff --stat`): 12 files, +269 -12: `src/config.js`, `src/main.js`, `src/map/globe.js`, `src/services/api.js`, `src/services/area-spots.js`, `src/ui/area-text.js`, `src/ui/overview.js`, `src/ui/strings-th.js`, `tools/api-mock/README.md` and three new checks (`check-data-date.mjs`, `check-reason-sentence.mjs`, `check-zero-size.mjs`). Nothing in `backend/`, `tools/local-demo/` or `LOCAL_DEMO.md`. The branch is not behind `main`, so the merge is a fast-forward; the trial merge is clean.

**VERDICT: APPROVE** (no Critical, High or Medium finding). Not yet seen in the real page against the live API: do that after the merge (PM acceptance script with the dated URL).

| Check | Result | Label |
| --- | --- | --- |
| Six node checks on a `git archive` export (Node 22.23.5) | `check-d9` 35 ok, `check-local-date` 13 ok, `check-confidence-reasons` 14 ok, `check-data-date` 14 ok, `check-reason-sentence` 3 ok, `check-zero-size` 3 ok; all exit 0, no FAIL | MEASURED 2026-12-01 |
| UI-1 code read: the chip shows the API body's `date` only when `api=` in the address bar is an http loopback URL, the state is `ok` and the date is a real calendar day (`dataDateForChip`, `interpretBody`, `area-spots.js`); otherwise it shows today as on `main`; the URL parameter is never used for the chip | correct; production default (no `api=`, non-loopback `api=`, any non-ok answer) unchanged; D9 untouched (no change to the fallback rules) | READ |
| UI-1 mutations on copies (originals unchanged): the loopback condition removed; the body date not validated | both RED ("production default ... chip is 30 พ.ย. 2569, expected 1 ธ.ค. 2569"; "date 2026-02-30 ... chip is 2 มี.ค. 2569") | MEASURED |
| UI-1 mutations: the `ok` test removed in `overview.js`; `dataDate` kept for a non-ok result in `area-spots.js`; both together | **GREEN** each, and GREEN together: three layers make the same decision (`interpretBody` sets `dataDate` only on the ok path, a `no_run` case is in the check), so each is redundant, not unsafe | MEASURED (observation O-1) |
| Wording: with chlorophyll null the sentence says "ยังไม่มีข้อมูลคลอโรฟิลล์" once and prints no age for it; the duplicate `chl_missing` reason is dropped | mutation (branch removed) RED in `check-reason-sentence`; the Thai is still AI-written and goes to the native reader (F-47) | MEASURED + READ |
| `globe.js` render loop: a 0 x 0 map gives a NaN camera radius, `createRadialGradient` throws and the loop dies; the new guard measures again each frame, draws nothing while the map has no size, and re-aims the camera when it has one | mutations RED: guard removed (`createRadialGradient: non-finite value NaN`), camera not re-aimed (same error at frame 7). Whether a normal phone gets a 0 x 0 map is UNVERIFIED (a hidden tab or pane does) | MEASURED (without a browser) |
| Mobile numbers (headless Chrome, 375x812 and 320x640, all external hosts stubbed): 31 local requests, 171 395 bytes (27 js 144 kB, css 17 kB, html 3.5 kB); DOMContentLoaded 378 to 409 ms; no horizontal scroll; contrast red box 12.4:1, legal box 11.1:1 | imagery bytes not included; the mock API has 3 spots, not 5; a real phone and sunlight are not tested | REPORTED by SWE 01, not reproduced |
| Tap targets under 44 px (SPEC L5): breadcrumb buttons 24 px high, zoom buttons 34 x 32, main `.btn` 36 to 41 px | open, no fix made (nothing hides the red box or the legal label) | REPORTED (observation O-2) |

Observations (no action needed before the demo):

- **O-1** The two non-ok guards for the chip cannot be tested one by one; the behaviour is covered by `check-data-date` ("empty answer no_run with a date" shows today). Fine as defence in depth.
- **O-2 [LOW] Small tap targets** on the breadcrumb and zoom buttons for fingers and gloves (SPEC L5, P1). Fix after the real-phone test if the testers struggle.

`QA: 0 findings (C/H/M/L = 0/0/0/0), 2 observations - 5 of 8 chip/wording/render mutations RED, 3 GREEN (the redundant non-ok guards, each alone and both together; see O-1) - not tested: the real page against the live API, a real phone, imagery bytes, the mobile numbers (REPORTED)`

### REVIEW-021 — Codex: `feature/demo-dated-url` `4e8b1ab` and `test/f59-red-guard` `28110b2`, 2026-12-01 (PM 02)
**VERDICT: APPROVE both** (no finding above Low). Both are 1 commit on `8775ff6`, 5 behind `main` (docs only); trial merges: code clean, `PROGRESS.md`/`TASK.md` conflicts only.
- Dated URL (A1): `serve-web.ps1` prints the URL with `-Date` (validated), else the only `demo-data/th-chonburi-coast-YYYY-MM-DD.sql` date; two snapshots refuse, none prints a notice; docs updated. MEASURED: `tools/local-demo` suite 46 OK (Git `tar` first in PATH); 4 mutations RED for the named test (refusal removed, `-Date` not validated, date never added, name pattern loosened). Not yet seen: the printed URL opened in the real page (PM acceptance).
- F-59 closed: `backend/tests/test_api_filter.py` (red row rejected, yellow kept); MEASURED 2 passed; removing the red guard in `api/main.py` goes RED (red case) with yellow still passing.
- Codex's independent read of my `test_jobs_lock_db.py` (F-60 [LOW], REPORTED, on local `fix/f42-require-db`, not pushed): under `PELAGO_REQUIRE_DB=1` without a DSN my three tests skip silently instead of failing. Accepted as a defect of my file; fix when pushed.
`QA: 1 finding (C/H/M/L = 0/0/0/1, F-60) - 5 mutations RED - not tested: the dated URL in the real page, a PostGIS run of the F-42 cases Codex suggests (other run date, lock inside a transaction)`

### REVIEW-022 — AIE 01 `feature/ai3-picks-review` `0fc331f` (docs only), 2026-12-01 (PM 02)
**VERDICT: APPROVE.** `docs/PICKS_REVIEW.md` (+176) and one AI-3 tick; 10 behind `main`, no code. Re-derived from the snapshot text with my own parser (MEASURED, read only): hash, 187,486 bytes, 669 lines; rows 200/200/200/5/8; chlorophyll null in all 200 cells; sea state red 68, yellow 96, green 36, eligible 61; 8 job rows as stated; the 5 picks' FSI, depth, SST, wave, wind and the coast distances recomputed from `land.geojson` (7.4, 15.1, 6.9, 4.9, 11.7 km) all equal. Past-day numbers are RECORDED, licence statements UNVERIFIED (both labelled); section 2D is left empty for the owner and nothing is invented.
Carry forward: picks 4 and 5 have wind 29.0 and 29.1 km/h against the red limit 30 (a yellow spot inside a red area: the box wins, say it); the F-10 retrieval-time label would make a frozen PAST date look fresh (a reason to keep 2026-11-30); on demo day `/freshness` will call this run old (compute older than 36 h, READ of `api/main.py`; the page does not call it today): re-check at rehearsal. The tick says the run was made by Codex and AIE 01: the snapshot is Codex's, AIE 01's own run is RECORDED only.
`QA: 0 findings - 3 observations - not tested: the snapshot loaded into PostgreSQL by AIE 01 (the PM's live run did), restricted waters (owner's list), any new date`

## 8. Demo script and run sheet, Sunday 2026-12-06

This was `docs/DEMO.md`; where its text says "this file" it means this section. How to run the local demo is in [`README.md`](README.md).

Draft of 2026-12-01 by the PM seat (PM 02). Everything marked **[OWNER]** needs the owner's answer. Facts in section 8.2 were measured on 2026-12-01 with the
frozen snapshot of **2026-11-30**; if the frozen date changes, re-measure section 8.2 before the rehearsal. Where this section and "Local demo" in `README.md` disagree about a command, "Local demo" in `README.md` wins.

### 8.0 What this demo is

- A **local run on one machine, not a deployment**: PostGIS in a container, the read-only API on `127.0.0.1:8000` (default; `8500` when Windows reserves 8000, see 8.4), the static page on `127.0.0.1:9000`. Nobody else can open it from another device.
- It shows **real, filtered, dated recommendations** for one area, `th-chonburi-coast`, from a **frozen run of one past date** (so a NOAA outage on the day cannot break it).
- Only the map pictures (NASA, Esri) need the internet. The recommendations do not.
- Everything is labelled **trial**: the legal layers are incomplete and the model has never been checked against real catches.

The honesty rule for the whole demo: say what the system **can** show and what it **cannot**. If a sentence would make a fisher go to sea because of us, do not say it.

### 8.1 Words to use and words never to use

| Say | Never say |
| --- | --- |
| "Where sea and satellite conditions look favourable" | "Where the fish are", "a good catch is guaranteed" |
| "Trial: the legal layers are incomplete" | "Legal to fish there", "safe to go out" |
| "This is a frozen run from <DATE>, <N> days old" | "Live", "today's data" |
| "Local run on this laptop" | "Deployed", "online" |
| "Confidence is low because satellite chlorophyll is missing" | "Accurate", "validated" |
| "The system shows the sea state first; red means do not go" | Any wording that reads as a go-ahead |
| "In a typical month, commercial boats in this province usually land these animals" (AI panel) | "This year's forecast", "what you will catch", "where to fish" |
| "Across all provinces the model's error is a little lower than a plain average, and still large; in some provinces the plain average does as well" | "The AI is N% accurate", "better everywhere" |
| "The fish index (FSI) is a fixed scoring rule; the landing estimate is a small trained model" | "AI scores the spots", "works for any country" |

### 8.2 What is on the screen (measured 2026-12-01, frozen date 2026-11-30)

| Item | Value | Label |
| --- | --- | --- |
| Page URL | `http://127.0.0.1:9000/?api=http%3A%2F%2F127.0.0.1%3A8000&date=2026-11-30` (**the `date` part is required**, see section 8.6); with the API on 8500 replace `8000` by `8500` | MEASURED |
| API port | `8000` by default. On 2026-12-07 Windows reserved TCP 7933-8032 after the database container started (`netsh interface ipv4 show excludedportrange protocol=tcp`), so nothing could bind 8000. Use `start-api.ps1 -Port 8500` and `serve-web.ps1 -ApiPort 8500`; both refuse ports below 1024 and the web (9000) and database (55432) ports | MEASURED |
| Path in the page | left menu "สำรวจแหล่งปลา" (explore) → country "ประเทศไทย" → province "ชลบุรี" → "ชายฝั่งชลบุรี" | MEASURED in a narrow pane; confirm on the demo screen |
| Spots | 5, ranks 1 to 5, FSI 86, 85, 82, 80, 77, all drawn on the satellite map | MEASURED |
| Spot 1 | 12.575° N, 100.875° E, "ความเชื่อมั่น: ต่ำ", "SST 2026-11-29 · คลอโรฟิลล์ ไม่มี (เมฆบัง)", "คำนวณเมื่อ 2026-11-30" | MEASURED |
| Why low confidence | chlorophyll is missing for the whole day (reason `chl_missing`); sea-surface temperature is 1 day old | MEASURED |
| Area sea state | **red**, wind danger for a small boat (about 50% of water cells red, 40% yellow); the page says "ทะเลอยู่ระดับอันตราย ไม่ควรออกเรือ" in a red box | MEASURED |
| Each spot's own sea state | yellow (wind caution); no spot lies in a red cell | MEASURED |
| Legal label | "ทดลอง: ข้อมูลกฎหมายยังไม่ครบ ไม่ใช่สำหรับใช้จริง"; fishing bans, closed seasons and protected zones are not checked | MEASURED |
| Place names | none: the page says a spot is a grid cell of about 5 km with no place name and no distance to a port | MEASURED |
| Header date chip | in the frozen local run it shows the data date, worded as the latest data: say it is the frozen day (N12 in `TASK.md` 5.2) | REPORTED SWE 01 12-05 |
| AI panel (button "AI ปลาขึ้นท่า") | a Thai province name and a month 1 to 12 give at most five species with typical-month tonnes and price; anything else shows "ข้อมูลไม่ถูกต้อง (invalid input)"; needs `backend/landing/model.json` | MEASURED 12-04, API re-checked 12-05 |
| Moon on a spot card | two different values can show on one card (N11): do not point at the moon row | REPORTED SWE 01 12-05 |
| Sample values on the page | waves and wind, fuel price, tide on the lower cards are labelled sample values, not data | MEASURED |

**[OWNER]** The frozen day is a day with dangerous wind and no chlorophyll, so the page opens with "do not go out" and low confidence everywhere. Decide before the freeze on Fri 2026-12-04:
(a) keep it and make it the point ("the system refuses to bless a dangerous day, and says why"), or (b) freeze a calmer day with chlorophyll coverage. Date chosen: **<DATE>**.

### 8.3 Built and not built (as of 2026-12-01)

**Built and run end to end**

- Daily job for one area: ingest (sea-surface temperature, chlorophyll with a second satellite as fallback, depth, waves and wind), mask (land, the national sea zone (EEZ), sea state, forecast present), fish-suitability index v1 (FSI), pick of the top 5 spots 10 km apart.
- Read-only API (FastAPI) in front of PostGIS; every response carries the data date, the confidence and the reason, the sources, and the caveats.
- Front end that reads the API; if the API is unreachable (network error or a server error) it shows a labelled demo path, never after a normal answer.
- Landing estimate panel and its two API routes, on this laptop only: commercial landings per province and month, learned from Department of Fisheries files whose source page and licence are not confirmed.
- Local kit: start the database, load a frozen day, start the API and the page, build a zip. Measured from an unzipped folder: about 80 seconds of tool time plus a one-time package install (37 to 59 s, needs the internet).

**Not built, and said so**

| Missing | Meaning for the audience |
| --- | --- |
| Legal layers (fishing bans, closed seasons, protected zones, disputed waters) | every spot stays "trial"; the system does not know where fishing is forbidden |
| Check against places a fisher knows are off limits (naval waters, port approaches, fish farms, artificial reefs) | the 5 spots are **not** checked for these (open item) |
| Catch log and the morning message | the loop is open: the system cannot learn from real catches and does not push anything to a phone |
| Tuning and validation of the FSI | no accuracy claim; a back-test showed maps a week apart agree little (mean Spearman 0.19), most of it from the temperature front |
| Place names, nearest port and distance | spots are coordinates; ports list not started |
| A second area, a deployed service, an alert when data is stale | one area, one machine |
| Native-speaker review of the Thai wording | the Thai was written by an AI and has not been read by a fisher (open item F-47) |
| Fish identification, trip journal, prices | mock-ups, labelled as samples |

### 8.4 Run sheet

#### 4.1 The day before (Sat 2026-12-05, no new features)

- [ ] **Back up the two frozen-data files** (`demo-data/th-chonburi-coast-<DATE>.sql` and `.attribution.md`) to a second place; they are git-ignored and live in one folder only.
- [ ] Machine has Docker Desktop running, PowerShell 7 (`pwsh`), Python 3.11 or newer, a clean unzipped copy of the package (not the development checkout).
- [ ] One-time setup done with the internet on: `python -m venv backend/.venv` and `backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt`.
- [ ] Ports 8000, 9000 and 55432 are free; no old container named `pelago-local-demo-postgis`.
- [ ] Run `netsh interface ipv4 show excludedportrange protocol=tcp` **after step 1** (the range can appear once the database container runs). If 8000 lies inside a listed range, use API port 8500 in steps 4 to 7. `start-api.ps1` then says the port is reserved by Windows, not just in use. Do not restart `winnat` to free it: that can break the container's published port.
- [ ] Full rehearsal done **with the network cut** (only the map pictures may be missing) and timed; second rehearsal done.
- [ ] A backup recording of a good run exists on the laptop and on a phone.
- [ ] For the AI panel in the unzipped copy: copy `backend/landing/model.json` into the copy's `backend/landing/` (it is never in git or in the zip; train it once with `python -X utf8 AI/train.py` where the data files are), then ask the panel once.

#### 4.2 Thirty minutes before (from the project root of the unzipped copy, each in PowerShell 7)

Once before that, with the internet on, in the unzipped copy: `python -m venv backend/.venv`, `backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt`, and copy `backend/landing/model.json` (it is not in the zip) into `backend/landing/`; without it the AI panel has no model.

1. `pwsh -File tools/local-demo/start-db.ps1` (about 12 s)
2. `pwsh -File tools/local-demo/init-db.ps1 -RecreatePostgisExtension` (about 3 s; only on this empty, disposable database)
3. `pwsh -File tools/local-demo/load-frozen.ps1 -Date <DATE>` (about 1 s)
4. `pwsh -File tools/local-demo/start-api.ps1` (about 2 s; add `-Port 8500` if 8000 is reserved)
5. In a second terminal: `pwsh -File tools/local-demo/serve-web.ps1` (leave it open; add `-ApiPort 8500` if the API runs on 8500, it only changes the URL the script prints)
6. Open `http://127.0.0.1:9000/?api=http%3A%2F%2F127.0.0.1%3A<API_PORT>&date=<DATE>` (`<API_PORT>` is 8000, or 8500 as in step 4) and click through to "ชายฝั่งชลบุรี"; confirm 5 spots, the red box and the legal label. Leave the tab open.
7. Before showing the page, open `http://127.0.0.1:<API_PORT>/v1/health` and expect `database: ok`: a cached page can look live after the API has stopped.

If the database was stopped since the last run its data is gone: remove the two stale files `tools/local-demo/.local/postgres.env` and `tools/local-demo/.local/database.env`, then repeat steps 1 to 3 (see "Restart / rehearsal" in "Local demo" in `README.md`).

#### 4.3 After the demo

`pwsh -File tools/local-demo/stop-api.ps1`; Ctrl+C in the web terminal, then `pwsh -File tools/local-demo/cleanup-web.ps1`; then `docker stop pelago-local-demo-postgis`.

### 8.5 Talk track (about 5 minutes; **[OWNER]** confirm the format and the time slot)

| Time | Do | Say (English notes; deliver in Thai) |
| --- | --- | --- |
| 0:00 | Title screen, the page open on the globe | Fishers pick where to go by habit and rumour. Pelago reads sea and satellite data and says where conditions look favourable, how sure it is, and how old the data is. |
| 0:30 | Say it before the screen: local run, frozen date | This is a local run on this laptop, from a frozen run of <DATE>. It is a trial, not a service. |
| 1:00 | Click Explore, Thailand, Chonburi | One area for now: the Chonburi coast. Five suggested cells, drawn on the satellite map. |
| 1:30 | Point at the **red box** | The system looks at the sea first. On this day the wind is dangerous for a small boat, so the page says "do not go out", and says why. The spots below are only a ranking of conditions, not advice to sail. |
| 2:15 | Point at the legal label | Trial: the legal layers are incomplete. We do not yet know fishing bans, closed seasons or protected zones. We say that on the screen. |
| 2:45 | Click spot 1 | FSI 86 out of 100, confidence low. Why: satellite chlorophyll is missing today. Sea temperature is one day old. Computed on <DATE>. The spot is a 5 km grid cell with no place name. |
| 3:30 | Show the satellite-data screen with the credits (confirm the menu item in the rehearsal) | Data: NOAA CoastWatch (sea temperature, chlorophyll, depth), Open-Meteo (waves, wind), Marine Regions sea boundaries (CC BY 4.0), Natural Earth coast. Open-Meteo is free for non-commercial use only. |
| 3:45 | Open "AI ปลาขึ้นท่า", ask ชลบุรี month 12, then month 13 | A typical month from past commercial landings, by landing province, not a fishing spot and not this year's forecast. The test line under it is the all-province average. ปลาเป็ด is a mixed category in the statistics, not one species (confirm the wording with a fisher). A wrong input is refused, never guessed. |
| 4:00 | Say what is not built | No catch log yet, no morning message to a phone, the index is not tuned or checked against catches, one area only, Thai wording not yet read by a fisher. |
| 4:30 | Close | Next: legal layers, place names and ports, a catch log so the system can learn, a native-speaker review, then a deployed service. |

### 8.6 If something goes wrong

| Symptom | Likely cause | Do |
| --- | --- | --- |
| Page says "ไม่มีจุดแนะนำ, ยังไม่มีผลคำนวณของวันนี้" | the URL has no `&date=<DATE>`, so the page asked for today (the API answers `no_run`); no matching frozen snapshot was found | check `demo-data`; when there is one snapshot, rerun `serve-web.ps1`; when there are several, pass `-Date YYYY-MM-DD` |
| Page says it cannot read the recommendations | API not running, or the database container is gone | check `http://127.0.0.1:<API_PORT>/v1/health`; restart as in 4.2 |
| `start-api.ps1` says the port is reserved by Windows | Windows excluded a port range that contains 8000 (seen after the database container started) | start the API with `-Port 8500` and open the page with `%3A8500`; see 8.4 |
| `start-db.ps1` refuses ("credential file already exists without a container") | the container was stopped earlier; its data is gone | the restart note in 4.2 |
| `init-db.ps1` fails with "PostGIS is preinstalled outside schema extensions" | the switch was left out | run it with `-RecreatePostgisExtension` |
| A port is "already in use" | an old run or another program | stop it (for the API: `stop-api.ps1`), then start again |
| Map pictures are grey or missing | no internet | say so; the recommendations do not depend on it |
| Nothing works in the last 10 minutes | machine, Docker, or ports | play the backup recording; do not debug in front of the audience |

### 8.7 Questions people will ask, and honest answers

- **Is this live?** No. It is a frozen run of <DATE>. A daily job exists, but as far as we know it has been run end to end on real data only once (2026-11-30).
- **How accurate is the AI?** It is a small trained model on commercial landing statistics. Its error is still large; across all provinces it is a little lower than a plain monthly average, in some provinces it is not. We do not quote an accuracy percentage and we make no catch claim.
- **Does it tell me where the fish are?** No. It ranks sea conditions that fish are often associated with. There is no catch log, so nothing has been checked against catches.
- **Can I go fishing where it says?** No claim of any kind. The legal layers are incomplete, and the 5 spots have not been checked against restricted waters.
- **Why is everything low confidence?** Satellite chlorophyll is missing for the day, and the API lowers the confidence for that (reason `chl_missing`). A back-test showed that dropping chlorophyll changes the ranking little (Spearman 0.95), but we show the low confidence honestly instead of hiding it.
- **Why is the sea red?** Wind above the danger level for a small boat in about half of the area's water cells; the rule is in the area configuration.
- **Why do the spots move from week to week?** In a back-test, maps one week apart agreed little. We have not tuned this and say so.
- **Who owns the data and can I use it?** See section 8.8; Open-Meteo is for non-commercial use only, so a commercial service needs another weather source.
- **Does it store anything about me?** The API stores nothing about callers; pins and notes stay in the browser. (There is no privacy text on screen yet.)
- **Can I try it on my phone?** Not on 2026-12-06: it runs on this laptop only. A deployed version comes later.

### 8.8 Attribution to show or read out

NOAA CoastWatch ERDDAP (sea-surface temperature MUR, VIIRS chlorophyll, ETOPO 2022 depth); Open-Meteo Marine and Forecast APIs (non-commercial use); Flanders Marine Institute (VLIZ) Maritime Boundaries Geodatabase from Marine Regions, CC BY 4.0; Natural Earth coastline (public domain); NASA GIBS and Esri World Imagery (Esri, Maxar, Earthstar Geographics) for the map pictures. The frozen data's own attribution text is `demo-data/th-chonburi-coast-<DATE>.attribution.md`. Redistribution of the frozen data outside the team is **not yet approved** (**[OWNER]**).

### 8.9 Open items before the demo (see `TASK.md` 5.2 and [`SPEC.md`](SPEC.md) section 10)

- **[OWNER]** frozen date; format and time of the slot; two or three local Thai testers; a fisher or someone who knows fishing to read the Thai wording; the restricted waters along the Chonburi coast that the owner knows.
- Check the 5 spots against those restricted waters (not done).
- Page wording and panel fixes N1, N8, N11 and N12: deferred by the owner on 2026-12-05 (`TASK.md` 5.2).
- Measure the first load on a mid-range phone, 320 px layout, contrast; run once with the network cut.
- Red-team pass by a reviewer who did not write the code.

### 8.10 Rehearsal log (fill in)

| # | Date | Who | Network cut? | Time (min) | What went wrong | Fixed? |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 2026-12-05 | Claude SWE 01 (partial: from the `swe-d1` worktree, not from the package; desktop browser pane) | no | not timed | N11 two moon values on spot 1; N12 "today" and "latest" wording; N1 on the AI panel; the data screen was opened by script, so its click path is not confirmed | no |
| 2 | 2026-12-05 | owner (script) and Claude SWE 01 (browser), from a package of `f0b81ad` | no | steps 1-4: about 10 s; browser checks: about 1 min; talk not timed | the web server did not start in the window the rehearsal script opened (it served at once in a normal terminal); N11; N12; the data screen showed 3 NOAA sources as not connected | no |

Say or avoid, from rehearsal 1: the satellite data screen reports the NOAA sources as not connected (the browser's own
live request is blocked by CORS; the recommendations come from the backend's frozen run); the same screen says FSI is
evaluated "with AI", but FSI is a fixed score, so do not repeat that; the lower cards (waves, wind) are sample values and
sit next to the red wind warning, so call them samples; on a short screen scroll the AI panel to show its limits.
