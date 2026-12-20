# Progress log

Append-only record of finished and half-finished work, one block per entry. The plan, the backlog and the open
decisions are in [`TASK.md`](TASK.md); this file only records what was done and how it was checked.

## How to read this file

- Entries are grouped **by day**, oldest day first, so the newest entries are at the **end** of the file.
- Each entry says what was done (**What**), how it was checked (**Verified**) and what comes next (**Next**).
  Words such as `not tested`, `not run` or `not verified` inside **Verified** mark a known gap, not a pass.
- Every entry has an **Area** so you can search for one workstream (search for `Area: Backend`, for example).
- Status: `PLAN` the plan before starting; `DONE` finished and checked; `PARTIAL` part is done or part is unchecked;
  `BLOCKED` stopped, waiting on something; `NOT USED` a tool that was deliberately not used.

## How to add an entry

Add it at the **end** of the file, under the heading of its day (add a `### YYYY-MM-DD` heading if it is a new day),
using this shape. Do not edit or reorder older entries, except to fix a wrong time or a typo you made yourself.

```
#### HH:MM · agent · task · STATUS
- **Area:** one of the areas below
- **What:** what changed, in a sentence or two
- **Verified:** command -> result (what you ran, not what you expect)
- **Next:** the next step and who owns it
```

## At a glance

### Days

| Day | Entries | What happened |
| --- | ---: | --- |
| 2026-11-30 | 24 | Codex builds the local demo kit (CX-5): database start, initializer, run-day script; PM 02 takes over the PM seat. |
| 2026-12-01 | 34 | Reviews and merges of the local demo kit and the date override; UI polish, AI-3 and the F-59/F-42 tests; end-of-day records. |
| 2026-12-03 | 8 | F-60 strict database-test gate; public frozen demo review (REVIEW-023); repository cleanup; architecture and demo docs. |
| 2026-12-04 | 12 | Landing estimate model (M1, M3) and its review; landing routes and page panel (M2); area sea state (A-1); national waters filter (F-63); folders moved back into the workspace; readiness checklist. |
| 2026-12-05 | 8 | Markdown cleanup merged; demo-ready findings (SWE-D1); F-63, AI and SWE work combined into main; close of day. |
| 2026-12-06 | 9 | Package build and fetch guards (P11, N10); landing guards (N3-N5); the friend's front end moved into frontend/; UI safety fixes; demo web files swapped to the new UI; to-do list. |
| 2026-12-08 | 2 | Daily job stability (part 1); landing model re-test and Colab notebook. |
| 2026-12-11 | 2 | Typed questions about landing data; close of day. |
| 2026-12-14 | 2 | Demo started from a stopped state: one web start failure with unknown cause, then a full cold start. |
| 2026-12-20 | 14 | Area-scope fix merged, demo checked on the real API, main pushed to origin; folders renamed (mock-api, tests/frontend, ai); main pushed again; 18 merged worktrees removed; data sources of every screen audited; data-health chlorophyll row fixed.; AI and UI tested; demo restarted and its copy updated.; go screen text made smaller.; remaining worktrees removed.; whole demo tested; typed-text and fuel-number fixes. |

### Areas

| Area | Entries | First day | Last day | Latest entry |
| --- | ---: | --- | --- | --- |
| Local demo kit | 31 | 2026-11-30 | 2026-12-06 | 2026-12-06 19:10, P11 / N10 package build and fetch guards, DONE |
| Reviews and merges | 18 | 2026-11-30 | 2026-12-05 | 2026-12-05 15:28, combine F-63, AIE 01 and SWE 01 into main, DONE |
| Backend and database | 12 | 2026-11-30 | 2026-12-08 | 2026-12-08 13:00, daily job stability, part 1, DONE |
| AI and landing model | 8 | 2026-12-01 | 2026-12-20 | 2026-12-20 13:24, AI panel and estimate accuracy tested, DONE |
| Front end and UI | 10 | 2026-12-01 | 2026-12-20 | 2026-12-20 13:48, typed text as text and sane fuel numbers, DONE |
| Demo run and deploy | 9 | 2026-12-06 | 2026-12-20 | 2026-12-20 13:48, whole demo tested, DONE |
| Repo, docs and planning | 18 | 2026-11-30 | 2026-12-20 | 2026-12-20 13:32, remaining worktrees removed, DONE |
| Day closes and handoffs | 9 | 2026-12-01 | 2026-12-11 | 2026-12-11 13:14, close of day, DONE |

## Log

### 2026-11-30

_Codex builds the local demo kit (CX-5): database start, initializer, run-day script; PM 02 takes over the PM seat._

#### 15:52 · Codex SWE · F-32 · BLOCKED
- **Area:** Backend and database
- **What:** Checkout is main at 0fda07bac441ee0efa732b3d96971114fb3341b3, not required feature/backend-api; working tree already has .gitignore and ARCHITECTURE.md changes, left untouched. The expected API PostGIS test signature is absent from this checkout.
- **Verified:** git branch --show-current -> main; git rev-parse HEAD -> 0fda07bac441ee0efa732b3d96971114fb3341b3; rg --files backend/tests -> no API test files
- **Next:** PM provide/restore the feature/backend-api worktree before F-32 audit continues

#### 19:15 · Codex · CX-5 · PLAN
- **Area:** Local demo kit
- **What:** ROOT/DESIGN: owner-operated PowerShell workflow uses existing backend entry points and a frozen date; secrets stay in an ignored local runtime directory.
- **Verified:** `git show origin/main:TASK.md` -> CX-5 scripts and LOCAL_DEMO.md acceptance; current test/service signatures are next to inspect
- **Next:** inspect all named backend symbols before writing

#### 19:15 · Codex · CX-5 · PLAN
- **Area:** Local demo kit
- **What:** BLAST RADIUS: new `tools/local-demo/`, local ignore rules, focused tests and `LOCAL_DEMO.md`; no backend production code or frontend behavior.
- **Verified:** `git worktree add -b feature/local-demo .worktrees/local-demo-codex origin/main` -> branch at `4ce04668910d28c670a7ab0c951525eb0b9e75cf`
- **Next:** enumerate caller/dependency assumptions

#### 19:15 · Codex · CX-5 · PLAN
- **Area:** Local demo kit
- **What:** EDGE CASES: never print credentials; loopback-only bind; repeatable cleanup; subprocess timeout/failure; invalid date; missing tools; archive path filtering; no live fetch or database execution by Codex.
- **Verified:** `AGENTS.md` and `TASK.md` owner constraints read
- **Next:** create first failing local checks

#### 19:30 · claude (Pelago PM 02) · take over PM seat, read state · DONE
- **Area:** Repo, docs and planning
- **What:** read CLAUDE.md, TASK.md 4.7/4.8/6, SPEC.md 10; checked branches, meter, sessions
- **Verified:** `git fetch origin; git log origin/main` -> 4ce0466; `git branch -r` -> no feature/local-demo, no feature/e2e-run; usage -> weekly 40%, 5-hour 10%
- **Next:** owner answers the six items in TASK.md 4.9

#### 19:35 · Codex · CX-5 start-db.ps1 · DONE
- **Area:** Local demo kit
- **What:** Added PlanOnly plus owner-run loopback PostGIS startup with ignored local credential file; test-first evidence: initial unittest failed because script did not exist, then passed after implementation; PowerShell parser clean, git diff --check clean; no Docker command was run
- **Verified:** `python -m unittest tools.local-demo.tests.test_start_db -v` -> 1 passed; `pwsh` Parser::ParseFile -> clean; `git diff --check` -> clean
- **Next:** continue other CX-5 scripts and independently review SWE/BE results before any commit/push

#### 19:45 · claude (Pelago PM 02) · write handoff in TASK.md 4.9 and this file · DONE
- **Area:** Repo, docs and planning
- **What:** no review, merge, push, download or message to other chats this session; owner asked to stop for today
- **Verified:** READ only, nothing run besides git read commands
- **Next:** 2026-12-01 follow TASK.md 4.9 "Next PM turn"

#### 19:48 · Codex · CX-5 start-db verification · DONE
- **Area:** Local demo kit
- **What:** Rechecked new untracked files directly because git diff --check does not inspect untracked files; trailing whitespace none; local .local path is ignored
- **Verified:** Python whitespace scan -> none; `git check-ignore -v tools/local-demo/.local/postgres.env` -> ignored by tools/local-demo/.gitignore; unit test -> 1 passed; PowerShell parser -> clean
- **Next:** finish remaining CX-5 scripts after review of F-48/F-49 delegated patches

#### 20:02 · Codex · F-49 review/CX-5 integration · DONE
- **Area:** Local demo kit
- **What:** Independently reviewed BE 01 static server; copied reviewed serve_web.py and its 10-test suite into CX-5 worktree
- **Verified:** `python -m unittest discover -s tools/local-demo/tests -q` -> 11 passed (including concurrency, traversal/symlink, no-store); `python -m compileall -q tools/local-demo` -> exit 0; `ruff check tools/local-demo` -> all checks passed; no wrapper or browser demo run
- **Next:** implement remaining CX-5 scripts and review F-48 findings before commit/push

#### 20:04 · Codex · F-49 review/CX-5 integration · DONE
- **Area:** Local demo kit
- **What:** Review accepted within component scope; integrated server remains uncommitted on feature/local-demo
- **Verified:** source diff reviewed; tests rerun from CX-5 worktree; local server tests only
- **Next:** connect serve-web.ps1 to an allowlisted staged frontend root and verify no secret/config files are served

#### 20:58 · Codex PM · F-48 · DONE
- **Area:** Reviews and merges
- **What:** PR #1 was squash-merged to main as 8bba7f8f20d27b09b92036b48a04b1a5fa62feb5; corrected the F-48 status in TASK.md.
- **Verified:** github_fetch_pr PR #1 -> closed, merged=true; merge result -> 8bba7f8f20d27b09b92036b48a04b1a5fa62feb5
- **Next:** F-47 native Thai review remains open

#### 20:58 · Codex · CX-5 init-db · PARTIAL
- **Area:** Local demo kit
- **What:** Added dry-run and one-shot initializer for schema, area row, least-privilege API/job roles, RLS policies, and an API write-denial check; runtime secrets are constrained to ignored tools/local-demo/.local. No database connection was made.
- **Verified:** initial missing-script test -> expected exit 64; unittest init-db tests -> 2 passed; guard mutation -> expected assertion failure and SHA-256 restored to b6d84830a3367417ec2c42acefdf3dc73522eac457cb513df2e9255ba4501305; PowerShell parser -> clean
- **Next:** run only against owner-reviewed disposable PostGIS, then continue freeze/load and service scripts

#### 20:58 · Codex · CX-5 run-day · PARTIAL
- **Area:** Local demo kit
- **What:** Added date validation, explicit opt-in for missing EEZ download, loopback-local credential validation, timed child process, and safe stage reporting. No EEZ download or daily job was run.
- **Verified:** initial missing-script tests -> expected exit 64; run-day tests -> 2 passed including invalid date; PowerShell parser -> clean
- **Next:** add integration coverage for child timeout and owner-run database path

#### 20:58 · Codex · CX-5 verification · DONE
- **Area:** Local demo kit
- **What:** Full local-demo unit suite and static gates passed; F-49 static server remains in the same uncommitted slice. Local Ollama tool probe failed with fetch failed, so no local AI was used.
- **Verified:** python -m unittest discover -s tools/local-demo/tests -q -> 15 passed; python -m compileall -q tools/local-demo -> exit 0; python -m ruff check tools/local-demo -> all checks passed; PowerShell Parser::ParseFile on start-db.ps1, init-db.ps1, run-day.ps1 -> no parse errors; git diff --check -> clean
- **Next:** review SQL against real disposable PostGIS and implement remaining CX-5 scripts/docs

#### 21:05 · Codex · CX-5 init-db readiness · BLOCKED
- **Area:** Local demo kit
- **What:** Updated init-db.ps1 to use bounded Docker exec with psql inside the owner-started container, so host psql is not required; API/job role SQL and write-denial check are sent via stdin and secrets are only held in memory until saved to ignored database.env. Live DB test cannot proceed: no postgres.env/container, and Docker API access is denied in this session.
- **Verified:** docker container inspect --format -> permission denied at npipe://./pipe/dockerDesktopLinuxEngine; Test-Path tools/local-demo/.local/postgres.env -> False; system Python load_area -> th-chonburi-coast, config SHA 669dfcd1b867d6b3b4173ba01c6e3a599afa1ad6e0e25bf016118ebfe5413607; full local-demo suite -> 15 passed; guard mutation red and source hash restored (179f0f67a6509f1032c14272975fa33274c734ae85860964635c70dbd88344a3)
- **Next:** owner reviews and runs tools/local-demo/start-db.ps1 in a terminal with Docker Desktop access; then rerun init-db.ps1 against that disposable database

#### 21:06 · Codex · CX-5 init-db readiness · BLOCKED
- **Area:** Local demo kit
- **What:** Elevated read-only Docker inspection confirms the disposable PostGIS container has not been created; no container was started by Codex.
- **Verified:** docker container inspect --format '{{.State.Running}}' pelago-local-demo-postgis (elevated, read-only) -> daemon: No such container
- **Next:** owner runs start-db.ps1 after reviewing it, then Codex retries init-db against that disposable instance

#### 21:10 · Codex · CX-5 init-db PostGIS · BLOCKED
- **Area:** Local demo kit
- **What:** Live initializer reached the disposable DB but PostgreSQL rejected schema.sql: type extensions.geometry does not exist. Catalog shows PostGIS 3.7 installed in public with extrelocatable=false; schema.sql expects the extension in extensions. The failed transaction left no pelago.regions table and no pelago_api/pelago_ingest roles. No extension was dropped or moved.
- **Verified:** init-db.ps1 -> ERROR type extensions.geometry does not exist; read-only catalog -> postgis|public|f; read-only state query -> f|f|f
- **Next:** owner decides whether to recreate PostGIS in schema extensions in this disposable DB (DROP EXTENSION without CASCADE) or use a clean DB; then rerun init-db.

#### 21:18 · Codex · CX-5 init-db live verification · DONE
- **Area:** Local demo kit
- **What:** With owner approval, reset preinstalled PostGIS and its empty topology dependency using RESTRICT (no CASCADE), recreated extensions in their required schemas, and initialized the Pelago schema, area and roles. No credentials were printed; database.env remains ignored.
- **Verified:** init-db.ps1 -RecreatePostgisExtension -> initialization and in-transaction write-denial check passed; catalog -> postgis|extensions, postgis_topology|topology; API role SELECT -> th-chonburi-coast; API UPDATE -> permission denied for table regions; ACL query -> ingest INSERT/UPDATE true, API INSERT/UPDATE false; config hash matches; 16 local-demo tests passed; compileall, Ruff and 3 PowerShell parsers passed
- **Next:** remaining CX-5 scripts/docs; run-day requires owner approval for EEZ network fetch before execution

#### 21:40 · Codex · CX-5 remaining scripts/docs · PARTIAL
- **Area:** Local demo kit
- **What:** Added freeze/load snapshot scripts with one area/date guards and hash checks, loopback API/web launchers, API stop helper, archive entry/path safety, and LOCAL_DEMO.md. Corrected credential URL validation; 24 tests now pass. No live EEZ/NOAA fetch, freeze/restore, API launch, browser demo, or ZIP creation was performed; no selected frozen dataset exists and backend/.venv is unavailable.
- **Verified:** `python -m unittest discover -s tools/local-demo/tests -q` -> 24 passed; PowerShell Parser::ParseFile over all tools/local-demo/*.ps1 -> no parse errors; `python -m compileall -q tools/local-demo` -> exit 0; `python -m ruff check tools/local-demo` -> all checks passed; `git diff --check` -> clean; package traversal guard mutation -> traversal accepted when the guard was removed (expected red control); runtime URL helper test with dummy URLs -> accepted without printing values
- **Next:** owner approves external EEZ/NOAA requests and environment preparation; run-day, freeze/load, API/browser, and real archive checks remain open before PM review and commit/push.

#### 21:42 · Codex · CX-5 final local verification · PARTIAL
- **Area:** Local demo kit
- **What:** Correction: the 21:40 entry count was premature; that run had 23 tests. After the dummy-credential URL regression was added, the final suite passed 24 tests. Further review changed frozen restore to use pelago_ingest instead of admin and made freeze publication remove its newly-created SQL if sidecar publication fails.
- **Verified:** python -m unittest discover -s tools/local-demo/tests -q -> 24 passed; PowerShell parser across all local-demo scripts -> no errors; dry-runs of run-day/freeze/load-frozen/start-api/serve-web/stop-api -> exit 0; compileall -> exit 0; Ruff -> all checks passed; whitespace scan and git diff --check -> clean | not tested: live EEZ/NOAA fetch, real run-day, database freeze/load, API/browser, package ZIP with a real snapshot; no commit/push because end-to-end acceptance remains open.

#### 22:03 · Codex · CX-5 live data path · PARTIAL
- **Area:** Local demo kit
- **What:** Downloaded the Chonburi EEZ layers and ran the 2026-11-30 daily job on disposable PostGIS. SST, depth, wave/wind, mask, FSI and pick succeeded; both chlorophyll attempts returned no_recent_data. The job correctly reported partial; 5 picks were all low-confidence in the UI.
- **Verified:** run-day.ps1 -Date 2026-11-30 -AllowEezDownload -> exit 0, status partial; read-only DB aggregate -> 8 job rows, grid/mask/FSI=200 each, picks=5, chl null=200, low confidence=136
- **Next:** maintainer decides whether this partial-input snapshot is suitable for the demo date

#### 22:03 · Codex · CX-5 freeze/load, API/browser, package · PARTIAL
- **Area:** Local demo kit
- **What:** Frozen and restored one area/date snapshot; fixed pg_dump RLS incompatibility by enabling row security and INSERT output; API and browser displayed real DB spots with low-confidence, missing-chlorophyll and unsafe-sea warnings. Built local ZIP. Disposable DB remains running; API/web stopped.
- **Verified:** freeze.ps1 -> SHA-256 878badb6dd5e54205d2c1c2ebc9cc0059be8dd4b8a62bac0e2d8a62b0015721f; load-frozen.ps1 -> restored with pelago_ingest; API health/spots -> HTTP 200/5 low-confidence spots; browser Chonburi view -> warnings visible; package.ps1 -> 24 selected inputs, zip testzip ok, 158 entries, 0 forbidden; unittest -> 28 passed; compileall/Ruff/PowerShell parser/diff check -> clean
- **Next:** PM clean-copy acceptance and decide whether this partial snapshot is acceptable; no commit/push yet

#### 22:14 · Codex · CX-5 safety, package and skill record · PARTIAL
- **Area:** Local demo kit
- **What:** Added RLS-compatible freeze format; guarded web-stage cleanup and cleanup-web.ps1 for interrupted Ctrl+C; kept demo-data local-only pending redistribution review; recorded the verified workflow as a project skill and mirrored it because Windows denied junction creation.
- **Verified:** full local-demo unittest -> 32 passed; compileall/Ruff/PowerShell parser/whitespace scan -> clean; removed web stages only after server port was free; live cleanup refused while port 9000 was occupied; symlink-guard mutation -> expected failure, source hash restored; skill copy SHA-256 matched; package -> valid ZIP, 159 entries, zero forbidden paths
- **Next:** PM clean-copy run, assess partial chlorophyll snapshot for demo suitability, then commit/push only after maintainer review

#### 22:20 · Codex · CX-5 PM review and push · PARTIAL
- **Area:** Local demo kit
- **What:** Committed the reviewed implementation as 3df1a97de20611b39cda048cfa2f6409a4d300db and pushed feature/local-demo to origin; the local snapshot remains ignored and was not pushed.
- **Verified:** git push origin feature/local-demo -> new branch; git ls-remote origin refs/heads/feature/local-demo -> 3df1a97de20611b39cda048cfa2f6409a4d300db; status retains only untracked HANDOFF.md; ZIP integrity -> ok, 159 entries, 0 forbidden
- **Next:** PM clean-copy acceptance and maintainer decision on the partial-input date/source redistribution terms

### 2026-12-01

_Reviews and merges of the local demo kit and the date override; UI polish, AI-3 and the F-59/F-42 tests; end-of-day records._

#### 05:43 · Codex PM · CX-5 progress timestamp correction · DONE
- **Area:** Local demo kit
- **What:** Correction: the preceding CX-5 acceptance entry was assigned an incorrect wall-clock time; this correction records the time it was noticed, not a claim of the exact start time. No test status changed.
- **Verified:** system UTC clock 2026-11-30 22:43 -> Bangkok 2026-12-01 05:43
- **Next:** preserve the acceptance blocker until owner starts the disposable DB

#### 06:18 · Codex PM · CX-5 owner-started DB acceptance and local date override · PARTIAL
- **Area:** Local demo kit
- **What:** Owner confirmed `start-db.ps1` was run. API loopback health and frozen-date spots were verified; added the approved loopback-only date override and regression tests. Chrome could not open the separate port-9001 test server; port 9000 is already held by an existing Python server and was not stopped or modified. Date-override changes are not yet packaged.
- **Verified:** date override mock -> 4 cases pass; D9 mock -> pass; local-demo unittest -> 35 passed, 1 skipped; API GET health -> database ok; spots date=2026-11-30 -> 200, 5 spots, trial/low; compileall, Ruff, PowerShell parser, git diff --check -> pass; Chrome port 9001 -> ERR_CONNECTION_TIMED_OUT while listener remained present
- **Next:** run updated frontend against the existing API/browser without disturbing the other server, regenerate and verify ZIP after changes are committed, then finish acceptance

#### 06:23 · Codex PM · CX-5 full-suite and staging restoration follow-up · PARTIAL
- **Area:** Local demo kit
- **What:** Full backend suite completed; 53 DB-oriented tests skipped because `PELAGO_TEST_ADMIN_URL` is unset. Temporarily patched only the generated clean-copy web stage for browser access, restored both original files by SHA-256, stopped only the agent-started port-9001 server, and removed its temporary directory. Chrome had switched to the user's YouTube tab, so no updated UI assertion was made.
- **Verified:** backend pytest -> 447 passed, 53 skipped; date override cases -> 4 passed; stage config/API hashes matched their backups after restore; port-9001 process stopped; temporary folder absent
- **Next:** browser acceptance needs an available user-approved browser tab and a reachable clean-copy origin; then rebuild the local ZIP from committed source and report commit/push status

#### 06:26 · Codex PM · CX-5 browser access correction · PARTIAL
- **Area:** Local demo kit
- **What:** Correction to the 06:18 entry: port 9000 was not unrelated; it served the clean-copy stage. With owner approval, stopped that server, temporarily patched the clean-copy source, and restarted `serve-web.ps1` from the clean copy on 9000. Computer Use then reported active user input and blocked navigation. Stopped only the server started for this attempt, restored clean-copy source files with matching SHA-256, and removed only the temporary test folder. The original clean-copy stage was not modified after restoration.
- **Verified:** clean-copy source SHA-256 matched backups; 127.0.0.1:9000 free after cleanup; Chrome navigation blocked before loading the updated page
- **Next:** resume browser acceptance when the owner returns browser control; rebuild package after current source is committed

#### 06:33 · Codex PM · UI-1 snapshot date display handoff · PARTIAL
- **Area:** Front end and UI
- **What:** Recorded UI-1 in TASK.md for Claude SWE 01: local override loads the 2026-11-30 API snapshot while the header still shows 1 Dec 2026. No UI source changed. Backend status review: core backend and FSI v1 exist; CX-1/2/3 still have unresolved DB integration/merge evidence in TASK.md; AI-1/2 are recorded merged; AI-3 still has unchecked map review/date rationale items.
- **Verified:** browser showed 5 API spots, trial label, low confidence, and safety warnings; `git diff --check` -> pass
- **Next:** Claude SWE 01 fixes UI-1; close backend F-43/DB suite; AIE 01 completes AI-3 validation; learned-model work waits for verified catch-log data

#### 07:10 · Codex · REVIEW-017 CX-5 F-50/F-51/F-52 follow-up · DONE
- **Area:** Local demo kit
- **What:** Added a generated-ZIP entry test and package-manifest fix for F-50; split traversal and credential-name cases for F-51; documented fresh-database restart/rehearsal for F-52. Kept the loopback date override on separate branch `feature/local-demo-date-override`; D9 and confidence-reasons checks passed there. No Docker/container action, commit, or push. PM 02 clean-folder acceptance remains pending.
- **Verified:** local-demo unittest -> 38 tests, 1 skipped (Windows junction creation denied); clean git-archive test run -> 38 tests, 1 skipped; F-50/F-51 guards independently mutated -> each targeted test red; compileall -> pass; Ruff -> pass; date branch D9/confidence checks -> pass; demo-data remains ignored
- **Next:** request owner approval to stage the seven named CX-5 files, commit, push `origin feature/local-demo`, and report remote SHA

#### 07:49 · Codex PM · Frontend stack decision · PARTIAL
- **Area:** Repo, docs and planning
- **What:** Recorded the owner concern and PM recommendation to keep the current no-build frontend for backend integration; any framework migration remains a separate owner decision. Supabase pooler setup paused at owner request.
- **Verified:** TASK.md diff reviewed; git diff --check -- TASK.md -> passed
- **Next:** await owner decision on migration; resume pooler setup only when requested and DATABASE_URL is available

#### 09:00 · claude (Pelago PM 02) · read new Codex work and answer the front-end framework question · PARTIAL
- **Area:** Repo, docs and planning
- **What:** origin/main moved to 8bba7f8 (F-48); Codex pushed feature/local-demo 0b68d4c (CX-5, 25 files), feature/backend-api 9b92836, feature/daily-job e8cb4e3, fix/backend-hygiene eace902; AI-3 not started; framework question: PM recommends keeping the no-build front end (TASK.md 4.10)
- **Verified:** READ only (git fetch, git log, git diff --stat); usage -> weekly 40%, 5-hour 2%
- **Next:** owner decides framework and the downloads yes; then review feature/local-demo and the three Codex branches

#### 09:03 · Codex · REVIEW-017 F-53/F-54/F-55 follow-up · PARTIAL
- **Area:** Local demo kit
- **What:** Rebased the uncommitted date override worktree onto `origin/main` 8bba7f8; its working diff is limited to `src/config.js`, `src/services/api.js`, and `tools/api-mock/check-local-date.mjs`. Added strict loopback/date validation and no-network checks. On `feature/local-demo`, documented the extension-reset switch and its empty/disposable + RESTRICT-only conditions, and pinned package extraction to Windows System32 tar. No commit/push; no Docker or interaction with ports 8000/9000/55432. Owner approval and PM 02 review of both deltas remain pending.
- **Verified:** date mock -> 13 scenarios passed; D9 -> passed; confidence reasons -> 14 assertions passed; 6 date guard mutations -> red on copies, original hashes matched; local-demo unittest -> 40 tests, 1 skipped (junction creation denied); compileall/Ruff/PowerShell parser/git diff --check -> pass; F-54/F-55 mutations -> red on isolated copies
- **Next:** ask owner approval to stage and commit/push exact file lists separately on `feature/local-demo-date-override` and `feature/local-demo`

#### 09:21 · Codex · REVIEW-018 PM acceptance report and C1 correction · PARTIAL
- **Area:** Local demo kit
- **What:** Updated TASK.md to leave PM 02 acceptance unticked with the requested summary; PM 02 reports the unzipped kit passed in about 80 seconds but the page criterion awaits the date override. No Docker action or access to ports 8000, 9000 or 55432.
- **Verified:** relayed PM 02 report -> ZIP, DB, init, load, API and web steps passed; web served only the page and `src/`; task status text -> unticked and exact C1 wording
- **Next:** commit/push the approved changes on each branch, in PM-specified order

#### 10:10 · claude (Pelago PM 02) · correction of earlier times and DEMO.md · DONE
- **Area:** Repo, docs and planning
- **What:** the times of this agent's lines dated 2026-12-01 from 10:30 to 17:30 (and 09:00) were estimates, not clock readings; the machine clock read about 08:25 at the REVIEW-017 follow-up and 09:57 when DEMO.md was written, so the real order is the order of the lines, not their times; added docs/DEMO.md (new docs folder), a README pointer, and the work list in TASK.md 4.11
- **Verified:** date command output 2026-12-01 09:57
- **Next:** owner decisions O1 to O8 in TASK.md 4.11

#### 10:10 · Codex · A1 frozen-date URL · PARTIAL
- **Area:** Local demo kit
- **What:** Added `-Date` validation and automatic selection only when exactly one date-named snapshot exists; multiple snapshots stop with a `-Date` instruction, and no snapshot prints today's-data notice. Updated local and demo run sheets; no browser/server/port/container was touched.
- **Verified:** clean unzipped fixture tests -> 5 scenarios pass; docs test -> pass; full local-demo suite -> 46 tests, 1 skipped (junction permission); compileall/Ruff/PowerShell parser/git diff --check -> pass; 6 copy-only guard mutations -> RED, original hashes match
- **Next:** request owner approval to commit and push this branch; then start F-59 work from origin/main 8775ff6

#### 10:23 · Codex PM · F-59 unit test and independent F-42 review · PARTIAL
- **Area:** Backend and database
- **What:** Added the red-vs-yellow _filter_spots unit test on test/f59-red-guard; F-42 review found test_jobs_lock_db.py ignored PELAGO_REQUIRE_DB, corrected only that test module on separate fix/f42-require-db. No production or SQL changes. PostGIS tests remain blocked because PELAGO_TEST_ADMIN_URL is unset.
- **Verified:** backend targeted API tests -> 28 passed; backend suite -> 416 passed, 55 DB skips; F-59 guard mutation -> red-row test failed, yellow passed, original SHA restored; strict F-42 run -> 3 setup errors for missing DSN rather than skips; strict-gate mutation -> silent skips detected as red by acceptance wrapper, file SHA restored; fix/f42-require-db suite -> 414 passed, 55 skipped; local skills copies -> 2 hashes matched
- **Next:** obtain PELAGO_TEST_ADMIN_URL for a disposable PostGIS to test F-42 scenarios; request owner approval before separate commits and pushes

#### 10:30 · claude (Pelago PM 02) · REVIEW-017 feature/local-demo 0b68d4c · PARTIAL
- **Area:** Reviews and merges
- **What:** verdict CHANGES REQUESTED: F-50 High (zip lacks index.html and styles.css; fix is uncommitted in Codex's worktree), F-51 Low (package guards mask each other), F-52 Medium (restart trap after docker stop); no security finding in init-db, start-db, serve_web
- **Verified:** git merge-tree -> clean; unittest from git archive -> 32 passed; 2 serve_web mutations RED, 2 package mutations GREEN (copies, originals unchanged); live kit run NOT done
- **Next:** Codex pushes F-50 fix with test; PM re-checks delta and runs 15-minute clean-folder acceptance (needs owner's docker yes)

#### 10:30 · claude (Pelago PM 02) · assign UI demo polish to Pelago SWE 01 · DONE
- **Area:** Front end and UI
- **What:** message delivered to local_c663155b: UI-1 data-date chip, chlorophyll-missing wording, globe.js non-finite gradient error, mobile 375/320 px measurement; branch feature/ui-demo-polish from origin/main 8775ff6, ask the owner before commit and push
- **Verified:** SendMessage result 'delivered' (message_id 73067a55); the work itself NOT yet done
- **Next:** PM reviews by reproduction when the branch appears (three node checks 35/13/14, mutations, live page)

#### 10:50 · claude (Pelago PM 02) · assign AI-3 follow-up to Pelago AIE 01 without downloads · DONE
- **Area:** AI and landing model
- **What:** message delivered to local_c3e20819 (message_id ae5d097b): verify the run record from the frozen snapshot text, picks worksheet for the owner (owner columns left empty, no invented restricted areas), options for the frozen date with the requests each needs (nothing run), proposal of named sources for AI-4; branch feature/ai3-picks-review from origin/main, file docs/PICKS_REVIEW.md; no network beyond GitHub and localhost until the owner says yes; ask the owner before commit and push
- **Verified:** SendMessage result 'delivered'; the work itself NOT done
- **Next:** PM reviews by reproducing the counts; owner fills the worksheet and decides the downloads

#### 10:55 · claude (Pelago PM 02) · REVIEW-021 Codex feature/demo-dated-url 4e8b1ab and test/f59-red-guard 28110b2 · DONE
- **Area:** Reviews and merges
- **What:** verdict APPROVE both: dated URL (46 local-demo tests OK, 4 mutations RED), F-59 test (2 passed, guard mutation RED); F-60 Low: my test_jobs_lock_db.py skips silently under PELAGO_REQUIRE_DB=1 without a DSN (Codex's independent read, fix on its local fix/f42-require-db, not pushed); TASK.md shrunk 1423 -> 1374 lines (stale handoff sections 4.9/4.10 removed, REVIEW-021 compact) at the owner's request that TASK.md must not grow
- **Verified:** unittest and pytest on git archive exports, mutations on copies, git merge-tree; nothing merged or pushed yet
- **Next:** owner approves the merge of both branches into main; Codex pushes fix/f42-require-db after the owner's yes; AIE 01 branch feature/ai3-picks-review 0fc331f to review after the meter resets

#### 11:00 · claude (Pelago PM 02) · REVIEW-017 second part: Codex follow-up F-50/F-51/F-52 (uncommitted worktree state) · PARTIAL
- **Area:** Reviews and merges
- **What:** verdict APPROVE commit+push of 5 files with conditions: F-50/51/52 fixed and verified by mutation (4 RED for the named cause); new F-53 Medium (LOCAL_DEMO step 6 needs the unpushed date-override branch, else the frozen demo shows no_run on 12-06), F-54 Low (GNU tar from Git shadows System32 tar)
- **Verified:** overlay suite -> 38 OK with System32 tar first, 1 fail with Git tar first; origin/feature/local-demo still 0b68d4c; docker NOT run
- **Next:** owner approves Codex commit/push; PM reviews feature/local-demo-date-override, then runs 15-minute clean-folder acceptance (owner starts a second container)

#### 11:20 · claude (Pelago PM 02) · REVIEW-020 feature/ui-demo-polish dbf6e27 (SWE 01) · DONE
- **Area:** Reviews and merges
- **What:** verdict APPROVE: six node checks green (35/13/14/14/3/3), UI-1 chip shows the API body date only for a loopback api= and an ok answer, wording fix, globe.js zero-size guard; 5 of 8 mutations RED, 3 GREEN (redundant non-ok guards, by design); mobile numbers and tap targets REPORTED not reproduced; fast-forward possible, trial merge clean; real page against live API not yet seen
- **Verified:** node checks on git archive export; mutations on copies
- **Next:** owner decides the fast-forward merge to main; then PM acceptance with the dated URL (owner opens the kit)

#### 11:20 · claude (Pelago PM 02) · REVIEW-022 AIE 01 feature/ai3-picks-review 0fc331f · DONE
- **Area:** Reviews and merges
- **What:** verdict APPROVE (docs only): snapshot hash, row counts, chlorophyll null, sea-state counts, job rows, the 5 picks' values and the coast distances re-derived with my own parser, all equal; carry-forward: picks 4 and 5 wind 29.0 and 29.1 km/h vs red limit 30, F-10 label for past dates, /freshness will call the frozen run old on demo day; TASK.md line count unchanged (5 obsolete lines removed, compact REVIEW-022 added)
- **Verified:** python parser on the git-ignored snapshot (read only), land.geojson distances, git diff of the branch
- **Next:** owner decides the merge of the branch; owner fills section 2D of docs/PICKS_REVIEW.md and picks the frozen date and a port source

#### 11:30 · claude (Pelago PM 02) · check Codex push of REVIEW-017 follow-up · DONE
- **Area:** Reviews and merges
- **What:** origin/feature/local-demo = 15304c5, 7 approved files only, 5 reviewed blobs match the reviewed hashes, no PM-checked claim added; F-50/51/52 closed, F-53/F-54 open; not merged
- **Verified:** git ls-remote origin feature/local-demo -> 15304c5; git diff --name-only 0b68d4c origin/feature/local-demo -> 7 files; unittest from git archive -> 38 OK; docker NOT run
- **Next:** review feature/local-demo-date-override once pushed; 15-minute clean-folder acceptance (owner starts a second container); then merge question to owner

#### 12:00 · claude (Pelago PM 02) · REVIEW-017 fourth part: clean-folder acceptance of feature/local-demo 15304c5 · PARTIAL
- **Area:** Reviews and merges
- **What:** kit works from an unzipped package (about 80 s tool time; zip, db, init, load, API, web all passed); API returns 5 low-confidence spots for date=2026-11-30; web server serves only page and src (all private paths 404); the page shows an honest no_run (no demo fallback, D9 holds) because it sends no date: F-53 observed live, the documented &date= does nothing on this branch; new F-55 Low (init-db needs -RecreatePostgisExtension on the stock image, doc hides it)
- **Verified:** owner-run script output; python urllib GETs; built-in browser network list; offline/phone/date-override NOT tested
- **Next:** Codex pushes feature/local-demo-date-override; PM reviews it with check-d9.mjs; fix F-55/F-54; then merge question

#### 13:00 · claude (Pelago PM 02) · REVIEW-018 date override (F-53) and REVIEW-017 part 5 (F-54, F-55), Codex uncommitted trees · PARTIAL
- **Area:** Reviews and merges
- **What:** verdict APPROVE both for commit and push with conditions C1 (do not tick the PM acceptance box), C2 (add F-56 doc lines to README.md and tools/api-mock/README.md), C3 (exact file lists and hashes); date override: 13 scenarios ok, check-d9 35 ok, confidence 14 ok, 9 of 9 mutations RED; F-54 suite 40 OK with Git tar first, mutations RED; F-55 doc test mutations RED
- **Verified:** node checks and unittest on git archive exports plus overlay; nothing pushed yet; real page with date NOT tested
- **Next:** owner approves; Codex commits and pushes both branches; PM verifies SHAs and hashes, reads the two doc diffs, reruns acceptance with &date=2026-11-30 after the date branch is merged into the demo build

#### 13:15 · Codex PM · CX-5 clean-copy acceptance and source terms · PARTIAL
- **Area:** Local demo kit
- **What:** Extracted the local package into an ignored clean folder and checked snapshot hash, attribution presence, 159-entry archive safety, required paths, and startup dry-runs. Could not perform frozen restore, API/browser acceptance, or offline runtime proof because 127.0.0.1:55432 was not listening and the disposable container was not available; did not start Docker. Official terms review: Marine Regions is CC BY but asks that products not be made downloadable elsewhere; Open-Meteo free API is non-commercial and data is CC BY 4.0; NOAA CoastWatch terms are product-specific, so redistribution remains unresolved. Snapshot/ZIP stays local-only.
- **Verified:** clean ZIP extraction -> success; snapshot SHA256 -> 878badb6dd5e54205d2c1c2ebc9cc0059be8dd4b8a62bac0e2d8a62b0015721f; ZIP -> 159 entries, 0 unsafe/secret paths, snapshot+attribution present; start-db/init-db/start-api/serve-web dry-runs -> pass; package path guard -> 2 entries safe; 127.0.0.1:55432 -> no listener; local AI probe -> Ollama unavailable (`fetch failed`)
- **Next:** owner starts disposable DB with `tools/local-demo/start-db.ps1`; rerun clean-copy restore and API/browser with process-scoped network denial; maintainer checks exact NOAA datasets and Marine Regions/Open-Meteo derived-output redistribution conditions

#### 14:00 · claude (Pelago PM 02) · verify Codex pushes of REVIEW-018 · DONE
- **Area:** Reviews and merges
- **What:** origin/feature/local-demo-date-override = f777be4 (5 approved files), origin/feature/local-demo = 632c65e (6 approved files); content identical to the reviewed trees (CRLF vs LF only); C1 and C2 met; new F-57 Low (api-mock README claims missing date is an error); trial merges clean; main still 8bba7f8
- **Verified:** git ls-remote; git diff --name-only; node checks 13/35/14 ok; unittest 40 OK; git merge-tree x3 clean; real page with date override NOT tested
- **Next:** owner decides merge of both into main and push; then PM reruns the clean-folder acceptance from main with &date=2026-11-30

#### 14:30 · claude (Pelago PM 02) · merge feature/local-demo-date-override f777be4 and feature/local-demo 632c65e into main, add review records · PARTIAL
- **Area:** Reviews and merges
- **What:** merge commit 73580cd on local branch merge-1201 (date override fast-forward, local-demo merge commit), TASK.md header conflict resolved, F-57 wording fixed (PM-written, not an independent review); owner approved merge+push
- **Verified:** trial merges clean; node checks and unittest on the merged tree run next; push not yet done
- **Next:** push main, prove ls-remote equals HEAD, rerun clean-folder acceptance from main with &date=2026-11-30

#### 15:30 · claude (Pelago PM 02) · live acceptance round 2 from main 92a3a33 · DONE
- **Area:** Reviews and merges
- **What:** 4.8 criterion MET: unzipped package, page with &date=2026-11-30 shows 5 API spots with data date, trial label, low confidence, red area sea-state banner; request carries date=2026-11-30; init-db with the switch works (F-55); web server serves only page and src; own script defect: hidden pwsh without output redirect exits early (fixed in run-acceptance2.ps1)
- **Verified:** owner-run script output, python urllib GETs, built-in browser network list and page text; offline/phone/restricted-water NOT tested
- **Next:** owner decides frozen date (red-wind day, no chlorophyll), restricted-water check of the 5 picks, UI-1, F-47, review of backend-api/daily-job/hygiene branches, DEMO.md

#### 15:45 · claude (Pelago PM 02) · push of the merge and the review records · DONE
- **Area:** Reviews and merges
- **What:** correction to the 14:30 line: origin/main = 92a3a33 holds the merge of feature/local-demo-date-override f777be4 and feature/local-demo 632c65e (ls-remote equalled HEAD); the records of the live acceptance (round 2) are pushed in the next commit on top, owner approved 2026-12-01
- **Verified:** git ls-remote origin main -> 92a3a33 before this commit
- **Next:** see TASK.md 4.9 and 4.10, owner decisions on the frozen date and the restricted-water check

#### 17:30 · claude (Pelago PM 02) · REVIEW-019 three Codex follow-up branches · PARTIAL
- **Area:** Reviews and merges
- **What:** verdict APPROVE a selective merge: pooler change (F-35) verified (3 mutations RED, writes refused by an admin role on real PostGIS, old and new identical); F-42 not reproduced (3 PM tests pass, 2 mutations RED); F-58 Low redundant F-32 test hunk, F-59 Low red-sea guards untested (mutations GREEN, the foreign key makes the state unreachable); incident: first F-42 mutation run reached real NOAA/Open-Meteo sources, then blocked with a dead proxy; hygiene NOAA claim REPORTED
- **Verified:** pytest on real PostGIS main 465 passed, merged tree 466 passed; nothing merged yet
- **Next:** owner approves the selective merge and push; then DEMO.md, ARCHITECTURE.md Part B, restricted-water check

#### EOD · claude (Pelago PM 02) · end of day · DONE
- **Area:** Day closes and handoffs
- **What:** origin/main = cf3f3d0. Merged after review: date override and local demo kit (REVIEW-017/018), selective merge of the three Codex follow-up branches (REVIEW-019), UI polish (REVIEW-020), dated URL and F-59 test (REVIEW-021), picks review (REVIEW-022); docs/DEMO.md added; TASK.md shortened 1423 -> 1374 lines and kept from growing; clean-folder acceptance passed twice (kit works from an unzipped package, 5 API spots with the dated URL, D9 holds); incident: one mutation run reached NOAA/Open-Meteo without the owner's yes, then blocked and reported
- **Verified:** ls-remote main equals HEAD after every push; node checks, unittest and pytest on exports; live page checks by the PM
- **Next:** owner decisions O1 to O8 (TASK.md 4.11), third acceptance run with the printed dated URL, ARCHITECTURE.md Part B, red-team seat Wed 12-02; weekly meter 50%, stop point

#### EOD · claude (Pelago SWE 01) · UI polish · DONE
- **Area:** Day closes and handoffs
- **What:** feature/ui-demo-polish dbf6e27 merged: data-date chip (loopback api= and ok answer only), chlorophyll-missing sentence, render-loop guard for a 0 x 0 map, three new no-network checks (14, 3, 3 ok); mobile numbers REPORTED (31 local requests, 171 kB, contrast 12.4:1, tap targets under 44 px)
- **Verified:** PM re-ran six checks and 8 mutations (REVIEW-020)
- **Next:** only work the owner assigns; open: native reading of the new sentence (F-47), a real phone

#### EOD · claude (Pelago AIE 01) · AI-3 without downloads · DONE
- **Area:** Day closes and handoffs
- **What:** feature/ai3-picks-review 0fc331f merged: docs/PICKS_REVIEW.md (run record checked from the frozen snapshot, picks worksheet with the owner's section 2D empty, frozen-date options with a recommendation to keep 2026-11-30, port sources proposed); no network used
- **Verified:** PM re-derived hash, row counts, chlorophyll null, sea-state counts, the 5 picks and the coast distances with an own parser (REVIEW-022)
- **Next:** owner fills 2D, decides the date and names one port source for AI-4

#### EOD · codex · local demo kit, dated URL, F-59, F-42 read · DONE/PARTIAL
- **Area:** Day closes and handoffs
- **What:** merged today: CX-5 kit and follow-ups F-50 to F-55, date override, serve-web.ps1 dated URL (feature/demo-dated-url 4e8b1ab), F-59 test (test/f59-red-guard 28110b2), selective parts of backend-api (F-35 SET TRANSACTION READ ONLY, F-41 CORS docs); independent read of the PM's F-42 lock test found a silent skip under PELAGO_REQUIRE_DB=1 (F-60); NOT pushed: fix/f42-require-db
- **Verified:** PM reproduced the tests and mutations (REVIEW-017 to 019, 021); Codex's NOAA endpoint claim is REPORTED, not re-measured
- **Next:** owner approves the push of fix/f42-require-db; recut branches from main; F-42 extra cases (other run date, lock inside a transaction) on a PostGIS

#### EOD · local AI (Ollama) · none · NOT USED
- **Area:** Day closes and handoffs
- **What:** no use of a local model is recorded for today (Codex's last probe, 2026-11-30, failed with fetch failed; the PM and the Claude seats did not call ollama-local); the owner runs aider separately (an OpenAI key appeared in a screenshot and must be revoked; the PM never copied it); nothing from any local model is evidence
- **Verified:** PROGRESS.md of Codex and this log
- **Next:** if a local model is used, its output is a draft; the PM or a reviewer re-runs every claim

### 2026-12-03

_F-60 strict database-test gate; public frozen demo review (REVIEW-023); repository cleanup; architecture and demo docs._

#### 06:48 · Codex · F-60 strict DB-test gate · PARTIAL
- **Area:** Backend and database
- **What:** extracted and tested the optional-versus-required DB skip decision; F-42 tests use the shared helper; HANDOFF.md remains local and untracked
- **Verified:** pytest tests/test_db_test_gate.py -> 7 passed; compileall -> pass; ruff isolated on changed gate/tests -> pass; copied strict-mode mutation -> 2 failures for missing/empty admin URL, original helper SHA-256 unchanged; actual DB-module collection not run (psycopg unavailable), PostGIS not run (DSN unavailable)
- **Next:** BE 01 read-only review; owner approval required before commit/push; run strict suite/PostGIS when test environment is ready

#### 06:50 · Codex · address BE 01 F-60 review finding · PARTIAL
- **Area:** Backend and database
- **What:** strengthened AST regression to require the exact tested helper call as skipif condition; review re-requested
- **Verified:** pytest tests/test_db_test_gate.py -> 7 passed; Ruff isolated with only pre-existing fixture F811 ignored -> passed; copied helper mutation -> 2 RED; copied wiring mutation -> 1 RED; source hashes unchanged
- **Next:** receive BE 01 confirmation; owner approval before commit/push; PostGIS validation waits for DSN

#### 06:52 · Codex · address second F-60 review finding · PARTIAL
- **Area:** Backend and database
- **What:** AST check now requires pytest.mark.skipif and the exact helper condition; review re-requested
- **Verified:** pytest tests/test_db_test_gate.py -> 7 passed; Ruff isolated -> pass; temp-copy mutations: strict helper RED (2 tests), helper wiring RED, unconditional skip RED; helper and F-42 module hashes unchanged
- **Next:** BE 01 final read-only review; owner approval before commit/push; actual DB collection/PostGIS awaits psycopg and DSN

#### 06:52 · Codex · F-60 targeted review complete · PARTIAL
- **Area:** Backend and database
- **What:** BE 01 confirms no remaining findings in AST gate; implementation stays uncommitted
- **Verified:** BE 01 read-only re-review -> 0 findings; test_db_test_gate.py -> 7 passed; 3 copy mutations RED; actual F-42 setup/PostGIS untested
- **Next:** owner approval before stage/commit/push; obtain psycopg environment and disposable DSN before integration verification

#### 13:08 · claude (Pelago PM 02) · catch up on 2026-12-02/03 and plan the public demo · PARTIAL
- **Area:** Repo, docs and planning
- **What:** origin/main 3b4341f (F-60 merge) verified after the fact: strict mode errors 3 lock tests without a DSN, no-DB suite 423 passed 55 skipped (network blocked); Codex's other work read from its uncommitted worktrees (REPORTED): Supabase schema migration applied from an uncommitted file, render.yaml draft, env-name doc fix, docs/current-architecture d26068d pushed, C10 pilot design and DOF 2024 comparison drafts; new owner goal: internet-accessible Devpost link by 2026-12-06; frontend task sent to Pelago SWE 01 (delivered); TASK.md 4.11 updated in place
- **Verified:** git ls-remote; pytest on a git archive export of main; SendMessage delivered
- **Next:** owner unblocks Render workspace, DB role password, frozen data load and redistribution terms, Vercel host, Devpost deadline; Codex commits and pushes its branches; PM reviews

#### 13:13 · claude (Pelago PM 02) · REVIEW-023 SWE 01 feature/public-frozen-demo f90f520 · DONE
- **Area:** Reviews and merges
- **What:** verdict APPROVE: seven node checks green, four mutations RED for the named cause on copies; warm-up note for a sleeping host; TASK.md line count unchanged
- **Verified:** node checks on a git archive export; not tested: browser view, real API, CORS
- **Next:** owner approves the merge and push (this also publishes dc3ecc0, the base Codex asked for)

#### 13:33 · Codex PM · current architecture and public-demo docs · PARTIAL
- **Area:** Repo, docs and planning
- **What:** Ported the reviewed current-architecture reconciliation to origin/main 2b46339, updated API/PRD/contract status for the local-only API and 2026-12-06 Devpost goal, carried the uncommitted frontend-stack note into the existing TASK row, and preserved two local historical progress records. No code, DB, snapshot or deployment changed.
- **Verified:** documentation/source assertions -> pass; TASK line count unchanged and PM section 4.11 retained except its completed PM status row; git diff --check -> pass
- **Next:** independent review, then owner approval before commit/push; do not claim public deployment or trained catch model

#### 16:20 · claude (Pelago SAE 01) · repository cleanup on refactor/repo-cleanup · PARTIAL
- **Area:** Repo, docs and planning
- **What:** SPEC.md and CODEX.md moved to docs/, six unused mutation logs removed (in git history at e2933d4), links updated, README layout table; no docs/pm folder exists; no runtime code touched
- **Verified:** backend 423 passed 55 skipped, local-demo 46 passed, 7 node checks exit 0, relative-link check 53 links ok and red on a mutated copy
- **Next:** PM retest; only the PM takes it to main

### 2026-12-04

_Landing estimate model (M1, M3) and its review; landing routes and page panel (M2); area sea state (A-1); national waters filter (F-63); folders moved back into the workspace; readiness checklist._

#### 16:29 · Codex PM · F-63 / S1 national waters filter · PARTIAL
- **Area:** Backend and database
- **What:** Added strict per-area boundary.json validation, country/type filtering before bbox, internal-water empty response handling, synthetic and DB regression tests, and docs. Worktree fix/f63-national-waters at e2933d427f534c31d77cbc44f8dbb7753859688a.
- **Verified:** targeted mask-layer pytest -> 50 passed; no-DB backend subset -> 377 passed; country/type filter mutation on temp copy -> test_only_features_of_the_declared_country_and_type_are_kept RED (exit 1), copy SHA restored and source unchanged; AST syntax -> 5 files; Ruff with baseline F811 ignored -> passed; git diff --check -> passed; real ignored EEZ inputs -> one accepted feature per water layer, no layer problems. Not verified: PostGIS DB regression/full suite (psycopg absent; PELAGO_TEST_ADMIN_URL unset); no Docker run.
- **Next:** owner authorizes psycopg installation and disposable PostGIS test run; then re-run DB test and request review/commit approval

#### 16:31 · Codex PM · F-63 follow-up verification · PARTIAL
- **Area:** Backend and database
- **What:** Added rejection tests for duplicate boundary JSON keys and deeply nested JSON after fail-closed review.
- **Verified:** tests/test_mask_layers.py -> 52 passed; selected backend tests excluding 12 psycopg-dependent modules -> 379 passed; filter-removal mutation -> tests/test_mask_layers.py::test_only_features_of_the_declared_country_and_type_are_kept failed at the expected geometry assertion (exit 1), temporary copy SHA restored and source unchanged; Ruff --no-cache --ignore F811 -> passed; AST syntax 5 files -> passed; git diff --check -> passed. | not tested: PostGIS regression; psycopg and PELAGO_TEST_ADMIN_URL unavailable; no Docker/install/commit/push

#### 16:49 · Codex · F-63 / S1 with F-64 fixture follow-up · PARTIAL
- **Area:** Backend and database
- **What:** Added a safe test fixture path for server-wide pelago_api role reuse; no schema or migration edits.
- **Verified:** local-demo-codex venv full backend pytest with both-case proxy blocked and DB env unset -> 449 passed, 56 skipped; targeted mask + fixture tests -> 57 passed; real ignored layer loader -> no problems, 1 feature each; F-63 country-filter mutation and F-64 role-flags mutation each RED on named tests with original source hashes unchanged; Ruff (baseline F811 ignored) -> passed; AST syntax 7 files -> passed; git diff --check -> passed. | not tested: PostGIS/database tests (owner has not approved Docker and admin URL absent); next: show file list and request owner approval before commit/push

#### 17:08 · claude (Pelago PM 04) · landing estimate model M1 and M3 · PARTIAL
- **Area:** AI and landing model
- **What:** owner asked the PM to build: backend/landing/ (reader, features, ridge with release rule, safe JSON load), AI/train.py, AI/README.md, two notebooks, .gitignore; a per-month history feature was added after the first version under-estimated large landings, chosen on the validation year only; HTTP route (M2) not built; data, model and derived figures kept out of git
- **Verified:** tests/test_landing.py 30 passed (synthetic rows); notebook cells executed on the local files; train.py run on the local files
- **Next:** owner approves commit; licence source page; M2 route

#### 17:20 · claude (Pelago SAE 01) · folders back inside the workspace, main checkout updated, 19 merged worktrees removed (owner approved each step) · PARTIAL
- **Area:** Repo, docs and planning
- **What:** manual PDF and acceptance keepers in .local/, pelago-fsi worktree brought in then removed, main checkout fast-forwarded ab90cfc -> e2933d4 with local edits backed up in .local/main-checkout-backup/2026-12-04 (TASK.md there holds a PM note of 2026-12-01 that is not on main); branches kept (65)
- **Verified:** git worktree list 14 entries, prune dry run empty, snapshot sha256 878badb6dd5e5420, on main checkout backend 423 passed 55 skipped, local-demo 46 passed, 7 node checks
- **Next:** owner approval to commit and push refactor/repo-cleanup; 6 dirty merged worktrees and the OmniAgent worktree still wait for decisions

#### 17:23 · claude (Pelago PM 05) · independent review of landing model M1 and M3 · DONE
- **Area:** Reviews and merges
- **What:** APPROVE after fixes: three Low defects reproduced then fixed (a rejected CSV or damaged workbook escaped DataError; a huge integer in model.json escaped ModelError; methods were scored on different cells when one baseline could not answer) and AI/ added to .vercelignore so a CLI deploy cannot upload local data; notebooks hold no outputs; the fixes are self-written and not independently reviewed
- **Verified:** network blocked: 5 new tests red then green; backend 458 passed 55 skipped; 6 mutations on a copy red; on the local files the served method, errors and weights equal the earlier model
- **Next:** commit, combine, owner decides the push

#### 17:26 · claude (Pelago PM 05) · keep agent folders out of a CLI deploy · DONE
- **Area:** Repo, docs and planning
- **What:** owner approved: .worktrees/ and .claude/ added to .vercelignore, one parametrised test
- **Verified:** new test red for both folders before the change; network blocked: backend 461 passed 55 skipped; not run: a real Vercel deploy
- **Next:** owner decides the commit

#### 17:38 · claude (Pelago PM 05) · demo test and landing invalid-input answer · DONE
- **Area:** AI and landing model
- **What:** new backend/landing/ask.py and AI/ask.py: anything but a known province and a month 1-12 is answered 'invalid input', the text is never echoed; self-written, independent review open
- **Verified:** tests red (module missing) then green; network blocked: backend 496 passed 55 skipped; 3 mutations red on a copy; running local demo (frozen 2026-11-30): 5 small-boat spots, FSI and sea state recomputed from the API values match; 18 invalid requests answered 422 or 404, POST 405, health ok after; page shows the same spots and the red warning
- **Next:** owner decides the commit

#### 19:15 · claude (Pelago PM 05) · landing estimate in the app: M2 routes and page panel · DONE
- **Area:** AI and landing model
- **What:** owner asked for the model's answer in the app; built here instead of Codex (M2) and the teammate (M5): GET /v1/landings/{provinces,estimate}, src/services/landing-api.js, src/ui/landing-ai.js, check-landing.mjs; self-written, independent review open
- **Verified:** route tests 25 red then green; network blocked: backend 521 passed 55 skipped; 8/8 node checks; in the browser pane: valid input answers, 7 invalid inputs show invalid input, markup in the input stays text; demo database on 127.0.0.1:55432 not running, so health and spots answered 503; serve-web.ps1 Ctrl+C ends pwsh with an unhandled exception [Low, not fixed]
- **Next:** owner restarts the database, decides the commit

#### 19:19 · claude (Pelago PM 05) · A-1 area sea state · DONE
- **Area:** Backend and database
- **What:** owner approved the fix: the area headline is yellow forecast_missing whenever any water cell has no usable forecast (before: only when all had none, so a partly unknown area could read green); contract row clarified; self-written, independent review open
- **Verified:** network blocked: new tests red (1 of 10 and 9 of 10 missing read green) then green; backend 528 passed 55 skipped; old condition restored on a copy: 2 red; not run: against a database (demo database down)
- **Next:** owner decides the commit

#### 19:54 · Codex · F-63/S1 PostGIS verification · DONE
- **Area:** Backend and database
- **What:** Ran the full backend suite on a disposable loopback PostGIS container with outbound HTTP proxies blocked; corrected test setup to remove the schema-seeded area for no-region cases and included the new boundary hash in the layer manifest assertion.
- **Verified:** full backend pytest -> 505 passed in 58.95s; first run -> 502 passed, 3 failed (two expected no_region but saw seeded area/no_ingest, one expected 3 hashes instead of boundary+3); rerun -> 505 passed; Ruff --isolated --no-cache --ignore F811 -> passed; AST parse -> 8 files passed; git diff --check -> passed; container stopped and port 55435 not listening.
- **Next:** owner review and separate commit approval; no commit/push yet

#### 20:07 · claude (Pelago PM 05) · readiness checklist, local area and global · DONE
- **Area:** Repo, docs and planning
- **What:** docs/READINESS_CHECKLIST.md: Chonburi code checks pass, live map down (demo database not running); other areas not ready (one config, one layer set, page locked to one area, Thai-only landing data)
- **Verified:** network blocked: backend 528 passed 55 skipped, local-demo 48 passed, 8/8 node checks; offline probe of 4 synthetic areas on a scratch copy; live landing route for 6 places
- **Next:** owner restarts the database, decides the commit

### 2026-12-05

_Markdown cleanup merged; demo-ready findings (SWE-D1); F-63, AI and SWE work combined into main; close of day._

#### 15:00 · claude (Pelago SAE 01) · markdown cleanup, owner's change on docs/md-cleanup · PARTIAL
- **Area:** Repo, docs and planning
- **What:** CODEX.md and SPEC.md moved to the root; docs/ removed: LOCAL_DEMO.md folded into README.md, docs/DEMO.md into TASK.md section 8, C10/DOF/PICKS summarised in TASK.md 5.1; README, CODEX and SPEC opening rewritten in plain prose; package.ps1 and two tests follow
- **Next:** owner approves commit and push

#### 15:06 · claude (Pelago PM 05) · commit the 2026-12-04 work on top of main · DONE
- **Area:** Reviews and merges
- **What:** owner approved: A-1 fix and the landing app work committed, main b72c4c3 merged (PRD.md and PROGRESS.md conflicts, both sides kept, R10 path from main); readiness items folded into TASK.md 5.2 instead of a new docs file
- **Verified:** see the merge commit checks
- **Next:** owner decides the push; SWE 01 and AIE 01 start from the new main

#### 15:10 · claude (Pelago SAE 01) · markdown cleanup into local main · DONE
- **Area:** Repo, docs and planning
- **What:** owner approved the commit and a fast-forward of local main from 285e0a6; nothing pushed; PM retest not done before the merge, by the owner's decision
- **Next:** PM resolves the document conflicts when committing merge-1204; condense TASK.md after the demo

#### 15:12 · claude (Pelago SWE 01) · SWE-D1 demo ready · PARTIAL
- **Area:** Front end and UI
- **What:** worktree .worktrees/swe-d1 (test/swe-d1-demo-ready) from 1b9b9c8; guard mutations on the 12-04 code: 25 red, 17 green (all gaps Low, mostly page client and panel); frozen snapshot copied (sha256 matches sidecar), landing model trained locally
- **Verified:** backend pytest without a database 528 passed 55 skipped; same plus uncommitted F-63 on a scratch copy 554 passed 56 skipped; tools/local-demo/tests 48 passed; 8 api-mock checks exit 0; database tests, live calls, browser and rehearsal NOT run
- **Next:** owner runs the Docker steps; F-63 commit; N1 needs the owner's yes

#### 15:20 · claude (Pelago SWE 01) · SWE-D1 demo ready · PARTIAL
- **Area:** Front end and UI
- **What:** database tests run by the owner script; demo restored in swe-d1; API and page started; live calls and browser checked; walked the talk track in section 8.5; found: popup shows two different moon values, today-wording on a frozen run, cached spots while the API is down; updated the run-pelago-local-demo skill; nothing committed
- **Verified:** backend with PostGIS 1b9b9c8 = 529 passed 54 errors (role pelago_api already exists), 1b9b9c8 + uncommitted F-63 scratch copy = 610 passed 0 skipped; live.py 8 of 8 PASS after an API restart
- **Next:** commit F-63; owner decides on page fixes (moon, N1, N8, frozen wording); rehearsal with network cut from a package not done

#### 15:22 · claude (Pelago SWE 01) · record SWE-D1 findings in TASK.md · DONE
- **Area:** Front end and UI
- **What:** owner deferred the page fixes; added N11-N14, updated P2, P3/P4, N1, N8 in section 5.2 and rehearsal row 1 in 8.10
- **Verified:** tools/local-demo/tests re-run after the edit
- **Next:** owner yes to commit

#### 15:28 · claude (Pelago PM 05) · combine F-63, AIE 01 and SWE 01 into main · DONE
- **Area:** Reviews and merges
- **What:** owner approved commit and combine: F-63, release-rule test and demo record merged (PROGRESS.md conflict, both sides kept); demo script gains the landing panel and stale lines fixed; 5.2 updated
- **Verified:** see the merge checks
- **Next:** owner decides the push; SWE 01 reruns the database tests and rehearses

#### 18:45 · claude (Pelago PM 06) · close of day record · DONE
- **Area:** Day closes and handoffs
- **What:** TASK.md 5.2 updated with the day's done, to-fix and left-to-do lists; uncommitted on docs/swe-rehearsal-record
- **Verified:** origin main f0b81ad (ls-remote after push); export of f0b81ad: backend 556 passed 56 skipped, local-demo 48, 8/8 node, 52 links; live demo API calls ok; offline rehearsal not run
- **Next:** owner approves the commit; offline timed rehearsal

### 2026-12-06

_Package build and fetch guards (P11, N10); landing guards (N3-N5); the friend's front end moved into frontend/; UI safety fixes; demo web files swapped to the new UI; to-do list._

#### 07:39 · claude (Pelago SWE 01) · P11 and N10 · DONE
- **Area:** Local demo kit
- **What:** P11: every guard named in F-20 and F-21 already goes red on f0b81ad; added one test for a non-tuple allowlist; N10: packaging failed under a long project path (git, then System32 tar), now archives as zip with core.longpaths and extracts with .NET; uncommitted on test/swe-p11-fetch-guards
- **Verified:** 18 mutations on a copy with the network blocked (all named ones red, hashes restored); backend 558 passed 56 skipped; tools/local-demo/tests 49 passed; new packaging test red without the fix
- **Next:** owner yes to commit; merge after the demo

#### 19:10 · claude (Pelago PM 06) · landing model guards N3-N5 · DONE
- **Area:** AI and landing model
- **What:** branch ai/landing-n3-n5 d501f34 pushed to origin: the model refuses a gap in the training years, impossible values and out-of-range limits
- **Verified:** PM re-ran in an export with the network blocked -> backend 577 passed 56 skipped; demo model.json loads; 9 guard mutations red
- **Next:** N6 is uncommitted in .worktrees/aie-n3 (AIE 01 reports 578 passed 56 skipped; PM has not re-run it); owner yes to commit it

#### 19:10 · claude (Pelago PM 06) · P11 / N10 package build and fetch guards · DONE
- **Area:** Local demo kit
- **What:** branch test/swe-p11-fetch-guards d2939f5, local only, NOT pushed (owner: not yet): package.ps1 builds the source with git archive and ZipFile instead of System32 tar, a 190-character project path test, a test that a non-tuple HTTP allowlist is refused
- **Verified:** backend 558 passed 56 skipped; tools/local-demo 49 passed 24 subtests; 3 guard mutations red; the old package.ps1 fails the new long-path test
- **Next:** owner decides the push; PROGRESS.md will conflict with docs/swe-rehearsal-record (keep both sides)

#### 19:10 · claude (Pelago PM 06) · record of 2026-12-05 database run and rehearsal · DONE
- **Area:** Day closes and handoffs
- **What:** branch docs/swe-rehearsal-record 6a8aca4 pushed to origin: TASK.md 5.2 and section 8 record the PostGIS run (612 passed on f0b81ad), the connected rehearsal and the open demo work
- **Verified:** reviewed by PM against SWE 01 report
- **Next:** P3 and P4 (timed offline rehearsal) are still open

#### 19:10 · claude (Pelago PM 06) · friend's frontend into the folder structure · DONE
- **Area:** Front end and UI
- **What:** origin/main 6898dc6 now holds the friend's 2D Asia map (PR 4 and 5) plus a 194-file duplicate _extract/ folder; owner chose this UI for the demo. SAE 01 moved it into frontend/ (index.html, styles.css, src/, package files, Playwright test, spot generator) and fixed every caller; commit 3bd4d09 on feature/asia-fe-structure, local only
- **Verified:** PM re-ran -> node --check 32 files ok; tools/api-mock check-*.mjs 8/8 pass; backend 556 passed 56 skipped; tools/local-demo 48 passed 24 subtests
- **Next:** owner decides the push and merge after the demo; if the static site is deployed from this repo, set the Vercel Root Directory to frontend/ first

#### 19:10 · claude (Pelago PM 06) · UI fixes before the demo · DONE
- **Area:** Front end and UI
- **What:** SWE 01 found 2 High and 4 Medium on the new UI and fixed them; commit 606fb4a on feature/asia-fe-structure, local only: screen 08 and 03 never show a verdict better than the area sea-state banner, English twins of the safety texts, sidebar width fix, confidence line back on the spot card, new checks check-sea-verdict and check-en-safety
- **Verified:** PM applied the patch onto frontend/ -> node checks 10/10 pass; 2 mutations of sea-verdict.js red; browser 1024x768 -> red area gives a red Stay ashore headline and no normal word, English mode 0 Thai letters on 14 screens and the AI panel, sidebar 220/220, console no errors
- **Next:** native review of the English text and the 67 species names (AI written); item 6 below

#### 19:10 · claude (Pelago PM 06) · swap the demo web files to the new UI · PARTIAL
- **Area:** Demo run and deploy
- **What:** .local/r1 now holds the 37 web files of 606fb4a (hashes equal to the export); the old UI files are kept in .local/r1-web-old; serve-web.ps1 -PlanOnly counts 37 assets. API 8000 and PostGIS 55432 were up, the web server on 9000 was down and is not started by PM
- **Verified:** HTTP GET -> 8000/v1/health 200, 9000 refused
- **Next:** owner starts tools/local-demo/serve-web.ps1 in .local/r1, then PM checks the page on 9000 (demo path, TH and EN, screens 03 and 08, console); undo = move the files back from r1-web-old

#### 19:10 · claude (Pelago PM 06) · stage rules for the new UI · DONE
- **Area:** Demo run and deploy
- **What:** do not point at: moon 70 percent against 12 percent (N11), the latest data chip on the frozen 2026-11-30 run (N12), the 78 percent top-5 line on the AI panel (N1); say the area state is the frozen day 2026-11-30; the page needs internet (tiles, Open-Meteo) and about 712 live temperature calls per load fill other countries in over about 6 minutes, Chonburi is unaffected
- **Verified:** REPORTED by SWE 01 (measured in the browser), not re-measured by PM
- **Next:** SWE 01 proposal to fetch only the opened country first (about 10 lines in marine-data.js) is not applied

#### 19:10 · claude (Pelago PM 06) · TO DO list · PARTIAL
- **Area:** Day closes and handoffs
- **What:** before the demo (owner): start serve-web on 9000; backup video with the demo online; time the 5-minute talk; check the five spots against restricted waters the owner names; fill the frozen date 2026-11-30 and the slot in TASK.md 8.2; decide the feed-fish label (A3). After the demo: push and merge feature/asia-fe-structure, test/swe-p11-fetch-guards, ai/landing-n3-n5 and docs/swe-rehearsal-record (resolve PROGRESS.md); package.ps1 real build and rehearsal with the frontend/ layout; Vercel Root Directory; N6 verify and commit; N7, N9, N1, N8, N11, N12; Open-Meteo request volume; remove .local/fe-mut; landing data licence (A1); TASK.md does not yet list N3 to N6, P11, N10 and the frontend move
- **Verified:** n/a
- **Next:** PM updates TASK.md with these work items on the owner's yes

### 2026-12-08

_Daily job stability (part 1); landing model re-test and Colab notebook._

#### 13:00 · claude (Pelago AIE 01) · daily job stability, part 1 · DONE
- **Area:** Backend and database
- **What:** audited failure paths of the daily job and landing routes; added a 60 minute run deadline to jobs/run_daily.py (the HTTP timeout is per read); uncommitted on fix/daily-job-stability from 9e92cac
- **Verified:** backend pytest without a database, network blocked -> 581 passed 56 skipped; tools/local-demo/tests -> 54 passed; both deadline guards removed -> red; not run: database tests, real sources, browser
- **Next:** owner decides the commit and part 2 (real run on a disposable database)

#### 13:50 · claude (Pelago AIE 01) · landing model re-test and Colab notebook · PARTIAL
- **Area:** AI and landing model
- **What:** added AI/notebooks/03_evaluation_colab.ipynb (no outputs, no data) and a local ignored data zip; audit only, model unchanged; uncommitted on ai/colab-evaluation from 28e56f7
- **Verified:** retraining equals the stored demo model; notebook code cells run locally with a stand-in for matplotlib -> exit 0; not run: real plotting, Google Colab
- **Next:** owner runs it in Colab and decides the commit

### 2026-12-11

_Typed questions about landing data; close of day._

#### 12:50 · claude (Pelago AIE 01) · typed questions about landing data · DONE
- **Area:** AI and landing model
- **What:** new route GET/HEAD /v1/landings/ask (word list, no LLM, no new dependency); uncommitted on feature/ai-ask from 625e71d
- **Verified:** backend pytest without a database, network blocked -> 668 passed 56 skipped; guards removed -> red; not run: browser, uvicorn, database tests
- **Next:** owner decides the commit; SWE 01 connects the UI

#### 13:14 · claude (Pelago PM 06) · close of day · DONE
- **Area:** Day closes and handoffs
- **What:** main d484c77 local (not pushed): ask-in-a-sentence route and box, API-down warning, per-visitor rate limit, frozen-run wording; full local stack rehearsed by SWE 01 and then all processes stopped
- **Verified:** backend 668 passed 56 skipped; local-demo 54 passed; node checks 17/17
- **Next:** test .local/r4-run/start-demo-r4.ps1 from a stopped state before showing; push main when the teammate is ready

### 2026-12-14

_Demo started from a stopped state: one web start failure with unknown cause, then a full cold start._

#### 13:22 · claude (Pelago PM 07) · demo start from a stopped state · PARTIAL
- **Area:** Demo run and deploy
- **What:** database, load and API passed; web page failed once on 9000, cause unknown; .local/r4-run/start-demo-r4.ps1 now logs the web server and reports the reason
- **Verified:** 7 web starts ok, forced failure shows the message, browser walk-through without console errors
- **Next:** one more full start from stopped, timed talk, backup video

#### 13:27 · claude (Pelago PM 07) · full cold start of the demo · DONE
- **Area:** Demo run and deploy
- **What:** stopped web, API and database container, then ran start-demo-r4.ps1 once: database, load, API and page up
- **Verified:** /v1/health database ok; browser five spots, red warning, AI example answer, no console errors
- **Next:** timed talk, backup video; cause of the first web failure still unknown

### 2026-12-20

_Area-scope fix merged, demo checked on the real API, main pushed to origin; folders renamed; merged worktrees removed; data sources audited._

#### 08:10 · claude (Pelago PM) · merge the area-scope fix and update the demo copy · PARTIAL
- **Area:** Demo run and deploy
- **What:** fix committed d3c2146, merged into local main as 35301df; .local/r4/frontend replaced from main (backup .local/r4-frontend-d484c77); pitch brief caution updated; nothing pushed
- **Verified:** 18/18 check-*.mjs and node --check on main; served files identical to main by diff
- **Next:** open Docker Desktop, run start-demo-r4.ps1 and check the page with the real API; push main only after the teammate sets Root Directory frontend/

#### 08:15 · claude (Pelago PM) · demo with the merged fix on the real API · DONE
- **Area:** Demo run and deploy
- **What:** owner opened Docker Desktop; start-demo-r4.ps1 from a stopped state brought up database, frozen data, API and page; Chonburi unchanged, other places say unknown
- **Verified:** /v1/health database ok; browser 1024 px Chonburi go red, Vietnam go grey unknown, AI refusal and one answer, no console errors
- **Next:** push main only after the teammate sets Root Directory frontend/ and the owner says so

#### 08:30 · claude (Pelago PM) · push main to origin · DONE
- **Area:** Demo run and deploy
- **What:** owner's word after the teammate set Root Directory frontend/: git push origin main 6898dc6..daea32a (fast-forward, 35 commits, no forbidden paths)
- **Verified:** git ls-remote origin refs/heads/main -> daea32a1bf16fce89daa7ce8bb113b59a5688eb9 equals local main
- **Next:** teammate deploys (TASK.md 4.2); this record is uncommitted

#### 12:55 · claude (Pelago PM) · folder names: mock-api, tests/frontend, ai · DONE
- **Area:** Repo, docs and planning
- **What:** owner's yes: branch refactor/folder-structure d66c3e9 merged into local main as 930ad54 (not pushed). tools/api-mock/server.py -> tools/mock-api/server.py; 18 check-*.mjs -> tests/frontend/; AI/ -> ai/ (ai/Data moved with it, still ignored, old AI/Data/ line kept in .gitignore). frontend/ and backend/ keep their places; only comments and paths in backend/README.md and backend/tests/test_landing.py changed there. Earlier the same day the two doc commits were pushed (origin/main 97922be)
- **Verified:** before and after: 18/18 check-*.mjs, tools/local-demo/tests 54 passed, backend/tests/test_landing.py 96 passed; 18/18 again on main; removing the ai/Data/ line turns the guard test red, restoring it (same hash) turns it green; 3 older branches already conflicted with main. Not run: other backend tests, browser, case-sensitive system
- **Next:** push when the owner says; worktree cleanup needs the owner's yes (11 worktrees have uncommitted files)

#### 13:01 · claude (Pelago PM) · push main with the folder rename · DONE
- **Area:** Repo, docs and planning
- **What:** owner's word: git push origin main 97922be..54b6cd1 (fast-forward, 3 commits, no model.json, Data/, env, key, demo-data, .local or docs/ path in the range)
- **Verified:** git ls-remote origin refs/heads/main -> 54b6cd14efd9e8c918fdea08fe6d5d5fee09adf6 equals local HEAD
- **Next:** teammate deploys (TASK.md 4.2); worktree cleanup needs the owner's yes

#### 13:01 · claude (Pelago PM) · remove merged worktrees · DONE
- **Area:** Repo, docs and planning
- **What:** owner's word: 18 of 38 worktrees removed with git worktree remove (no --force): branch fully in main, nothing uncommitted, no ignored file worth keeping; 3 of them held only copies of demo-data/ (hashes equal to main). No branch deleted. Kept: 9 with uncommitted files, 3 not merged, 4 with model.json, .geojson layers or .venv, and 1 outside this workspace (list in TASK.md)
- **Verified:** git worktree list -> 18 left; git status -sb on main -> ## main...origin/main; demo-data/ and .local/r1/demo-data still hold both files; sample branches still listed. Not checked: another chat with a removed folder open
- **Next:** the 9 dirty worktrees need a look by their owners before removal; push this record only on the owner's word

#### 13:12 · claude (Pelago PM) · data sources of every screen · DONE
- **Area:** Repo, docs and planning
- **What:** owner's request: read frontend/src and ran the page without an API on port 9000 to sort every number into backend run, live from the browser, computed on the device, fixed in the code, the user's own entry, or not connected. Full text in TASK.md ("Where each number comes from"). Found: the data-health screen showed the chlorophyll map as live with yesterday's date; sameKeys() in i18n.js is used by no check
- **Verified:** browser run: Open-Meteo wave/wind answered 200 for point 12.31, 100.92; 84 of 86 Thai spots got a live sea temperature. Not checked: other time zones, a phone, the free Open-Meteo quota with many visitors
- **Next:** schedule the daily job (teammate); decide what the page shows when today's run is missing

#### 13:12 · claude (Pelago PM) · data-health chlorophyll row · DONE
- **Area:** Front end and UI
- **What:** owner's word: fix/admin-chl-status f9e03a4 merged into local main as 728074a (not pushed). The chlorophyll row says "map image, status not checked" in Thai and English. New check tests/frontend/check-admin-status.mjs
- **Verified:** check red before the fix, red with the old row put back and with the English string removed (hashes restored equal), green after; 19/19 check-*.mjs and node --check on main. Not checked: the screen in a browser; .local/r4 still has the old files
- **Next:** push on the owner's word; copy views.js, i18n-th.js and i18n-en.js into .local/r4/frontend/src/ui only if the admin screen will be shown

#### 13:24 · claude (Pelago PM) · AI panel and estimate accuracy tested · DONE
- **Area:** AI and landing model
- **What:** owner's request: 26 typed questions sent to the local API, the panel used in the browser (1024 px Thai, English, 375 px), and the estimate error recomputed from the raw landing files with the last year held out (test years 2022 and 2023). Details and the say / do-not-say wording in TASK.md ("AI and UI test"). Detailed figures not recorded: they come from the landing files, licence unconfirmed
- **Verified:** answerable questions answered, incomplete ones asked back, weather and safety ones refused with no answer, no echo of the user's text, 0 console errors apart from the 503 while the database was down; error about 8% lower than the plain monthly average in both test years. Findings (Low): English "boats" and "fishermen" not understood; English form pre-fills a Thai province name. Not checked: very long text typed in the box, speech, a phone
- **Next:** do not call the estimate accurate; if wanted, add the two English words to the word list (backend/landing/question.py) with a test

#### 13:24 · claude (Pelago PM) · demo restarted and its copy updated · DONE
- **Area:** Demo run and deploy
- **What:** owner's yes: start-demo-r4.ps1 rebuilt the database and reloaded the frozen day; the old API (stale password, 503) was stopped with stop-api.ps1 and restarted by the script; .local/r4/frontend brought level with main (5 files; old ones in .local/r4-frontend-before-admin-fix) and the web server restarted
- **Verified:** /v1/health 200; 5 spots FSI 86, 85, 82, 80, 77, sea red; page "Stay ashore" and "30 Nov 2026 Past data"; data-health screen shows the new chlorophyll line in Thai and English; diff -rq frontend/src .local/r4/frontend/src empty
- **Next:** teammate deploys (TASK.md 4.2); the demo processes keep running until stopped

#### 13:28 · claude (Pelago PM) · smaller verdict text on the go screen · DONE
- **Area:** Front end and UI
- **What:** owner's request ("page 8", the go / no-go screen: the text was too big): verdict word clamp(56px, 9vw, 96px) -> clamp(40px, 6vw, 64px), reason 18px -> 16px, frontend/styles.css only. fix/go-verdict-size 3a3e861 merged into local main as 6661499; .local/r4/frontend/styles.css updated (old one in .local/r4-frontend-before-admin-fix) and the web server restarted
- **Verified:** real served file: 61.8 px at 1030 px, 40 px at 375 px; "Stay ashore" on one line, no sideways scroll; 19/19 check-*.mjs. No check measures font sizes. Not checked: a real phone
- **Next:** push on the owner's word

#### 13:32 · claude (Pelago PM) · remaining worktrees removed · DONE
- **Area:** Repo, docs and planning
- **What:** owner's word: the 16 other worktrees removed (all but the main folder and the OmniAgent scratch one, left alone). Saved first in .local/worktree-backups-2026-12-20 (a patch of the uncommitted changes, the untracked files, STATE.txt per worktree, the two geojson layers found nowhere else). 12 needed --force because of uncommitted files; no branch deleted (3 hold commits not in main)
- **Verified:** git worktree list -> 2 left; patch file counts equal the modified-file counts; r1 venv ran tools/local-demo/tests (54 passed) before the removal; .local/r3 and r4 venvs link to r1's real one; git status on main clean. Not checked: git apply of a patch, whether another chat had a removed folder open
- **Next:** test Python is now .local/r1/backend/.venv/Scripts/python.exe; push on the owner's word

#### 13:48 · claude (Pelago PM) · whole demo tested · DONE
- **Area:** Demo run and deploy
- **What:** owner's request: every automated suite, the local API (27 cases), all 13 screens in Thai and English at 1030 px and 375 px, API down, a day with no run, the rate limit. Found three things in what a person types (fixed in the next entry)
- **Verified:** backend 668 passed and 56 skipped (as on 11 December); tools/local-demo/tests 54 passed; 19 node checks at that time; screens: no undefined or NaN, no Thai letters in English, no sideways scroll; API down and a day with no run show no real-looking spots; 429 after 59 requests and clear a minute later. Not checked: SOS and GPS, speech, a real phone, the network cut
- **Next:** see the next entry

#### 13:48 · claude (Pelago PM) · typed text as text and sane fuel numbers · DONE
- **Area:** Front end and UI
- **What:** owner's word: fix/user-input-safety 5195943 merged into local main as d6175f2. esc() on the typed fields of the price and pin screens (a typed tag had become an element), loadList() keeps only list rows (a stored object made those screens throw), setFuel() holds the fuel numbers between 0 and 1,000,000 (-50 gave a budget of -630 baht). New check tests/frontend/check-user-input.mjs. .local/r4/frontend brought level with main (old files in .local/r4-frontend-before-input-fix) and the web server restarted
- **Verified:** new check red on the old code and red with each of the five guards removed (files restored equal); 20/20 check-*.mjs; in the browser on the demo: a typed tag shown as text, -50 gives 0, 1e308 capped, broken stored data renders. Not checked: GPS pins, a real phone
- **Next:** push on the owner's word; a lower distance cap is the owner's choice
