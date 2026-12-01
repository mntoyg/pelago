# Handoff: F-35 and F-41 API deployment readiness

## Goal

Reduce F-35 risk by enforcing read-only mode inside each transaction (compatible with transaction-pooling semantics) and document the production CORS origin required by F-41. Keep live Supabase pooler verification explicitly open until a real project is available.

## Files to read

- `AGENTS.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `TASK.md`, and the last 20 lines of `PROGRESS.md`
- `backend/api/repository.py`, repository/API tests, `backend/api/main.py`
- `backend/README.md`, root `API.md`
- Current Supabase official connection/pooling documentation

## Files to change

- Add focused repository tests under `backend/tests/`.
- Change `backend/api/repository.py` only as needed for F-35.
- Update `backend/README.md` and root `API.md` for F-41.
- Update F-35/F-41 evidence in `TASK.md`; append entries to `PROGRESS.md`.

## Must not change

- API/schema contracts or auth behavior.
- Other worktrees or root checkout.
- Do not expose connection strings or use a real Supabase credential.
- Do not claim live Supabase compatibility without a real pooler test.
- Do not commit or push until PM verification is complete.

## Plan

ROOT/DESIGN: Reproduce the repository's first-query behavior, then set transaction read-only mode before every application query.
BLAST RADIUS: API repository connection setup and deployment documentation only.
EDGE CASES: Preserve timeout, row factory, parameter binding, transaction cleanup, and no-secret error behavior; transaction poolers may discard session state between transactions.

## Acceptance

- Focused tests fail before the fix and pass after it; mutation of the transaction read-only statement makes the named assertion fail.
- API tests and configured lint/type gates pass.
- CORS docs identify `CORS_ALLOW_ORIGINS`, explicit deployed browser origins, and localhost defaults.
- F-35 live Supabase result remains marked UNVERIFIED unless actually tested.
- `TASK.md` and `PROGRESS.md` truthfully record changes, verification, and gaps.
