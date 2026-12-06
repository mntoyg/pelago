// Check of the public frozen-day demo (F1: committed frozen date) and the single long first wait (F2).
//
//     node tools/api-mock/check-frozen-demo.mjs
//
// No network: fetch is replaced for every case (a case that forgets to set it gets one that throws), and the DOM is a
// stub. Each case runs on its own temporary copy of src/ with config.js patched (it is read once at import). Timeouts
// are shortened in the copies. Prints one line per case, exits 1 on the first violation. Bodies are ILLUSTRATIVE.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const sourceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'src');
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pelago-frozen-'));
const finish = code => { fs.rmSync(tempRoot, { recursive: true, force: true }); process.exit(code); };
const fail = message => { console.error('FAIL ' + message); finish(1); };
const pass = message => console.log('ok   ' + message);
const check = (condition, message) => { if (!condition) fail(message); };

const noNetwork = () => { throw new Error('network is not allowed in this check'); };
globalThis.fetch = noNetwork;
globalThis.matchMedia = () => ({ matches: false });
const chip = { innerHTML: '' };
globalThis.document = { querySelector: s => (s === '#date' ? chip : { style: {}, classList: { toggle() {} }, innerHTML: '' }) };

const API = 'https://api.example.test';
const DAY = '2026-11-30';
const thai = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('th-TH-u-ca-buddhist', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const TODAY = new Date().toLocaleDateString('th-TH-u-ca-buddhist', { day: 'numeric', month: 'short', year: 'numeric' });
const FROZEN_WORDS = 'ข้อมูลย้อนหลังของวันที่ ' + thai(2026, 11, 30);
const WAKING_WORDS = 'กำลังปลุกระบบข้อมูล';

const obs = (value, at, age) => ({ value, observed_at: at, age_days: age, source_id: 'x', product: null });
const spot = {
  rank: 1, cell_id: 1, position: { lat: 12.325, lon: 100.925 }, fsi: 77, confidence: 'medium', confidence_reasons: [], legal_status: 'incomplete',
  observations: { sst: obs(29.3, '2026-11-30T09:00:00Z', 1), chl: obs(0.8, '2026-11-28T00:00:00Z', 3), depth: obs(31, null, null), moon: { phase: 0.3, age_days: 9.2, illumination: 0.38 } },
};
const body = (status = 'ok', date = DAY) => ({
  area_id: 'th-chonburi-coast', boat_class: 'small', status, generated_at: '2026-11-30T21:14:05Z', date,
  area_sea_state: { level: 'yellow', reason_code: 'wave_caution' }, spots: status === 'ok' ? [spot] : [],
});
const reply = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
const after = (ms, make) => (_url, init) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => resolve(make()), ms);
  init.signal.addEventListener('abort', () => { clearTimeout(timer); reject(new DOMException('aborted', 'AbortError')); });
});

let copies = 0;
async function page({ apiDefault = '', frozen = '', search = '', timeout = 60, firstWait = 400 } = {}) {
  const root = path.join(tempRoot, 'c' + copies++);
  fs.cpSync(sourceRoot, path.join(root, 'src'), { recursive: true });
  const file = path.join(root, 'src', 'config.js');
  let config = fs.readFileSync(file, 'utf8');
  const patch = (from, to) => { check(from.test(config), 'setup: config.js constant not found: ' + from); config = config.replace(from, to); };
  patch(/export const API_BASE_URL_DEFAULT = '';/, `export const API_BASE_URL_DEFAULT = '${apiDefault}';`);
  patch(/export const API_FROZEN_DATE_DEFAULT = '';/, `export const API_FROZEN_DATE_DEFAULT = '${frozen}';`);
  patch(/export const API_TIMEOUT_MS = \d+;/, `export const API_TIMEOUT_MS = ${timeout};`);
  patch(/export const API_FIRST_WAIT_MS = \d+;/, `export const API_FIRST_WAIT_MS = ${firstWait};`);
  fs.writeFileSync(file, config);
  globalThis.location = { search };
  const load = name => import(pathToFileURL(path.join(root, 'src', name)).href);
  const area = await load('services/area-spots.js');
  const overview = await load('ui/overview.js');
  const text = await load('ui/area-text.js');
  const spots = (await load('data/spots.js')).COUNTRIES.th.provinces[0];
  return {
    // one load of the area; returns what the page would show
    async load(respond) {
      const urls = [];
      globalThis.location = { search };
      globalThis.fetch = (url, init) => { urls.push(String(url)); return respond(url, init); };
      let duringLoading = null;
      await area.loadAreaSpots(() => { if (area.areaSpots.state === 'loading') duringLoading = text.wakingBox(); });
      globalThis.fetch = noNetwork;
      overview.renderOverview();
      return { urls, state: area.areaSpots.state, reason: area.areaSpots.reason, chip: chip.innerHTML, frozenBox: text.frozenBox(), waking: duringLoading, wakingNow: text.wakingBox(), shown: spots.spots, demo: spots.demoSpots };
    },
  };
}
const REQUEST = `${API}/v1/areas/th-chonburi-coast/spots?boat_class=small`;
const fresh = () => reply(body());

// ---- F1: both empty, URL only, URL + date ----
let r = await (await page()).load(fresh);
check(r.urls.length === 0 && r.state === 'demo' && r.frozenBox === '' && r.chip === TODAY + '<em>ข้อมูลล่าสุด</em>', 'both empty: must stay the browser-only demo: ' + JSON.stringify([r.urls, r.state, r.chip]));
pass('both empty -> demo, no request, today in the chip, no frozen notice');

r = await (await page({ apiDefault: API })).load(fresh);
check(r.urls.length === 1 && r.urls[0] === REQUEST, 'URL only: request must have no date: ' + r.urls);
check(r.frozenBox === '' && r.chip === TODAY + '<em>ข้อมูลล่าสุด</em>', 'URL only: no frozen notice and today in the chip');
pass('default URL only -> request without date, no frozen notice, today in the chip');

r = await (await page({ apiDefault: API, frozen: DAY })).load(fresh);
check(r.urls[0] === REQUEST + '&date=' + DAY, 'frozen: request must carry date=' + DAY + ': ' + r.urls);
check(r.state === 'ok' && r.chip === thai(2026, 11, 30) + '<em>ข้อมูลย้อนหลัง</em>', 'frozen: chip must show the data date as historical: ' + r.chip);
check(r.frozenBox.includes(FROZEN_WORDS) && r.frozenBox.includes('ไม่ใช่ของวันนี้'), 'frozen: the area screen must say it is a frozen run of that date: ' + r.frozenBox);
pass('URL + valid frozen date -> date sent, chip and notice show the frozen day');

for (const bad of ['2026-02-30', 'today', '2026-11-30 ', '20261130', '2026-13-01']) {
  r = await (await page({ apiDefault: API, frozen: bad })).load(fresh);
  check(r.urls.length === 0, `invalid frozen date ${JSON.stringify(bad)}: nothing may be requested (never today's data): ${r.urls}`);
  check(r.state === 'error' && r.reason === 'invalid_frozen_date', `invalid frozen date ${JSON.stringify(bad)}: expected the error state, got ${r.state}/${r.reason}`);
  check(r.shown.length === 0 && r.frozenBox === '', `invalid frozen date ${JSON.stringify(bad)}: no spots (never the demo) and no notice`);
  pass(`URL + invalid frozen date ${JSON.stringify(bad)} -> error state, no request, no demo spots`);
}

for (const other of ['2026-11-29', null]) {
  r = await (await page({ apiDefault: API, frozen: DAY })).load(() => reply(body('ok', other)));
  check(r.state === 'error' && r.reason === 'frozen_date_mismatch' && r.shown.length === 0, `ok answer dated ${other} must be refused, got ${r.state}/${r.reason}`);
  pass(`frozen day, ok answer dated ${other} -> refused, not shown as the frozen day`);
}
r = await (await page({ apiDefault: API, frozen: DAY })).load(() => reply(body('no_run')));
check(r.state === 'empty' && r.shown.length === 0 && r.frozenBox.includes(FROZEN_WORDS), 'frozen day, no_run: empty, no demo, notice names the day: ' + r.state);
pass('frozen day, 200 no_run -> empty (no demo), notice names the day');
r = await (await page({ apiDefault: API, frozen: DAY })).load(() => reply({}, 500));
check(r.state === 'fallback' && r.frozenBox === '' && r.chip === TODAY + '<em>ข้อมูลล่าสุด</em>', 'frozen day, 500: labelled demo fallback, no frozen notice');
pass('frozen day, HTTP 500 -> labelled demo fallback without the frozen notice (D9 unchanged)');

// ---- the address bar ----
r = await (await page({ apiDefault: API, frozen: DAY, search: '?api=http://127.0.0.1:8010&date=2026-11-28' })).load(() => reply(body('ok', '2026-11-28')));
check(r.urls[0] === 'http://127.0.0.1:8010/v1/areas/th-chonburi-coast/spots?boat_class=small&date=2026-11-28' && r.state === 'ok' && r.frozenBox === '', 'loopback override must win over the committed URL and date: ' + r.urls);
pass('loopback ?api=&date= wins: its URL and date are used, no frozen notice');
r = await (await page({ apiDefault: API, frozen: DAY, search: '?api=http://127.0.0.1:8010' })).load(fresh);
check(r.urls[0] === 'http://127.0.0.1:8010/v1/areas/th-chonburi-coast/spots?boat_class=small', 'loopback without date must not inherit the frozen date: ' + r.urls);
pass('loopback ?api= without date -> no date sent (frozen date not inherited)');
r = await (await page({ apiDefault: API, search: '?api=https://evil.example&date=2026-01-01' })).load(fresh);
check(r.urls[0] === REQUEST, 'a non-loopback api= and its date must be ignored: ' + r.urls);
pass('non-loopback api=&date= with no frozen date -> committed URL, no date');
r = await (await page({ apiDefault: API, frozen: DAY, search: '?date=2026-01-01' })).load(fresh);
check(r.urls[0] === REQUEST + '&date=' + DAY, 'the address bar must not change the frozen date: ' + r.urls);
pass('?date= in the address bar cannot change the deployed frozen date');

r = await (await page({ apiDefault: 'http://127.0.0.1:8010', frozen: DAY })).load(fresh);
check(r.urls[0] === 'http://127.0.0.1:8010/v1/areas/th-chonburi-coast/spots?boat_class=small' && r.frozenBox === '', 'the frozen date applies to the committed https URL only: ' + r.urls);
pass('committed non-https (loopback) default -> frozen date not applied');

// ---- F2: slow first answer (API_TIMEOUT_MS 60, first wait 400 in these copies) ----
let p = await page({ apiDefault: API, frozen: DAY });
r = await p.load(after(150, fresh));
check(r.state === 'ok' && r.urls.length === 1, `slow first answer within the long wait must be shown (one request, no retry): ${r.state}, ${r.urls.length}`);
check(r.waking && r.waking.includes(WAKING_WORDS) && r.wakingNow === '', 'the waking message must show while loading and go away afterwards: ' + r.waking);
pass('deployed API, first answer after 150 ms -> loading message, then shown (one request)');
r = await p.load(after(150, fresh));
check(r.state === 'fallback' && r.urls.length === 1, `the SECOND request uses the normal timeout (fallback), got ${r.state}`);
pass('deployed API, later answer after 150 ms -> normal timeout, labelled fallback');
r = await (await page({ apiDefault: API, frozen: DAY })).load(after(800, fresh));
check(r.state === 'fallback' && r.urls.length === 1, `an answer slower than the long wait is a network failure, no retry: ${r.state}, ${r.urls.length}`);
pass('deployed API, no answer within the long wait -> labelled fallback, one request');
r = await (await page({ search: '?api=http://127.0.0.1:8010' })).load(after(150, fresh));
check(r.state === 'fallback' && r.urls.length === 1, `loopback timing is unchanged (normal timeout), got ${r.state}`);
check(r.waking === '', 'no waking message for a loopback API: ' + r.waking);
pass('loopback API, first answer after 150 ms -> normal timeout, no waking message');

console.log('frozen-demo check passed');
finish(0);
