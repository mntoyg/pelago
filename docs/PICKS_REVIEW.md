# Picks review: run record check, worksheet for the owner, frozen-date options, port sources (AI-3, AI-4 preparation)

Author: Claude AIE 01 (Pelago AIE 01). Written 2026-12-01 on `origin/main` `8775ff6`. **No network was used for this document.** Nothing was run
against a database and no date was run. Evidence labels: MEASURED (I ran it, on the stated file or commit), RECORDED (an earlier run of mine, dated, not
re-run now), REPORTED (someone else's claim), UNVERIFIED (not checked; what would settle it is said).

**What this document does not do:** it does not say that any pick is fine, doubtful or wrong. The owner's columns in section 2D are empty on purpose.
The area stays "trial: legal layers incomplete, not for real use": no legal layer, fishing ban, closed season or protected zone is checked, so no spot is
claimed to be allowed or safe.

## 1. The run record, checked from the snapshot file itself (task 1)

File: `demo-data/th-chonburi-coast-2026-11-30.sql` (git-ignored, read only; it lives in the local-demo worktree of Codex and was never copied into
the repository). SHA-256 `878badb6dd5e54205d2c1c2ebc9cc0059be8dd4b8a62bac0e2d8a62b0015721f`, 187,486 bytes, 669 lines: the same hash that its
`.attribution.md` sidecar states (MEASURED 2026-12-01).

**How I counted.** The file is a `pg_dump` data-only text with one `INSERT INTO pelago.<table> VALUES (...)` per line, so it can be read without a database.
A small throw-away parser (kept in my scratch folder, not committed) tokenised every VALUES list (quoted strings with doubled quotes, NULL, DEFAULT, true/false,
numbers), checked that each row has exactly the number of columns of `backend/db/schema.sql`, and counted. Rows that failed to parse or had the wrong column
count: 0. Docker was not started and the file was not loaded into PostgreSQL (see section 5).

| Table | Rows | Check |
| --- | --- | --- |
| `grid_daily` | 200 | 200 distinct cell ids |
| `cell_mask_daily` | 200 | all boat class `small` |
| `fsi_daily` | 200 | `fsi-v1.0.0`; 136 scored, 64 not scored (no SST) |
| `recommendations` | 5 | ranks 1 to 5, boat class `small` |
| `job_runs` | 8 | listed below |
| `regions` | not in the file | the dump holds these five tables only; the loader must create the region row (UNVERIFIED how `load-frozen.ps1` does it; read `tools/local-demo/`) |

**The 8 job rows** (all `attempt` 1, run date 2026-11-30):

| Kind | Variable and source | Role | Status | Error code | Data date | Rows written |
| --- | --- | --- | --- | --- | --- | --- |
| ingest | sst, `erddap_mur_sst` | primary | success | none | 2026-11-29 | 200 (136 with a value) |
| ingest | chl, `erddap_viirs_chl` | primary | **failed** | `no_recent_data` | none | 0 |
| ingest | chl, `erddap_viirs_n20_chl` | fallback | **failed** | `no_recent_data` | none | 0 |
| ingest | depth, `erddap_etopo_depth` | primary | success | none | none (static grid) | 200 (126 with a value) |
| ingest | wave_wind, `open_meteo_marine` | primary | success | none | 2026-11-30 | 200 (200 with a value) |
| mask | | | success | none | | 200 (eligible 61) |
| fsi | | | success | none | | 200 (scored 136) |
| pick | | | success | none | | 5 |

**Counts from the rows themselves** (MEASURED 2026-12-01 on the file above):

- Chlorophyll is null everywhere: `grid_daily.chl_mg_m3`, `chl_observed_at`, `chl_source` and `chl_product` have 0 non-null values in 200 rows; `fsi_daily.s_chl` and
  `a_chl` have 0 non-null values. Every scored cell has the reason code `chl_missing` (126 cells), and the 10 scored cells without depth also have `front_missing`
  and `depth_missing`. Confidence: `low` for all 136 scored cells; 0 `medium`, 0 `high`.
- SST: one observation time for the whole field, 2026-11-29 09:00 UTC (16:00 Thai), which is 1 day before the run date. Wave and wind: 200 of 200 cells; `wx_issued_at`
  is 2026-11-30 14:51:31 UTC (21:51 Thai), the time of retrieval (known finding F-10: Open-Meteo gives no issue time).
- Mask: 65 land, 6 water cells outside the EEZ 5 km buffer, 68 red, 96 yellow, 36 green, 61 eligible. Exclusion codes: `red_sea` 68, `land` 65, `outside_eez` 8
  (the 8 are the 6 water cells and 2 land cells). No land cell is also red (0).
- Picks: 5 rows; each pick's cell is `eligible` in the mask, scored in `fsi_daily`, and its stored FSI equals `fsi_daily.fsi`. FSI as the API shows it (rounded half up): 86, 85, 82, 80, 77.
  This agrees with the ranks and values that the PM measured from the API, in the same order.
- Job status: the snapshot has no summary row. By the rules in `backend/jobs/run_daily.py` (chlorophyll and depth are optional; a failure of either makes the day
  "partial"), the two failed chlorophyll rows give the day status `partial`, as Codex reported (derived by reading the code, not run).
- Cross-check (RECORDED): my own run of the same job for 2026-11-30, made on the morning of 2026-11-30 in a separate throw-away database, gave the same mask counts (65 land, 6 outside, 68 red,
  96 yellow, 36 green, 61 eligible) and the same chlorophyll result (`no_recent_data`; the newest chlorophyll on the server was 2026-11-17 and 2026-11-15). SST differed (data date 2026-11-28 then, 2026-11-29 in this snapshot).

## 2. Picks worksheet for the owner (task 2)

All values come from the snapshot file (section 1). "Km to nearest coast" is **my calculation**, not part of the product: the distance from the cell centre to the
nearest edge of the land polygons in `backend/config/layers/th-chonburi-coast/land.geojson` (Natural Earth 1:10m land, clipped to the area; 2 polygons, 160 vertices: one
mainland polygon and one small island polygon), with flat-earth distances around the point on a sphere of radius 6371.0088 km. I cross-checked the routine against PostGIS
`ST_Distance` (geography) on two cells earlier (15.1 against 15.2 km, 6.9 against 6.9 km). **The layer is coarse and small islands are missing** (its provenance file names Ko Sichang as one),
so a real island or reef can be much nearer than the number says. Treat the number as "distance to the mainland coast of a coarse map", not as a safety margin.

**Wind is close to the red limit.** The red threshold for a small boat is wind 30 km/h or wave 1.5 m (area config). Picks 4 and 5 sit at 29.0 and 29.1 km/h and pick 2 at 27.4. A cell is called yellow below 30, so the page can show a
yellow spot inside a red area. The area as a whole is red (wind danger, about half of the water cells red).

### A. Position, score, inputs

| Rank | Cell id | Lat, Lon | FSI (shown / stored) | Confidence | Depth (m) | SST (degC), observed, age | Km to nearest coast |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 14772817 | 12.575, 100.875 | 86 (86.103 / 86.103) | low | 25.4 | 29.78, 2026-11-29T09:00Z, 1 day | 7.4 |
| 2 | 14823214 | 12.925, 100.725 | 85 (84.603 / 84.603) | low | 29.8 | 29.72, 2026-11-29T09:00Z, 1 day | 15.1 |
| 3 | 14830416 | 12.975, 100.825 | 82 (81.568 / 81.568) | low | 11.9 | 29.81, 2026-11-29T09:00Z, 1 day | 6.9 |
| 4 | 14780015 | 12.625, 100.775 | 80 (80.114 / 80.114) | low | 33.3 | 29.48, 2026-11-29T09:00Z, 1 day | 4.9 |
| 5 | 14808815 | 12.825, 100.775 | 77 (77.282 / 77.282) | low | 20.8 | 29.52, 2026-11-29T09:00Z, 1 day | 11.7 |

### B. Sub-scores (0 to 1) and freshness

| Rank | s_sst | s_front | s_chl | s_depth | s_moon | s_season | freshness a_sst (= a_front) | Reason codes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 0.952 | 0.988 | null | 1.000 | 0.577 | 0.500 | 1.000 | {chl_missing} |
| 2 | 0.959 | 0.925 | null | 1.000 | 0.577 | 0.500 | 1.000 | {chl_missing} |
| 3 | 0.949 | 0.821 | null | 1.000 | 0.577 | 0.500 | 1.000 | {chl_missing} |
| 4 | 0.981 | 0.734 | null | 1.000 | 0.577 | 0.500 | 1.000 | {chl_missing} |
| 5 | 0.978 | 0.631 | null | 1.000 | 0.577 | 0.500 | 1.000 | {chl_missing} |

### C. Sea state, legal label, map link

| Rank | Sea state of the cell | Wave max (m) | Wind max (km/h) | Eligible | Inside EEZ (5 km buffer) | Legal status | OpenStreetMap link (text only) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | yellow (wind_caution) | 0.8 | 28.4 | True | True | incomplete | https://www.openstreetmap.org/?mlat=12.575&mlon=100.875#map=11/12.575/100.875 |
| 2 | yellow (wind_caution) | 0.66 | 27.4 | True | True | incomplete | https://www.openstreetmap.org/?mlat=12.925&mlon=100.725#map=11/12.925/100.725 |
| 3 | yellow (wind_caution) | 0.46 | 21 | True | True | incomplete | https://www.openstreetmap.org/?mlat=12.975&mlon=100.825#map=11/12.975/100.825 |
| 4 | yellow (wind_caution) | 0.84 | 29 | True | True | incomplete | https://www.openstreetmap.org/?mlat=12.625&mlon=100.775#map=11/12.625/100.775 |
| 5 | yellow (wind_caution) | 0.72 | 29.1 | True | True | incomplete | https://www.openstreetmap.org/?mlat=12.825&mlon=100.775#map=11/12.825/100.775 |

### D. For the owner to fill in (left empty on purpose)

| Rank | What is near this point (naval base waters, port approach or anchorage, fish farm, artificial reef, shipping lane, other) | fine / doubtful / wrong | Who said so |
| --- | --- | --- | --- |
| 1 |  |  |  |
| 2 |  |  |  |
| 3 |  |  |  |
| 4 |  |  |  |
| 5 |  |  |  |

How to use D: open each link (OpenStreetMap; the links are text here and I did not fetch them), look at the point, and write what is near it. "Wrong" means the point should not be offered; "doubtful" means a local person should
look. I will not fill these columns and will not guess place names or coordinates of restricted waters.

## 3. Frozen date: options and a recommendation (task 3)

Nothing was run for this section. Evidence used: `docs/DEMO.md` section 2, `TASK.md` (REVIEW-018 and open question 12), `backend/docs/ingest-dry-run.md`, `backend/docs/fsi-backtest-report.md`,
and my own runs of 2026-11-30 (RECORDED, in a throw-away database that the owner has since stopped, so those numbers cannot be re-checked now).

What is known about the dates:

| Date | Chlorophyll | Wind and waves | Source of the evidence |
| --- | --- | --- | --- |
| 2026-11-30 (frozen now) | none: both sources `no_recent_data` (newest on the server: 2026-11-17 and 2026-11-15) | red for 68 of the cells, 96 yellow, 36 green (area level red, wind danger) | MEASURED (section 1) |
| 2026-11-24 | 128 of 136 SST cells had a value, but the newest per cell was 9 days old, so confidence stayed `low` (0 medium) | 0 red, 16 yellow, 184 green | RECORDED (my run, 2026-11-30) |
| 2026-11-17 | 119 of 136 cells, 5 to 6 days old at the picks, confidence `low` (0 medium) | 0 red, 8 yellow, 192 green | RECORDED (my run, 2026-11-30) |
| 2026-11-08 and 2026-11-11 | the best days of the dry run: about 77% to 79% of water cells had a same-day value | **nothing known**: not looked at | `ingest-dry-run.md` (MEASURED 2026-11-26) |
| other days | on 41 weekly dates the mean chlorophyll coverage was 50% and `medium` was reached by 26% of cells; none reached `high` (the area is trial) | not examined | `fsi-backtest-report.md` (MEASURED 2026-11-26) |

Options:

| Option | What it needs | What the page would show |
| --- | --- | --- |
| **A. Keep 2026-11-30** | Nothing new. The snapshot exists. | The red box "do not go out", five spots below it, all `low`. |
| **B. A day with chlorophyll no older than 3 days (2026-11-11 or 2026-11-08 are the candidates)** | The daily job for that date: requests to four hosts, `coastwatch.pfeg.noaa.gov` (SST time axis and one data slice, depth one slice), `coastwatch.noaa.gov` (chlorophyll time axis and a slice for the primary, and again for the fallback if the primary has nothing), `marine-api.open-meteo.com` and `api.open-meteo.com` (waves and wind). I did not count the requests of my 2026-11-17 and 2026-11-24 runs exactly; my estimate is 10 to 25 per date (UNVERIFIED). The EEZ files are already local. The owner starts the database (agents may not run `docker run`); Codex's `freeze.ps1` makes the snapshot. | Possibly some `medium` cells (UNVERIFIED for these two dates; it happened for 26% of cells over 41 weekly dates). Wind and waves for those dates are **unknown**; whether Open-Meteo still returns them 20 days back is UNVERIFIED (it did for 6 and 13 days back). |
| **C. 2026-11-24 or 2026-11-17** | The same requests as B (one date). | Calm sea, but confidence stays `low` (chlorophyll 5 to 9 days old). |
| **D. Wait and re-run on Fri 2026-12-04** | Two small time-axis requests to `coastwatch.noaa.gov` (one per chlorophyll dataset) show whether chlorophyll has caught up; if yes, the daily job for that day (the requests of B). | Unknown: depends on NOAA and on the wind that day. |

**A label problem that affects every past date (B and C) and must be fixed or accepted first.** For a date in the past, the ingest stores the retrieval time as the wave and wind "issued at": my local API reported `wave.issued_at` 2026-11-30 11:12 UTC and `age_hours` 0 for the 2026-11-24 run
(RECORDED, measured 2026-11-30 against my local API). A frozen past date would therefore show wave and wind as a fresh forecast. Finding F-10 (the field is the retrieval time) is the cause. The page must say that the date is a past day, or the field must be named differently, before a past date is frozen.

**Two ways to present today's red day (option A):**

1. *Keep it as the demo's point.* The system opens with "do not go out", says why, and every spot is `low` with the reason "no chlorophyll". It shows that the system does not bless a dangerous day and does not hide what is missing.
   Risks: the first impression is "the app says do not go", and the audience may not see a typical good day; five ranked spots under a red box can read as a contradiction unless the talk track explains that the spots are the best of what is left and that the box wins; the spots are not checked against restricted waters.
2. *Freeze a calmer day.* The page looks like a normal good day. Risks: a past date, the wave-and-wind label problem above, confidence still `low` on most dates, new requests, and the date chip (open task UI-1: the header shows today's date, not the data date), so a viewer could read an old day's picks as today's.

**Recommendation: keep 2026-11-30 (option A) as the main demo, framed as presentation 1.** Reasons: it is the only date for which every label is true as shown (data dates, retrieval times, missing chlorophyll); it needs no new request and no change to the snapshot or the code; a calm past day would
still show `low` confidence (my two past-day runs gave 0 medium cells), so it would change the colour of the sea but not the honesty message; and a past date adds the label problem above. This is a judgement, not a measurement.
If the owner still prefers a calmer day, run option B for 2026-11-11 once into a scratch database, look at it, and decide by Fri 12-04; do not freeze it before the wave-and-wind label is handled. Every claim above that is not marked MEASURED or RECORDED is UNVERIFIED, in particular the request counts, the wind on 11-08 and 11-11, and the availability of old wave data.

## 4. For AI-4: ports and piers, and proposed sources (task 4)

AI-4 enters no coordinate until the owner has approved one named source. The owner has not approved any source yet; nothing below was downloaded, opened or copied. **All licence statements are from memory of the providers' terms and are UNVERIFIED**; the first step after the owner picks a source is to read its terms and write the result in a provenance file (as `backend/config/layers/th-chonburi-coast/PROVENANCE.md` does).

What is needed per entry: name in Thai and English, kind (commercial port, fishing pier, ferry pier, naval, anchorage), latitude and longitude (WGS84, 4 decimals), source name and URL, licence, date retrieved, who checked it, and whether a small fishing boat may use it. The nearest-port field is only useful if it points to places a small boat can land;
a container port or a naval base is a poor "nearest port" for a fisher, and a naval entry should be kept as a restricted point, not as a port.

| Proposed source | What it would give | Licence (UNVERIFIED) | Notes |
| --- | --- | --- | --- |
| The owner's or a local fisher's own list | fishing piers and landing places that global data misses, with local names | the contributor's permission | best for small boats; needs the owner to find the person; no download |
| Thai Marine Department (กรมเจ้าท่า) official list of ports and piers | an official list | unknown; check the terms of use | the strongest authority, but I do not know whether a machine-readable list exists |
| OpenStreetMap (harbour, pier, ferry terminal and seamark tags) | named piers and harbours with coordinates | ODbL: attribution required and share-alike for a derived database | wide coverage, uneven quality, a person must check each entry against the map; one request to a public query service, or a clipped extract |
| NGA World Port Index (US National Geospatial-Intelligence Agency) | the larger commercial ports with coordinates | US government data, believed free to use | big ports only, probably not fishing piers |
| Natural Earth "ports" layer | a few major ports | public domain | the coarsest; too few points for a 70 km coast |
| Wikidata | coordinates of named ports and piers | CC0 | quality varies; entries can be wrong or missing |

My proposal to the owner: start from the owner's or a local fisher's list (no licence problem, right purpose), and use OpenStreetMap only to check the coordinates of the names on that list. Each entry is then written with its source and the person who checked it. No coordinate is entered before the owner says which source.

## 5. Not verified, risks, next

Not verified: that the snapshot loads into PostgreSQL and that the API returns exactly these rows (the PM measured the API; I read the file); what is near any pick; whether any pick is in restricted waters; the request count of a new date; wind on 2026-11-08 and 2026-11-11; the licence statements in section 4;
whether the 2026-11-17 and 2026-11-24 numbers still hold (that database no longer exists).

Risks: the coast distances come from a coarse land layer; two picks have wind within about 1 km/h of the red limit; the legal layers are incomplete, so the word "trial" must stay on the page; the Thai wording is unreviewed by a fisher.

Next (all need the owner's yes first): the owner fills section 2D; the owner decides the frozen date (my recommendation is option A); the owner approves one port source for AI-4; any new date run needs a yes naming the hosts above.
