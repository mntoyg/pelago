---
name: run-pelago-checks
description: Run Pelago's regression checks with one command and prove a new guard can fail without touching the network or the originals.
---

# Run the regression checks

1. Use a Python with `backend/requirements.txt` installed; node on PATH. Run `python tools/check.py` from the
   repository root. Exit code 0 means every step passed.
2. Database tests skip without the variables in `backend/README.md`. A skip is not a pass: report the count.
3. Add a front-end check as `tools/api-mock/check-*.mjs`; it is picked up automatically.
4. `tools/guards/check-architecture.mjs` freezes three known layer exceptions. Remove an entry when its import goes.
5. To prove a guard fails: copy the files into a new empty scratch folder, mutate the copy, expect a non-zero exit
   with the named cause, then compare a hash of the originals. Keep the network blocked (`tools/guards/netblock.py`,
   dead proxy variables); it does not cover libpq or child processes other than through the proxy variables.
6. Not covered: browser behaviour, a real PostgreSQL, the deployed page.
