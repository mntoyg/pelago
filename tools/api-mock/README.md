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

To try it, set `API_BASE_URL = 'http://127.0.0.1:8010'` in `src/config.js` (local edit, do not commit it) and serve the
site with `python -m http.server 8000`. Scenarios cover: 200 ok, 200 empty for each `status`, 304, 4xx, 500/503,
malformed bodies, a dropped connection and a slow answer. `GET /__requests` returns the last requests the mock saw
(path, query, header names), which tests use to check what the client sends.
