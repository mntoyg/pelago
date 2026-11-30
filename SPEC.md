# SPEC.md — Claude-side work specification (Pelago Asia)

Written 2026-11-30 by the PM at the owner's request. Status of every line is **PROPOSED** until the owner answers section 8. This file says what
the Claude seats (PM, SWE 01, AIE 01, a reviewer seat) still have to do before the submission (about 2026-12-03) and how each item is judged.
Rules for every seat are in [`AGENTS.md`](AGENTS.md); the board with status is [`TASK.md`](TASK.md); decisions are in `TASK.md` section 6.
The Codex items (hygiene fixes, API, daily job) are in `TASK.md` 4.3 and 4.6 and are not repeated here. The owner's four working principles
(Thai original in Appendix A) are the filter for what follows.

## 1. The owner's four principles, and where the project stands against each

Status words: **built** (merged, reviewed), **partial**, **not built**. Evidence is in `TASK.md` section 7.

| # | Principle | What exists today | Gap (honest) |
| --- | --- | --- | --- |
| 1 | Finish the core loop first: fetch (C2), safety filter (C3), compute spots (C4), morning message (C5), catch log (C10), then feed the model back | C2 built (ingest, 4 variables); C3 partial (land, EEZ, sea state; protected zones, closed seasons, disputed areas, boat-class zones not loaded, so the area is labelled "trial"); C4 built (FSI v1, pick of 3 to 5 spots 10 km apart); API built on a branch, not merged | **C5 and C10 are not built** and are outside the decided scope of this week (`TASK.md` decisions D1, D4, D6; PRD non-goals). The loop is therefore open at the end: nothing records what fishers caught, so FSI cannot be tuned or shown to be right. The demo must say this plainly (CL-7). |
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
- [ ] Update `ARCHITECTURE.md` Part B (it still says there is no legal filter and no backend) and `PRD.md` / `API.md` in the same change as each merge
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
