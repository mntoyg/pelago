# api-mock

A stand-in for the Pelago backend (`backend/API_CONTRACT.md` section 4) so the front end can be built and tested
without the real service. **Everything it returns is ILLUSTRATIVE: not real data, not a model output, not a
recommendation.** It listens on loopback only. Do not deploy it or point a public page at it; this folder is in
`.vercelignore`.

Python standard library only:

```
python tools/api-mock/server.py --list
python tools/api-mock/server.py --scenario ok --port 8010
```

## D9 check (no network, no framework)

```
node tools/api-mock/check-d9.mjs
node tools/api-mock/check-local-date.mjs
```

Runs the real `src/services/api.js` and `src/services/area-spots.js` against a stubbed `fetch` and prints one line per
case: a network error, a timeout and a 5xx give the labelled demo fallback; 429, 404, 3xx, a 200 with a non-ok status,
an empty answer or a body that breaks the contract never do. It exits 1 on the first violation. It works on a temporary
copy of `src/` in the OS temp folder (needs Node 22 or newer; no `package.json`, no flags).

`check-local-date.mjs` also uses a temporary source copy and stubbed `fetch` to verify that `?date=YYYY-MM-DD` is sent
only with an explicit loopback `api=` URL, that empty, repeated or invalid dates give an error and never fall back to today,
and that omitting `date` asks the API for its current date.

`check-data-date.mjs` checks the header date chip: with a loopback `api=` in the URL it shows the DATE OF THE DATA from the
`date` field of a normal (`ok`) API answer (never the URL parameter, and an invalid date is dropped); in every other case
(no `api=`, a non-loopback API, an empty or failed answer) it shows today. `check-reason-sentence.mjs` checks that the spot
sentence says plainly when chlorophyll is missing. `check-zero-size.mjs` runs the render loop against a stubbed canvas that
throws on non-finite gradient values and checks that a hidden or 0 x 0 map neither kills the loop nor leaves a NaN camera.
All three use the same no-network style (`node tools/api-mock/<name>.mjs`).

`check-frozen-demo.mjs` checks the public frozen-day demo (committed frozen date, invalid and mismatched dates, the
address bar, the demo-fallback rules) and the single long first wait for a sleeping host (`node tools/api-mock/check-frozen-demo.mjs`).

To try the mock in a browser, set `API_BASE_URL = 'http://127.0.0.1:8010'` in `src/config.js` (local edit, do not commit it) and serve the
site with `python -m http.server 8000`. Scenarios cover: 200 ok, 200 empty for each `status`, 304, 4xx, 500/503,
malformed bodies, a dropped connection and a slow answer. `GET /__requests` returns the last requests the mock saw
(path, query, header names), which tests use to check what the client sends.
