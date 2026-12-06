// Check of decision D9: "a 200 never falls back to the demo; only a network error, a timeout or a 5xx does".
//
//     node tools/api-mock/check-d9.mjs
//
// No framework, no package.json, no network (fetch is replaced by a stub; nothing leaves the process). It exercises
// the real src/services/api.js (fetchAreaSpots) and src/services/area-spots.js (loadAreaSpots) from a temporary copy
// of src/ in the OS temp folder whose config.js has a test base URL and a 50 ms timeout. Prints one line per case and
// exits 1 on the first violation. All response bodies are ILLUSTRATIVE test data, not real output.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'src');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pelago-d9-'));
fs.cpSync(srcDir, path.join(tmp, 'src'), { recursive: true });
const cfgPath = path.join(tmp, 'src', 'config.js');
let cfg = fs.readFileSync(cfgPath, 'utf8');
const patched = cfg
  .replace("export const API_BASE_URL_DEFAULT = '';", "export const API_BASE_URL_DEFAULT = 'http://127.0.0.1:9';")
  .replace(/export const API_TIMEOUT_MS = \d+;/, 'export const API_TIMEOUT_MS = 50;');
if (patched === cfg || !patched.includes("'http://127.0.0.1:9'") || !patched.includes('API_TIMEOUT_MS = 50')) {
  console.error('FAIL setup: could not patch src/config.js in the temp copy (did its API constants change?)');
  process.exit(1);
}
fs.writeFileSync(cfgPath, patched);

globalThis.matchMedia = () => ({ matches: false });   // src/state.js reads a media query at import time
let fetchCalls = 0;
let nextFetch = null;
globalThis.fetch = (url, init) => { fetchCalls++; return nextFetch(url, init); };

const fail = msg => { console.log('FAIL ' + msg); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(1); };
const pass = msg => console.log('ok   ' + msg);

// ---- bodies (ILLUSTRATIVE) ----
const obs = (value, at, age) => ({ value, observed_at: at, age_days: age, source_id: 'x', product: null });
const spot = rank => ({
  rank, cell_id: 1, position: { lat: 12.325, lon: 100.925 }, fsi: 77, confidence: 'medium', legal_status: 'incomplete',
  observations: {
    sst: obs(29.3, '2026-11-30T09:00:00Z', 1), chl: obs(0.8, '2026-11-28T00:00:00Z', 3), depth: obs(31, null, null),
    moon: { phase: 0.3, age_days: 9.2, illumination: 0.38 },
  },
});
const body = (status, spots) => ({
  area_id: 'th-chonburi-coast', boat_class: 'small', status, generated_at: '2026-11-30T21:14:05Z',
  area_sea_state: { level: 'yellow', reason_code: 'wave_caution' }, spots,
});
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

const { fetchAreaSpots } = await import(pathToFileURL(path.join(tmp, 'src', 'services', 'api.js')).href);
const { loadAreaSpots, areaSpots } = await import(pathToFileURL(path.join(tmp, 'src', 'services', 'area-spots.js')).href);
const { COUNTRIES } = await import(pathToFileURL(path.join(tmp, 'src', 'data', 'spots.js')).href);

// kind -> the state area-spots.js must set (ONLY 'unavailable' may give the demo fallback)
const STATE_OF = { ok: 'ok', empty: 'empty', error: 'error', unavailable: 'fallback' };
const spotsShown = () => COUNTRIES.th.provinces[0].spots.length;

async function run(name, respond, expectKind, extra = {}) {
  nextFetch = respond;
  const r = await fetchAreaSpots();
  if (r.kind !== expectKind) fail(`${name}: fetchAreaSpots gave "${r.kind}", expected "${expectKind}"`);
  if (expectKind === 'ok' && !(r.spots && r.spots.length === 1)) fail(`${name}: ok must carry the adapted spots`);
  if (expectKind === 'empty' && r.spots) fail(`${name}: an empty answer must carry no spots`);
  if (expectKind === 'empty' && extra.status && r.status !== extra.status) fail(`${name}: status "${r.status}", expected "${extra.status}"`);
  // The same case through the state machine: only "unavailable" may show the demo spots.
  nextFetch = respond;
  await loadAreaSpots(() => {});
  if (areaSpots.state !== STATE_OF[expectKind]) fail(`${name}: area state "${areaSpots.state}", expected "${STATE_OF[expectKind]}"`);
  const demoShown = spotsShown() === COUNTRIES.th.provinces[0].demoSpots.length && areaSpots.state === 'fallback';
  if (areaSpots.state === 'fallback' && !demoShown) fail(`${name}: fallback must show the demo spots`);
  if (areaSpots.state === 'ok' && spotsShown() !== 1) fail(`${name}: ok must show the API spot, not the demo`);
  if (['empty', 'error'].includes(areaSpots.state) && spotsShown() !== 0) fail(`${name}: state ${areaSpots.state} must show NO spots (never the demo), showed ${spotsShown()}`);
  pass(`${name} -> ${expectKind} / state ${areaSpots.state}`);
}

const never = (_u, init) => new Promise((_res, rej) => init.signal.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))));

// network failure and timeout -> unavailable
await run('network error', () => Promise.reject(new TypeError('fetch failed')), 'unavailable');
await run('timeout (no answer)', never, 'unavailable');
// 5xx -> unavailable
for (const code of [500, 503]) await run(`HTTP ${code}`, () => Promise.resolve(json({}, code)), 'unavailable');
// other statuses -> error, NOT unavailable
for (const code of [429, 404, 422, 400]) await run(`HTTP ${code}`, () => Promise.resolve(json({}, code)), 'error');
await run('HTTP 302', () => Promise.resolve(new Response(null, { status: 302, headers: { Location: 'http://127.0.0.1:9/x' } })), 'error');
await run('HTTP 304', () => Promise.resolve(new Response(null, { status: 304 })), 'error');
// 200 ok
await run('200 ok', () => Promise.resolve(json(body('ok', [spot(1)]))), 'ok');
// 200 with every known empty status and an unknown one -> empty, never unavailable
for (const st of ['no_run', 'no_data', 'no_eligible_cells', 'withheld_sea_red', 'withheld_legal_incomplete', 'brand_new_status']) {
  await run(`200 ${st}`, () => Promise.resolve(json(body(st, []))), 'empty', { status: st });
}
await run('200 non-ok status that still carries spots', () => Promise.resolve(json(body('no_run', [spot(1)]))), 'empty', { status: 'no_run' });
// 200 that breaks the contract -> error, never unavailable
await run('200 not JSON', () => Promise.resolve(new Response('<html>nope</html>', { status: 200 })), 'error');
await run('200 wrong shape', () => Promise.resolve(json({ api_version: '1.0' })), 'error');
await run('200 ok with fsi null', () => Promise.resolve(json(body('ok', [{ ...spot(1), fsi: null }]))), 'error');
await run('200 ok with empty spots', () => Promise.resolve(json(body('ok', []))), 'error');
await run('200 ok without area_sea_state', () => Promise.resolve(json({ ...body('ok', [spot(1)]), area_sea_state: undefined })), 'error');

// no base URL configured (the real, unpatched config): nothing is fetched and the state stays "demo"
const real = await import(pathToFileURL(path.join(srcDir, 'services', 'area-spots.js')).href);
fetchCalls = 0;
await real.loadAreaSpots(() => {});
if (real.areaSpots.state !== 'demo' || fetchCalls !== 0) fail(`no base URL: state "${real.areaSpots.state}", fetch calls ${fetchCalls}; expected "demo" and 0`);
pass('no base URL -> state demo, no request');

// the address-bar override (?api=...) accepts ONLY http on a loopback host
const configUrl = pathToFileURL(path.join(srcDir, 'config.js')).href;
let probe = 0;
const apiFor = async search => { globalThis.location = { search }; return (await import(configUrl + '?probe=' + probe++)).API_BASE_URL; };
const OVERRIDE_CASES = [
  ['?api=http://127.0.0.1:8010', 'http://127.0.0.1:8010'],
  ['?api=http://localhost:8010/', 'http://localhost:8010'],
  ['?api=https://evil.example', ''], ['?api=http://evil.example', ''], ['?api=http://127.0.0.1.evil.example', ''],
  ['?api=//127.0.0.1:8010', ''], ['?api=javascript:alert(1)', ''], ['?api=', ''], ['?api=not a url', ''], ['', ''], ['?other=1', ''],
];
for (const [search, want] of OVERRIDE_CASES) {
  const got = await apiFor(search);
  if (got !== want) fail(`address-bar override ${JSON.stringify(search)} gave ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
  pass(`address-bar override ${JSON.stringify(search)} -> ${JSON.stringify(got)}`);
}
delete globalThis.location;

console.log('D9 check passed');
fs.rmSync(tmp, { recursive: true, force: true });   // our own mkdtemp folder
