// Check of the header date chip (UI-1): in the local demo it shows the DATE OF THE DATA, from the API's own `date`
// field of a normal (status ok) answer; everywhere else it shows today and nothing changes.
//
//     node tools/api-mock/check-data-date.mjs
//
// No network, no framework, no package.json: fetch and the one DOM element are stubs. Each case runs on its own fresh
// temporary copy of src/ (config.js is read once at import). Prints one line per case, exits 1 on the first violation.
// All bodies are ILLUSTRATIVE test data.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const sourceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'src');
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pelago-data-date-'));
const fail = message => { console.error('FAIL ' + message); fs.rmSync(tempRoot, { recursive: true, force: true }); process.exit(1); };
const pass = message => console.log('ok   ' + message);

globalThis.matchMedia = () => ({ matches: false });
const chip = { innerHTML: '' };
globalThis.document = { querySelector: selector => (selector === '#date' ? chip : { style: {}, classList: { toggle() {} }, innerHTML: '' }) };

const formatDate = (date, timeZone) => new Intl.DateTimeFormat('th-TH-u-ca-buddhist', { day: 'numeric', month: 'short', year: 'numeric', timeZone }).format(date);
const TODAY = formatDate(new Date());
const DATA_DAY = formatDate(new Date(Date.UTC(2026, 10, 30)), 'UTC');   // 2026-11-30
const URL_DAY = formatDate(new Date(Date.UTC(2026, 10, 29)), 'UTC');    // 2026-11-29 (must never be shown)
if (TODAY === DATA_DAY || TODAY === URL_DAY || DATA_DAY === URL_DAY) fail('setup: today collides with a test date');

const obs = (value, at, age) => ({ value, observed_at: at, age_days: age, source_id: 'x', product: null });
const spot = {
  rank: 1, cell_id: 1, position: { lat: 12.325, lon: 100.925 }, fsi: 77, confidence: 'medium', confidence_reasons: [], legal_status: 'incomplete',
  observations: { sst: obs(29.3, '2026-11-30T09:00:00Z', 1), chl: obs(0.8, '2026-11-28T00:00:00Z', 3), depth: obs(31, null, null), moon: { phase: 0.3, age_days: 9.2, illumination: 0.38 } },
};
const body = (status, extra = {}) => ({
  area_id: 'th-chonburi-coast', boat_class: 'small', status, generated_at: '2026-11-30T21:14:05Z', date: '2026-11-30',
  area_sea_state: { level: 'yellow', reason_code: 'wave_caution' }, spots: status === 'ok' ? [spot] : [], ...extra,
});
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

let copyNumber = 0;
async function chipFor({ search, apiDefault = '', respond }) {
  const copyRoot = path.join(tempRoot, 'c' + copyNumber++);
  fs.cpSync(sourceRoot, path.join(copyRoot, 'src'), { recursive: true });
  const configPath = path.join(copyRoot, 'src', 'config.js');
  const config = fs.readFileSync(configPath, 'utf8');
  const patched = config.replace("export const API_BASE_URL_DEFAULT = '';", `export const API_BASE_URL_DEFAULT = '${apiDefault}';`);
  if (apiDefault && patched === config) fail('setup: could not patch API_BASE_URL_DEFAULT');
  fs.writeFileSync(configPath, patched);
  globalThis.location = { search };
  globalThis.fetch = async () => respond();
  const areaModule = await import(pathToFileURL(path.join(copyRoot, 'src', 'services', 'area-spots.js')).href);
  const overviewModule = await import(pathToFileURL(path.join(copyRoot, 'src', 'ui', 'overview.js')).href);
  await areaModule.loadAreaSpots(() => {});
  overviewModule.renderOverview();
  return { html: chip.innerHTML, state: areaModule.areaSpots.state };
}

const DEMO_URL = '?api=http://127.0.0.1:8010&date=2026-11-29';
async function expectChip(name, options, wantDate, wantState) {
  const { html, state } = await chipFor(options);
  if (wantState && state !== wantState) fail(`${name}: area state "${state}", expected "${wantState}"`);
  // A data date shown on a local run with ?date= is a stopped day, so it must not be worded as the latest data.
  const frozen = wantDate === DATA_DAY && options.search.includes('date=');
  const want = wantDate + (frozen ? '<em>ข้อมูลย้อนหลัง</em>' : '<em>ข้อมูลล่าสุด</em>');
  if (html !== want) fail(`${name}: chip is ${JSON.stringify(html)}, expected ${JSON.stringify(want)}`);
  pass(`${name} -> ${wantDate}`);
}

// the local demo: the data date comes from the API body, never from the URL parameter
await expectChip('demo url, ok answer dated 2026-11-30 (URL says 2026-11-29)', { search: DEMO_URL, respond: () => json(body('ok')) }, DATA_DAY, 'ok');
await expectChip('demo url without date=, ok answer dated 2026-11-30', { search: '?api=http://127.0.0.1:8010', respond: () => json(body('ok')) }, DATA_DAY, 'ok');
// a body date that is not a real calendar date is dropped, never replaced by the URL parameter
for (const bad of ['2026-02-30', 'not-a-date', '2026-11-30T00:00:00Z', 20261130, null]) {
  await expectChip(`demo url, ok answer with date ${JSON.stringify(bad)}`, { search: DEMO_URL, respond: () => json(body('ok', { date: bad })) }, TODAY, 'ok');
}
await expectChip('demo url, ok answer without a date field', { search: DEMO_URL, respond: () => { const b = body('ok'); delete b.date; return json(b); } }, TODAY, 'ok');
// only a normal (ok) answer dates the screen
await expectChip('demo url, empty answer no_run with a date', { search: DEMO_URL, respond: () => json(body('no_run')) }, TODAY, 'empty');
await expectChip('demo url, HTTP 500 (labelled demo fallback)', { search: DEMO_URL, respond: () => json({}, 500) }, TODAY, 'fallback');
await expectChip('demo url, HTTP 404', { search: DEMO_URL, respond: () => json({}, 404) }, TODAY, 'error');
// production default unchanged
await expectChip('production default (https API), no api= in the URL', { search: '', apiDefault: 'https://api.example.test', respond: () => json(body('ok')) }, TODAY, 'ok');
await expectChip('production default (https API), non-loopback api= is ignored', { search: '?api=https://evil.example&date=2026-11-29', apiDefault: 'https://api.example.test', respond: () => json(body('ok')) }, TODAY, 'ok');
await expectChip('no API configured at all', { search: '', respond: () => json(body('ok')) }, TODAY, 'demo');

console.log('data-date check passed');
fs.rmSync(tempRoot, { recursive: true, force: true });
