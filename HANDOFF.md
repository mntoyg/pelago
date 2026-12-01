# Handoff: F-42 daily-job overlap review

## Goal

Reproduce whether two daily runs for the same area/date can overlap in a way that bypasses existing stage locks or corrupts persisted state. Fix only if the repro demonstrates an unresolved defect and the design respects resource cleanup and lock/I/O constraints; otherwise record the evidence and close or narrow the finding honestly.

## Files to read

- `AGENTS.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `TASK.md`
- `backend/jobs/run_daily.py`
- `backend/ingest/pipeline.py`, `backend/ingest/db.py`
- `backend/fsi/pipeline.py`, `backend/fsi/db.py`
- `backend/masks/pipeline.py`, `backend/masks/db.py`
- `backend/pick/pipeline.py`, `backend/pick/db.py`
- relevant tests under `backend/tests/`

## Files to change

- Only F-42 tests, `TASK.md`, and append-only `PROGRESS.md`, unless a reproduced defect requires a minimal code fix.

## Must not change

- Do not add a database lock held across external I/O without resolving the documented systems constraint.
- Do not touch other worktrees or root checkout.
- Do not expose or read secret environment values.
- Do not start/stop Docker or alter database data.
- Do not commit or push until PM verification is complete.

## Plan

ROOT/DESIGN: Trace connection lifetime and each stage's lock, then reproduce the overlap with two independent database sessions if a disposable local PostGIS is available.
BLAST RADIUS: Daily orchestration, per-stage advisory locks, and evidence in `TASK.md`.
EDGE CASES: Simultaneous completion checks, lock ownership through connection close, second-run failure reporting, retries, and overlapping writes.

## Acceptance

- A reproduction or explicit blocker is recorded; fake-only checks are not called a database concurrency test.
- Tests cover the relevant lock behavior and mutation if code/test guards are changed.
- Any unresolved gap stays UNVERIFIED with a precise next step.
- `TASK.md` and `PROGRESS.md` state the actual result.
