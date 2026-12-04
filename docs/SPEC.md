# SPEC.md — Claude-side work specification (Pelago Asia)

Written 2026-11-30 by the PM at the owner's request. Status of every line is **PROPOSED** until the owner answers section 8. This file says what
the Claude seats (PM, SWE 01, AIE 01, a reviewer seat) still have to do before the submission (about 2026-12-03) and how each item is judged.
Rules for every seat are in [`AGENTS.md`](../AGENTS.md); the board with status is [`TASK.md`](../TASK.md); decisions are in `TASK.md` section 6.
The Codex items (hygiene fixes, API, daily job) are in `TASK.md` 4.3 and 4.6 and are not repeated here. The owner's four working principles
(Thai original in Appendix A) are the filter for what follows.

## 1. The owner's four principles, and where the project stands against each

Status words: **built** (merged, reviewed), **partial**, **not built**. Evidence is in `TASK.md` section 7.

| # | Principle | What exists today | Gap (honest) |
| --- | --- | --- | --- |
| 1 | Finish the core loop first: fetch (C2), safety filter (C3), compute spots (C4), morning message (C5), catch log (C10), then feed the model back | C2 built (ingest, 4 variables); C3 partial (land, EEZ, sea state; protected zones, closed seasons, disputed areas, boat-class zones not loaded, so the area is labelled "trial"); C4 built (FSI v1, pick of 3 to 5 spots 10 km apart); read-only API built and merged for local use, not deployed | **C5 and C10 are not built** and are outside the decided scope of this week (`TASK.md` decisions D1, D4, D6; PRD non-goals). The loop is therefore open at the end: nothing records what fishers caught, so FSI cannot be tuned or shown to be right. The demo must say this plainly (CL-7). |
| 2 | Measure everything; admin dashboard (C14) from the start; "done when" boxes as the gate; four weekly numbers | `GET /v1/areas/{id}/freshness` and `job_runs` give data age and job status; every task here has "done when" boxes | The four weekly numbers (hit rate, fuel saved, message delivery %, number of people logging catches) **cannot be measured**: each needs C5, C10 or trip data that do not exist. There is no dashboard. CL-5 defines the numbers and builds the one view that is possible now. |
| 3 | Reliable, never fail silently: automatic tests for "no spot in a forbidden zone"; a fallback source for every source and an immediate alert when data goes stale; tell users the data date and the confidence | The forbidden-cell test is built and mutation-checked (REVIEW-007: database constraints, pick step, geometry); API returns data age, confidence and a legal label; chlorophyll has a fallback source | **SST, depth and wave/wind each have a single source** (`backend/config/areas/th-chonburi-coast.json`), so three of four variables have no fallback. **There is no alert**: staleness is visible only if someone reads the freshness endpoint. Foreign waters beyond the EEZ rule are covered by the EEZ mask, not by a separate test. CL-4 and CL-6. |
| 4 | Prove it scales across Asia: keep a second test area (for example the Vietnamese sea) from the start; adding an area must need only a config file | Everything that differs by area is meant to live in `backend/config/areas/<area_id>.json` (README section 3.1); a read-only search of non-test code found the Thai bbox and `Asia/Bangkok` only in usage examples of two scripts | **There is exactly one area file and no second area.** The README promises a test that fails when area literals appear in code; I found no such test (UNVERIFIED by a full read). Two layers are built per area by hand (land clip, EEZ fetch). CL-3. |

## 2. Claude-side work items

Each item has an owner seat, files, dependencies, a "done when" list (tick only when reproduced) and the evidence the PM will ask for.
Common rules: own branch cut from `origin/main`, own worktree under `.claude/worktrees/`, one writer per folder, stage files by name, push with
the remote named, report in Thai with the `Budget:`, `QA:`, `Docs:` and `Skills:` lines (`AGENTS.md` section 8), every new guard mutation-checked on a
copy (hash before and after). Network, installs and Docker runs follow the owner's current rules (ask first, `localhost` and GitHub only otherwise).

### CL-1 Front end reads the API (SWE 01, branch `feature/frontend-api-adapter`) — continues FE-1

State: **blocked by no push**; its worktree holds uncommitted work since 2026-11-27. Spec: `TASK.md` 4.5 FE-1 and `backend/API_CONTRACT.md` sections 4, 5, 8.

- [ ] Branch pushed to `origin` with the SHA printed; nothing outside `src/`, `index.html`, `styles.css`, `README.md`, `tools/api-mock/`, `.vercelignore`
- [ ] With no base URL set the page behaves exactly as today: the 12 screens and the calculators compare equal to a `git archive` baseline (digits unmasked)
- [ ] Decision D9: only a network error or a 5xx falls back to the labelled demo path; a `200`, including an empty `spots`, never falls back; a mutation check proves it
- [ ] The area sea state is shown **before** any spot (`REVIEW-010` F-40: a response can be `ok` with spots and `area_sea_state.level: red`)
- [ ] One confidence value from the API in the popup and the sidebar; the data date and the "trial: legal layers incomplete" label are shown from one constant
- [ ] Verified over `http://` against the mock server (200 ok, 200 empty for each status, 304, 500, network down); console clean; every local file 200

### CL-2 Data age, status and failure states in the UI (SWE 01, after CL-1; branch `feature/frontend-status`)

Principle 3 and the small part of principle 2 that is possible now. The UI never shows a number without its date.

- [ ] Each spot shows the age of its newest input and which source delivered it (from `sources` and `data_age` in the API)
- [ ] A visible banner when the freshness endpoint reports a source `stale` or `expired` or the service `degraded` or `down` (contract sections 6 and 7), and when the API itself is unreachable (the labelled fallback)
- [ ] Four states for the spot panel: loading, empty (with the status text), error, success; keyboard focus visible, text not clipped at 320 px
- [ ] A smoke test (a script, not a framework) that opens the 12 screens against the mock server and fails on any console error or missing handler

### CL-3 A second test area, configuration only (AIE 01, branch `feature/second-area`)

Principle 4. The test is the point: if an area cannot be added by a file, the structure is wrong and the finding is the result.

- [ ] Owner picks the area (TBD, section 8: the principle names the Vietnamese sea; any open-water bbox on another coast works, not near the antimeridian)
- [ ] `backend/config/areas/<id>.json` for it, **no change to any `.py` file**; values copied from the Thai file are labelled `TEST, UNVERIFIED` (no boat thresholds or weights are invented for a country)
- [ ] A test that loads both area files, runs the pure parts (grid cell list, FSI scoring and pick on synthetic inputs, sea-state classification, mask with the layers absent) for each, and shows that **absent legal layers give no eligible cell** ("unknown = do not recommend")
- [ ] A test that fails when a bbox, time zone, country code or area id of a known area appears in non-test, non-config code (the test the README section 3.1 promises); mutation check: add a literal to a copy, the test goes red
- [ ] A short list of everything that did need editing or hand work to add the area (fetching its EEZ layer, its land clip, its legal layers): the honest answer to "is it config only?"
- [ ] No live fetch for the second area unless the owner approves it

### CL-4 One real end-to-end run (AIE 01, branch `feature/e2e-run`)

Principle 1, the part that exists: C2 to C4 on real data, once, to see the real picks (no one has looked at the output on real Chonburi cells).

- [ ] **Needs the owner's yes** for: the Marine Regions EEZ fetch (`backend/masks/fetch_eez.py`), the NOAA and Open-Meteo requests, and a throwaway PostGIS container
- [ ] `ingest` then `compute` (mask, FSI, pick) for one area-local date into the throwaway database; cell counts per step; how many cells are land, outside the EEZ buffer, red sea, eligible; the 3 to 5 picks with FSI, confidence and data ages
- [ ] A list of anything that looks wrong on the real output (picks on a coast, in a port, on a known no-go) with a reproduction; the PM decides what is a defect
- [ ] The picks and the per-source data ages saved as a small, clearly labelled **sample file** for the mock server and the demo (no raw upstream dump in the repository)
- [ ] The report says which date it is and that one date is not a back-test

### CL-5 Define the weekly numbers; build the one that is possible (AIE 01, branch `feature/metrics-definition`)

Principle 2. Words first, code only where data exists.

- [ ] `backend/docs/metrics.md` with, for each of the four owner numbers (hit rate, fuel saved, message delivery %, people logging catches): the exact definition, the source table and column, who writes it, and the **status today** (all four: not measurable, because C5, C10 and trip data are not built)
- [ ] The numbers that **are** measurable now, defined the same way: ingest success rate per source over 7 days, data age per source, job success and duration, API availability; one SQL query each over `job_runs` / `grid_daily`, run on the throwaway database, output quoted
- [ ] No claim of accuracy anywhere: hit rate stays "needs catch logs"; the back-test report remains coverage and sanity only
- [ ] If the owner wants a page for these (the admin dashboard, C14): a separate decision; this item does not build it

### CL-6 Reliability gaps: second sources and stale alerts (PM decision first; design by AIE 01, code by Codex)

Principle 3. Findings, not features, for this week.

- [ ] For SST, depth and wave/wind: name a candidate second source from the owner's reference list (route A or B, licence checked) or record "none available before submission"; no new dataset is downloaded without the owner's approval
- [ ] A stale-data rule written down: which age makes a source `stale` (still used, lower weight) and `expired` (not used), and which state makes the service `degraded` or `down`, and what the API and the UI do (the contract already defines these statuses; this item checks the thresholds in the area config)
- [ ] An **alert** needs a channel only the owner can name (an e-mail, a chat message, a status page). Until then the alert is the banner of CL-2 plus a non-zero exit code of the daily job. Say so on the demo screen instead of implying monitoring
- [ ] A test that a source becomes `stale` after `fresh_days` and `expired` after `max_age_days`, and that the service turns `down` when the last successful compute is more than 36 h old (each red when its comparison is removed)

### CL-7 Red-team pass (a fresh Claude reviewer seat, not the authors)

- [ ] Reproduces, does not read: mask, pick, ingest, FSI, API, front end, after the Codex fixes and CL-1 are merged
- [ ] The three checks that matter most: no recommended spot in a forbidden, unknown, red or no-forecast cell (through the API, not only the database); no stack trace, URL or secret in any error body; the front end never shows a spot after a `5xx` as if it were real
- [ ] Findings in the AGENTS.md format with severity, actor and a reproduction; Critical or High goes to the owner at once
- [ ] Mutation checks on the guards the reviewer relies on; a green test that cannot fail is a finding

### CL-8 PM items

- [ ] Review and merge in order: Codex hygiene, API, daily job; then CL-1, CL-2; resolve the `TASK.md` and `backend/README.md` conflicts; run the full suite on the merged tree with a real PostGIS
- [x] Reconcile `ARCHITECTURE.md` Part B, `PRD.md`, `API.md` and the API contract to the merged local backend and demo (2026-12-03; no deployment or learned model claimed)
- [ ] Demo script (`DEMO.md`): the loop as built (C2 to C4, API, UI), the loop as **not** built (C5, C10, tuning), the "trial" label, the data dates, the local-versus-deployed statement; a rehearsal with a timer
- [ ] Keep `TASK.md` current; one authoritative PM chat (section 8, question 3)

## 3. Order and budget

The Claude weekly meter is shared by every Claude chat; its day ceilings (cumulative) are 14, 28, 42, 56, 70, 84 for days 1 to 6, day 1 being Sat 2026-11-28.
On Mon 2026-11-30 (day 3) it was 26% against 42%. Day 6 ends Fri 2026-12-04 10:00.

| Day | Claude seats | Gate |
| --- | --- | --- |
| Mon 30 Nov | SWE 01: CL-1 push. AIE 01: CL-3 (offline, no downloads). PM: owner questions, reviews of whatever Codex pushes | the owner starts Codex and answers section 8 |
| Tue 1 Dec | SWE 01: CL-2. AIE 01: CL-4 (needs approvals) then CL-5. PM: merges, `ARCHITECTURE.md`. Reviewer seat starts when CL-1 and the API are merged | merged tree green on a real PostGIS |
| Wed 2 Dec | Reviewer: CL-7. SWE 01 and PM: fixes from the red-team, demo script, rehearsal. AIE 01: CL-6 findings | no open Critical or High |
| Thu 3 Dec | freeze, buffer, submission | owner's go |

Cut order if the meter or time runs out: CL-6 code, CL-5 SQL, CL-2 smoke test, CL-3 second area, CL-4. Never cut: CL-1, CL-7, the honest demo statements of CL-8.

## 4. What this spec does not change

- The decisions D1 to D11 in `TASK.md` section 6 (scope: prototype plus backend and AI core; one area; fish ID stays a labelled mock-up).
- The non-goals in `PRD.md`: chat apps, catch log, price server, other countries in production, mangroves, admin dashboard. CL-3 adds a **test** area only,
  CL-5 a definition only, so the principles are served without widening what is promised to users.
- The honesty rules in `AGENTS.md` section 6: demo data stays labelled; nothing here may make the product look more accurate than it is.

## 5. Acceptance for the whole spec

The spec is met when: CL-1, CL-7 and CL-8 are fully ticked; every other item is either ticked or has a written reason on the board; the PM has reproduced
each tick (a tick without `PM-checked` is a claim); and the demo says out loud which of the four principles are not yet met (loop open at C5 and C10, four
weekly numbers not measurable, three variables without a second source, one area only if CL-3 is cut).

## 6. Dependencies on other seats and on the owner

Codex fixes (`TASK.md` 4.6) must merge before CL-7; the API must be reachable (deployed or local) before CL-1's real-API check and CL-8's demo; CL-4 and the
EEZ layer need the owner's approvals; the deployment accounts are owner actions.

## 7. Risks

Time (3 days, three branches unmerged, FE-1 unpushed); the shared meter; the critical path through deployment (fallback: a local demo, stated as such);
a second area may expose more hand work than a file (that is a finding, not a failure); the PM chats must not write the review log in parallel.

## 8. Questions for the owner

1. Which second test area (the Vietnamese sea as written, or another coast)?
2. Yes or no to the downloads and the throwaway PostGIS container that CL-4 needs (Marine Regions EEZ, NOAA ERDDAP, Open-Meteo; one date)?
3. Which PM chat is authoritative for `TASK.md` from now on?
4. Is the open loop (C5 and C10 not built) acceptable for the submission if the demo states it, or must a minimal C10 record format be designed (design only, no build)?
5. Does the owner want a dashboard page for the CL-5 numbers (C14), or only the definitions this week?
6. The standing questions in `TASK.md` section 6: 1 (date and format), 2 (where FastAPI runs), 3 (legal label), 13 (front weight), 15 (one failed ingest variable).

## Appendix A — the owner's text (verbatim, Thai)

> ทำวงจรหลักให้สมบูรณ์ก่อน แล้วค่อยแตะส่วนอื่น
> วงจรหลักคือ ดึงข้อมูล (C2) → กรองความปลอดภัย (C3) → คำนวณจุดปลา (C4) → ส่งข้อความเช้า (C5) → บันทึกการจับ (C10) แล้ววนกลับไปปรับโมเดล ฟีเจอร์อื่นทั้งหมดพึ่งวงจรนี้ ถ้าวงจรนี้ยังไม่ดี ทำส่วนอื่นให้สวยแค่ไหนก็ไม่ช่วย
>
> 2. วัดผลทุกอย่าง อย่าใช้ความรู้สึกตัดสิน
>
> • ทำแดชบอร์ดผู้ดูแล (C14) ตั้งแต่ต้น ไม่ใช่ทำทีหลัง
> • ใช้ช่อง "เสร็จเมื่อ" ในสเปกเป็นเกณฑ์ ฟีเจอร์จะนับว่าเสร็จก็ต่อเมื่อติ๊กครบทุกข้อ
> • ตัวเลขที่ต้องดูทุกสัปดาห์: อัตราตรง น้ำมันที่ประหยัดได้ ข้อความส่งสำเร็จกี่เปอร์เซ็นต์ และจำนวนคนที่บันทึกการจับ
>
> 3. ทำให้เชื่อถือได้ ไม่พังเงียบ ๆ
>
> • เขียนเทสต์อัตโนมัติ โดยเฉพาะข้อที่ห้ามพลาดเด็ดขาด คือไม่มีจุดแนะนำในเขตห้ามหรือน่านน้ำประเทศอื่นเลย
> • ทุกแหล่งข้อมูลต้องมีแหล่งสำรอง และต้องแจ้งเตือนทันทีเมื่อข้อมูลไม่อัปเดต
> • บอกผู้ใช้ตรง ๆ ว่าข้อมูลเป็นของวันไหน และระบบมั่นใจแค่ไหน ความซื่อตรงทำให้คนเชื่อระบบในระยะยาว
>
> 4. พิสูจน์ว่าขยายทั่วเอเชียได้จริง ตั้งแต่ตอนนี้
>
> • ตั้งพื้นที่ที่สองไว้ทดสอบตั้งแต่แรก เช่น ทะเลเวียดนาม แม้ยังไม่มีผู้ใช้ เพื่อจับจุดที่เผลอเขียนโค้ดผูกกับไทยไว้
> • ถ้าเพิ่มพื้นที่ใหม่แล้วต้องแก้โค้ด แปลว่าโครงสร้างยังไม่ดีพอ เป้าคือเพิ่มได้ด้วยไฟล์ค่าตั้งอย่างเดียว
>
> 4 ข้อนี้คือสิ่งที่จะทำให้ ฟีลเจอร์ที่มีอยู่ดีขึ้นครับ

## 9. Gap list: what must still happen before people can use it (PM, 2026-11-30)

Evidence: `TASK.md` reviews 005 to 013 and the repository on `origin/main` `0fda07b`. Labels: MEASURED (the PM ran it), READ (code or document), REPORTED
(another seat's claim). "People" means three different things, so the list is split by who the user is.

### 9.1 What exists today (so the list below is not read as "nothing works")

- A static Thai front end on Vercel with demo data, labelled as demo (READ). Anyone can open it; it needs no backend. It shows no real recommendation.
- A backend that, in tests, ingests four public sources, filters land and the EEZ, scores cells, picks 3 to 5 spots 10 km apart and serves them through a read-only
  API; the front-end adapter accepts a real API response (MEASURED 2026-11-30, node, response captured from the API on a seeded PostGIS). None of that is
  deployed, and none of the Codex or FE-1 work is on `main` yet.

### 9.2 Blockers for the submission demo (by 2026-12-03)

| # | Problem | Evidence | Who |
| --- | --- | --- | --- |
| B1 | Codex test F-43 is red, so the database suite fails with the three branches merged (457 passed, 1 failed) | MEASURED 2026-11-30 | Codex, then PM |
| B2 | Nothing of the three Codex branches or FE-1 is merged to `main` | `git ls-remote` | PM, on the owner's word |
| B3 | FE-1 parity (12 screens unchanged with no API URL), its mock scenarios and the D9 mutation check are not yet reproduced by the PM; SWE 01 reported 5 of 55 states with pixel differences still being checked | REPORTED | SWE 01, PM |
| B4 | No database and no API host: the API has never run anywhere but a test container; `API_BASE_URL` is empty; no `CORS_ALLOW_ORIGINS` for the Vercel origin (F-41) | READ | owner (accounts), Codex or a Claude seat |
| B5 | The pipeline has never been run once end to end on live data into a persistent database, so nobody has looked at real Chonburi picks (CL-4) | SPEC CL-4 | AIE 01 + owner's approval for downloads |
| B6 | No demo script, no rehearsal, no red-team pass by a seat that did not write the code (CL-7, CL-8) | SPEC | PM, reviewer seat |
| B7 | Open decisions: front weight (13), one failed ingest variable stops the whole day (15), legal label (3), submission date and format (1), where FastAPI runs (2) | `TASK.md` section 6 | owner |
| B8 | Fallback if no host by Tue 2026-12-01: a labelled local demo (PostGIS container, `uvicorn` on 127.0.0.1, front end on localhost). It is not a deployment and must be said so | `TASK.md` 4.7 | PM |

### 9.3 Blockers before any real fisher relies on it (safety and honesty), none of which can be finished this week

| # | Problem | Evidence |
| --- | --- | --- |
| S1 | **Legal layers are incomplete**: protected areas, closed seasons, disputed areas and boat-class zones are not loaded; every spot is labelled "trial: legal layers incomplete, not for real use". Removing that label needs real data and a legal source the owner trusts | READ (`PROVENANCE.md`, area config) |
| S2 | **FSI is untuned and has never been checked against catches.** No catch log exists. The back-test is coverage and sanity only. Nothing may say "likely to catch fish" as a fact | REVIEW-004, REVIEW-006 |
| S3 | **The spots change a lot week to week** (Spearman 0.19 with today's weights); the temperature front has a weak real signal (median 0.022 degC/km) but gets weight 0.20 | REVIEW-006 (REPORTED numbers) |
| S4 | Chlorophyll is mostly empty most days (12 of 200 cells on 2026-11-26), so confidence is low; "medium" needs fresh chlorophyll | REVIEW-003, `TASK.md` question 12 |
| S5 | The sea-state rule uses the retrieval time as "forecast issue time", and one Open-Meteo run per day; the wave and wind thresholds for `small` boats (1.0 / 1.5 m, 20 / 30 km/h) are values in the area config that no local authority has confirmed (UNVERIFIED where they come from) | REVIEW-005 F-10, area config (READ) |
| S6 | No official-warning feed (storm, monsoon, naval or fisheries notices); the SOS button only shows and copies coordinates and messages nobody | `AGENTS.md` section 6, `src/ui/workspace.js` |
| S7 | Fish ID, catch journal, prices and pins are mock-ups or browser-only; the UI says so, and it must keep saying so | READ |
| S8 | Licences: Open-Meteo is non-commercial (route A only); Marine Regions (CC BY 4.0) needs attribution on screens that show results derived from it; ETOPO/GEBCO use is "not for navigation". The data screen names NOAA and Open-Meteo, but no text in `src/` names Marine Regions or Natural Earth (READ, search of `src/` and `index.html`) | contract section 10, PROVENANCE |

### 9.4 Blockers before it can run as a service for anyone (operations)

| # | Problem | Evidence |
| --- | --- | --- |
| O1 | Hosting: Supabase project with a read-only role and a write role, an API host, a scheduler account, secrets in the host's store; `DATABASE_URL` read-only, `DATABASE_URL_INGEST` write | owner actions, `TASK.md` 4.0 |
| O2 | The rate limit keys on the connecting address; behind a proxy everyone shares one bucket of 60 per minute unless the proxy is named (`--forwarded-allow-ips=<proxy>`, never `*`); the README now says so (F-34) | REVIEW-010, READ |
| O3 | One new database connection per query and about five per `/spots` request; a pooled Supabase endpoint may refuse the start-up option for read-only transactions (F-35) | REVIEW-010, UNVERIFIED on Supabase |
| O4 | The daily job has no lock (F-42, UNVERIFIED), no schedule, no alert: staleness is visible only on the freshness endpoint; SST, depth and wave/wind have one source each | READ |
| O5 | No monitoring, no backups, no cost limit, no incident contact; no continuous integration (the tests run only when someone runs them) | READ |
| O6 | No privacy policy or terms; today the browser keeps pins and price reports locally and the API stores nothing about callers, but that promise is only in comments and UI text | `AGENTS.md` section 6 |
| O7 | Python 3.11 or newer is required (`from datetime import UTC`); the development default is 3.10 | REVIEW-010 F-39 |
| O8 | The teammate who owns `upstream` has not been told about the path fix and the restructure (TASK-005); a merge there will conflict | `TASK.md` 4.2 |
| O9 | Only one area exists; adding another has not been tried (CL-3), and two layers are built by hand per area (land clip, EEZ fetch) | SPEC section 1 |
| O10 | The front end, when it falls back after a network error or a 5xx, shows demo data labelled "not filtered"; a long outage therefore shows labelled demo data to real users | decision D9, READ |

### 9.5 Honest answer to "can people use it?"

- **Today:** a person can open the demo site. It shows labelled demo data; it must not be used to decide where to fish or whether to go out.
- **After the submission steps (9.2) are done:** a judge or the team can see real, filtered, dated recommendations for the Chonburi coast, labelled as a trial.
  That is still **not** for real fishing decisions, because of S1 to S4.
- **For real fishers:** needs S1 to S8 (legal data, a real catch log and tuning, warnings, licences) and O1 to O10. That is weeks, not days, and
  S1 and S2 need data and partners outside the repository.

## 10. Demo on 2026-12-06: what must work, in order (PM, 2026-11-30)

The demo date is **Sunday 2026-12-06** (the owner, 2026-11-30; it replaces "about 12-03"). "Works for all users, and for local people in particular" is read here as: a
Thai-speaking fisher on a mid-range phone with a weak mobile connection can open one URL, see where the system recommends, see how old the data is and how sure
it is, understand it without help, and is never told anything the system cannot support. Main at `d8b2c5c` (2026-11-30) has the code for that path; **nothing of it has
been run live yet**, so the first tasks are the ones that turn built code into a running system.

### 10.1 Do these first (each unblocks the rest; in this order)

| # | Task | Why first | Who | Done when |
| --- | --- | --- | --- | --- |
| 1 | **Pick the demo mode and fix the format.** Deployed (Supabase + API host + Vercel) or local (PostGIS container + `uvicorn` on 127.0.0.1 + the static page), and the format of 12-06 (live, video, pitch) | every later step depends on it; the local mode needs no accounts | owner | written answer to `TASK.md` questions 1 and 2 |
| 2 | **Owner accounts** (deployed mode only): Supabase project with a read-only role and a write role; the API host; the scheduler; the environment variables `DATABASE_URL`, `DATABASE_URL_INGEST`, `CORS_ALLOW_ORIGINS` (the Vercel origin), the proxy flags of the README | no accounts, no deployment; the fallback is the local mode | owner | the API answers `/v1/health` from the host |
| 3 | **One real end-to-end run** (SPEC CL-4 / AI-3): ingest, mask, FSI, pick for `th-chonburi-coast` on live data into a database, then look at the real picks on a map | nobody has seen real Chonburi picks; the demo is only as good as what this shows (a pick on a pier, a naval area, a port channel, or an empty result must be found now) | AIE 01 + owner's yes for the downloads (Marine Regions EEZ, NOAA, Open-Meteo) | a short report with counts per step, the 3 to 5 picks, their data ages and what looks wrong |
| 4 | **Check the picks against places a fisher knows are off limits.** Chonburi has restricted waters the code does not know (naval base waters near Sattahip, port approaches and anchorages, aquaculture and fish farms, artificial reefs); the legal layers for these are not loaded, so the area stays "trial" | a pick in a restricted place is the worst thing the demo could show | PM + a local person (owner contact) | a list of known restricted areas written down, each checked against the picks; the demo wording says "trial, legal layers incomplete" |
| 5 | **Put it on a real phone and give it to 2 or 3 local Thai people** (a fisher, a boat owner, a relative), with no explanation | the team cannot judge Thai wording, trust and usability for fishers | owner (people), SWE 01 (fixes) | a short note per person: what they understood, what they ignored, what worried them |
| 6 | **Red-team pass by a seat that did not write the code** (SPEC CL-7), after 3 and 4 | the author-written fixes (F-43, decision 15) have not been reviewed by anyone else | a fresh Claude reviewer seat | findings with reproduction; no open Critical or High |

### 10.2 What local people need that the product does not yet give them (found by reading the code and the real API response)

| # | Gap | Evidence | Task | Priority |
| --- | --- | --- | --- | --- |
| L1 | Spots are shown as coordinates (`12.325° N, 100.925° E`); a fisher thinks in landmarks, ports, reefs and distance | the front end names an API spot from its lat/lon; the popup shows "ระยะจากท่าเรือ — นม." (a dash) because the area config has **no ports** (search of `th-chonburi-coast.json`) | add ports and a short list of local place names to the area config, compute the nearest port and distance in the API, show "ห่างท่า X ประมาณ N ไมล์ทะเล"; until then say plainly that the spot is a grid cell | P0 for a convincing local demo, P1 if time is short (then show the distance as unavailable, not as a dash) |
| L2 | "FSI 77" and "ความเชื่อมั่นกลาง" mean nothing to a fisher | the text is a number and a word | one plain Thai sentence per spot: why it is suggested (temperature, depth, moon), how old the data is, what is missing; a "how to read this" panel | P0 |
| L3 | Safety wording: the sea state and the "trial" label must be impossible to miss and impossible to misread as permission | the area sea state box exists above the list; the trial label is one line of small text | make red sea state and the trial label visually dominant; no spot is shown as a go-ahead; the SOS button stays honest (it only shows and copies coordinates) | P0 |
| L4 | Weak connection and cheap phones | the page loads about 25 ES modules, a canvas globe and map tiles from NASA GIBS and Esri; the API client waits 10 s then falls back | measure first load and CPU on a mid-range Android phone over throttled mobile data; add a plain "ไม่มีสัญญาณ" state; do not auto-refresh on a bad connection | P1 (measure P0) |
| L5 | Small screens, big thumbs, sunlight | 320 px layout, tap targets, contrast, keyboard focus not tested (REVIEW-014) | test at 320 px and in bright light; fix the worst findings | P1 |
| L6 | Thai quality | machine-written Thai in the new strings (`src/ui/area-text.js`, `src/config.js`) | read by a native speaker who is a fisher or knows fishing; fix wording | P0 (item 5 above) |
| L7 | Units and habits | nautical miles and degrees Celsius are used; local fishers may think in other units, in "วัน" of data age and in local sea names | check with the same local people; no change without their answer | P2 |
| L8 | Trust and privacy | pins, price reports stay in the browser; the API stores nothing about callers; no privacy text on screen | one short Thai privacy sentence on the data screen; keep the "demo / not real" labels on fish ID, journal and prices | P1 |

### 10.3 Must be true for any user (not only local)

| # | Check | State on 2026-11-30 |
| --- | --- | --- |
| A1 | A 200 never shows demo data as real; only a network error or a 5xx shows the labelled demo path (D9) | tested by `tools/api-mock/check-d9.mjs` (24 cases) and in the browser; MEASURED |
| A2 | No spot in a land, outside-EEZ, unknown-legal, red-sea or no-forecast cell | tested on a real PostGIS (REVIEW-007, REVIEW-013); not yet tested on the real Chonburi layers |
| A3 | Data date and confidence on every spot; the area labelled "trial: legal layers incomplete" | in the API and the UI; MEASURED with the mock and a real API body |
| A4 | The system says honestly what it cannot do: no accuracy claim, no catch log, fish ID is a mock-up | labels exist; the demo script must repeat them |
| A5 | One daily run, idempotent, a failed chlorophyll or depth does not stop the day (decision 15 b); SST or wave/wind failure stops it and the API says so | built and tested; never run live |
| A6 | If a source is down on demo day (NOAA answered 502 on 2026-11-28 for hours) the demo still works | **not solved**: freeze one good date (a database snapshot or the stored rows) and label it with its date; rehearse with the network cut |
| A7 | Attribution: Marine Regions (CC BY 4.0) and Natural Earth are not named anywhere in `src/`; Open-Meteo is route A (non-commercial) | add the attribution text to the data screen; keep the licence route A statement |
| A8 | The rate limit behind a host's proxy (F-34) and the Supabase pooler (F-35) | read, never tried on a real host |
| A9 | Only one area; a second area was never tried | SPEC CL-3; cut first if time runs out |

### 10.4 Schedule to 2026-12-06 (the Claude meter is shared; ceilings are cumulative per day counted from the Saturday 10:00 reset)

The current week ends **Sat 2026-12-05 10:00**; after it the meter restarts with day 1 (ceiling 14%). So all heavy Claude work belongs **before Fri 2026-12-04 evening**; the
demo days 5 and 6 are for rehearsal and small fixes only. Codex has its own meter.

| Day | Work | Gate |
| --- | --- | --- |
| Mon 30 Nov | owner: decisions (10.1 item 1), accounts or "local", approve the downloads, find 2 or 3 local testers, name restricted areas he knows. PM: this plan, merges. AIE 01: prepares item 3 | owner answers |
| Tue 1 Dec | item 2 deployed or local; **item 3 the real run**; L1 ports in the config and the API (Codex or a Claude backend seat); FE-2 against the real API | real picks exist and were looked at |
| Wed 2 Dec | item 4 restricted-place check; item 5 first local test on a phone; L2, L3, L6 fixes (SWE 01); red-team seat starts (item 6) | first local tester's note |
| Thu 3 Dec | red-team findings fixed; second local test; L4 measurement and fixes; A6 frozen demo data; A7 attribution; start the demo script | no open Critical or High |
| Fri 4 Dec | release candidate frozen by the evening; rehearsal 1 with a timer and a network cut; backup recording | frozen build, written known-limits list |
| Sat 5 Dec | light: rehearsal 2, fix only Critical or High, no new feature (new weekly meter, day 1, 14%) | owner's go |
| Sun 6 Dec | demo; the freeze holds | |

### 10.5 What the PM cannot promise

- That the picks will look right on real data: nobody has looked yet (item 3 is the first look).
- That local people will find it useful or trust it: only item 5 can tell; one or two testers are an impression, not a measurement.
- Anything about fish: there is no catch log and the FSI is untuned (S2). The demo must present it as "where conditions look favourable", never "where fish are".
- A deployed demo without the owner's accounts; the local mode is the honest fallback and must be called a local run.
