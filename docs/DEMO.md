# Pelago Asia — demo script and run sheet (Sunday 2026-12-06)

Draft of 2026-12-01 by the PM seat (PM 02). Everything marked **[OWNER]** needs the owner's answer. Facts in section 2 were measured on 2026-12-01 with the
frozen snapshot of **2026-11-30**; if the frozen date changes, re-measure section 2 before the rehearsal. Where this file and `LOCAL_DEMO.md` disagree about a command, `LOCAL_DEMO.md` wins.

## 0. What this demo is

- A **local run on one machine, not a deployment**: PostGIS in a container, the read-only API on `127.0.0.1:8000`, the static page on `127.0.0.1:9000`. Nobody else can open it from another device.
- It shows **real, filtered, dated recommendations** for one area, `th-chonburi-coast`, from a **frozen run of one past date** (so a NOAA outage on the day cannot break it).
- Only the map pictures (NASA, Esri) need the internet. The recommendations do not.
- Everything is labelled **trial**: the legal layers are incomplete and the model has never been checked against real catches.

The honesty rule for the whole demo: say what the system **can** show and what it **cannot**. If a sentence would make a fisher go to sea because of us, do not say it.

## 1. Words to use and words never to use

| Say | Never say |
| --- | --- |
| "Where sea and satellite conditions look favourable" | "Where the fish are", "a good catch is guaranteed" |
| "Trial: the legal layers are incomplete" | "Legal to fish there", "safe to go out" |
| "This is a frozen run from <DATE>, <N> days old" | "Live", "today's data" |
| "Local run on this laptop" | "Deployed", "online" |
| "Confidence is low because satellite chlorophyll is missing" | "Accurate", "validated" |
| "The system shows the sea state first; red means do not go" | Any wording that reads as a go-ahead |

## 2. What is on the screen (measured 2026-12-01, frozen date 2026-11-30)

| Item | Value | Label |
| --- | --- | --- |
| Page URL | `http://127.0.0.1:9000/?api=http%3A%2F%2F127.0.0.1%3A8000&date=2026-11-30` (**the `date` part is required**, see section 6) | MEASURED |
| Path in the page | left menu "สำรวจแหล่งปลา" (explore) → country "ประเทศไทย" → province "ชลบุรี" → "ชายฝั่งชลบุรี" | MEASURED in a narrow pane; confirm on the demo screen |
| Spots | 5, ranks 1 to 5, FSI 86, 85, 82, 80, 77, all drawn on the satellite map | MEASURED |
| Spot 1 | 12.575° N, 100.875° E, "ความเชื่อมั่น: ต่ำ", "SST 2026-11-29 · คลอโรฟิลล์ ไม่มี (เมฆบัง)", "คำนวณเมื่อ 2026-11-30" | MEASURED |
| Why low confidence | chlorophyll is missing for the whole day (reason `chl_missing`); sea-surface temperature is 1 day old | MEASURED |
| Area sea state | **red**, wind danger for a small boat (about 50% of water cells red, 40% yellow); the page says "ทะเลอยู่ระดับอันตราย ไม่ควรออกเรือ" in a red box | MEASURED |
| Each spot's own sea state | yellow (wind caution); no spot lies in a red cell | MEASURED |
| Legal label | "ทดลอง: ข้อมูลกฎหมายยังไม่ครบ ไม่ใช่สำหรับใช้จริง"; fishing bans, closed seasons and protected zones are not checked | MEASURED |
| Place names | none: the page says a spot is a grid cell of about 5 km with no place name and no distance to a port | MEASURED |
| Header date chip | shows today's date, **not** the data date (open task UI-1); read the data date from the spot card | MEASURED |
| Sample values on the page | waves and wind, fuel price, tide on the lower cards are labelled sample values, not data | MEASURED |

**[OWNER]** The frozen day is a day with dangerous wind and no chlorophyll, so the page opens with "do not go out" and low confidence everywhere. Decide before the freeze on Fri 2026-12-04:
(a) keep it and make it the point ("the system refuses to bless a dangerous day, and says why"), or (b) freeze a calmer day with chlorophyll coverage. Date chosen: **<DATE>**.

## 3. Built and not built (as of 2026-12-01)

**Built and run end to end**

- Daily job for one area: ingest (sea-surface temperature, chlorophyll with a second satellite as fallback, depth, waves and wind), mask (land, the national sea zone (EEZ), sea state, forecast present), fish-suitability index v1 (FSI), pick of the top 5 spots 10 km apart.
- Read-only API (FastAPI) in front of PostGIS; every response carries the data date, the confidence and the reason, the sources, and the caveats.
- Front end that reads the API; if the API is unreachable (network error or a server error) it shows a labelled demo path, never after a normal answer.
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

## 4. Run sheet

### 4.1 The day before (Sat 2026-12-05, no new features)

- [ ] **Back up the two frozen-data files** (`demo-data/th-chonburi-coast-<DATE>.sql` and `.attribution.md`) to a second place; they are git-ignored and live in one folder only.
- [ ] Machine has Docker Desktop running, PowerShell 7 (`pwsh`), Python 3.11 or newer, a clean unzipped copy of the package (not the development checkout).
- [ ] One-time setup done with the internet on: `python -m venv backend/.venv` and `backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt`.
- [ ] Ports 8000, 9000 and 55432 are free; no old container named `pelago-local-demo-postgis`.
- [ ] Full rehearsal done **with the network cut** (only the map pictures may be missing) and timed; second rehearsal done.
- [ ] A backup recording of a good run exists on the laptop and on a phone.

### 4.2 Thirty minutes before (from the project root of the unzipped copy, each in PowerShell 7)

1. `pwsh -File tools/local-demo/start-db.ps1` (about 12 s)
2. `pwsh -File tools/local-demo/init-db.ps1 -RecreatePostgisExtension` (about 3 s; only on this empty, disposable database)
3. `pwsh -File tools/local-demo/load-frozen.ps1 -Date <DATE>` (about 1 s)
4. `pwsh -File tools/local-demo/start-api.ps1` (about 2 s)
5. In a second terminal: `pwsh -File tools/local-demo/serve-web.ps1` (leave it open)
6. Open `http://127.0.0.1:9000/?api=http%3A%2F%2F127.0.0.1%3A8000&date=<DATE>` and click through to "ชายฝั่งชลบุรี"; confirm 5 spots, the red box and the legal label. Leave the tab open.

If the database was stopped since the last run its data is gone: remove the two stale files `tools/local-demo/.local/postgres.env` and `tools/local-demo/.local/database.env`, then repeat steps 1 to 3 (see "Restart / rehearsal" in `LOCAL_DEMO.md`).

### 4.3 After the demo

`pwsh -File tools/local-demo/stop-api.ps1`; Ctrl+C in the web terminal, then `pwsh -File tools/local-demo/cleanup-web.ps1`; then `docker stop pelago-local-demo-postgis`.

## 5. Talk track (about 5 minutes; **[OWNER]** confirm the format and the time slot)

| Time | Do | Say (English notes; deliver in Thai) |
| --- | --- | --- |
| 0:00 | Title screen, the page open on the globe | Fishers pick where to go by habit and rumour. Pelago reads sea and satellite data and says where conditions look favourable, how sure it is, and how old the data is. |
| 0:30 | Say it before the screen: local run, frozen date | This is a local run on this laptop, from a frozen run of <DATE>. It is a trial, not a service. |
| 1:00 | Click Explore, Thailand, Chonburi | One area for now: the Chonburi coast. Five suggested cells, drawn on the satellite map. |
| 1:30 | Point at the **red box** | The system looks at the sea first. On this day the wind is dangerous for a small boat, so the page says "do not go out", and says why. The spots below are only a ranking of conditions, not advice to sail. |
| 2:15 | Point at the legal label | Trial: the legal layers are incomplete. We do not yet know fishing bans, closed seasons or protected zones. We say that on the screen. |
| 2:45 | Click spot 1 | FSI 86 out of 100, confidence low. Why: satellite chlorophyll is missing today. Sea temperature is one day old. Computed on <DATE>. The spot is a 5 km grid cell with no place name. |
| 3:30 | Show the satellite-data screen with the credits (confirm the menu item in the rehearsal) | Data: NOAA CoastWatch (sea temperature, chlorophyll, depth), Open-Meteo (waves, wind), Marine Regions sea boundaries (CC BY 4.0), Natural Earth coast. Open-Meteo is free for non-commercial use only. |
| 4:00 | Say what is not built | No catch log yet, no morning message to a phone, the index is not tuned or checked against catches, one area only, Thai wording not yet read by a fisher. |
| 4:30 | Close | Next: legal layers, place names and ports, a catch log so the system can learn, a native-speaker review, then a deployed service. |

## 6. If something goes wrong

| Symptom | Likely cause | Do |
| --- | --- | --- |
| Page says "ไม่มีจุดแนะนำ — ยังไม่มีผลคำนวณของวันนี้" | the URL has no `&date=<DATE>`, so the page asked for today (the API answers `no_run`); no matching frozen snapshot was found | check `demo-data`; when there is one snapshot, rerun `serve-web.ps1`; when there are several, pass `-Date YYYY-MM-DD` |
| Page says it cannot read the recommendations | API not running, or the database container is gone | check `http://127.0.0.1:8000/v1/health`; restart as in 4.2 |
| `start-db.ps1` refuses ("credential file already exists without a container") | the container was stopped earlier; its data is gone | the restart note in 4.2 |
| `init-db.ps1` fails with "PostGIS is preinstalled outside schema extensions" | the switch was left out | run it with `-RecreatePostgisExtension` |
| A port is "already in use" | an old run or another program | stop it (for the API: `stop-api.ps1`), then start again |
| Map pictures are grey or missing | no internet | say so; the recommendations do not depend on it |
| Nothing works in the last 10 minutes | machine, Docker, or ports | play the backup recording; do not debug in front of the audience |

## 7. Questions people will ask, and honest answers

- **Is this live?** No. It is a frozen run of <DATE>. A daily job exists, but as far as we know it has been run end to end on real data only once (2026-11-30).
- **Does it tell me where the fish are?** No. It ranks sea conditions that fish are often associated with. There is no catch log, so nothing has been checked against catches.
- **Can I go fishing where it says?** No claim of any kind. The legal layers are incomplete, and the 5 spots have not been checked against restricted waters.
- **Why is everything low confidence?** Satellite chlorophyll is missing for the day, and the API lowers the confidence for that (reason `chl_missing`). A back-test showed that dropping chlorophyll changes the ranking little (Spearman 0.95), but we show the low confidence honestly instead of hiding it.
- **Why is the sea red?** Wind above the danger level for a small boat in about half of the area's water cells; the rule is in the area configuration.
- **Why do the spots move from week to week?** In a back-test, maps one week apart agreed little. We have not tuned this and say so.
- **Who owns the data and can I use it?** See section 8; Open-Meteo is for non-commercial use only, so a commercial service needs another weather source.
- **Does it store anything about me?** The API stores nothing about callers; pins and notes stay in the browser. (There is no privacy text on screen yet.)
- **Can I try it on my phone?** Not on 2026-12-06: it runs on this laptop only. A deployed version comes later.

## 8. Attribution to show or read out

NOAA CoastWatch ERDDAP (sea-surface temperature MUR, VIIRS chlorophyll, ETOPO 2022 depth); Open-Meteo Marine and Forecast APIs (non-commercial use); Flanders Marine Institute (VLIZ) Maritime Boundaries Geodatabase from Marine Regions, CC BY 4.0; Natural Earth coastline (public domain); NASA GIBS and Esri World Imagery (Esri, Maxar, Earthstar Geographics) for the map pictures. The frozen data's own attribution text is `demo-data/th-chonburi-coast-<DATE>.attribution.md`. Redistribution of the frozen data outside the team is **not yet approved** (**[OWNER]**).

## 9. Open items before the demo (see `TASK.md` 4.9 to 4.11 and [`SPEC.md`](SPEC.md) section 10)

- **[OWNER]** frozen date; format and time of the slot; two or three local Thai testers; a fisher or someone who knows fishing to read the Thai wording; the restricted waters along the Chonburi coast that the owner knows.
- Check the 5 spots against those restricted waters (not done).
- Show the data date in the header chip (UI-1).
- Measure the first load on a mid-range phone, 320 px layout, contrast; run once with the network cut.
- Red-team pass by a reviewer who did not write the code.

## 10. Rehearsal log (fill in)

| # | Date | Who | Network cut? | Time (min) | What went wrong | Fixed? |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | |
| 2 | | | | | | |
