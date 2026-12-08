// Check of the go / no-go verdict rule: it is never better than the area sea-state banner.
//
//     node tools/api-mock/check-sea-verdict.mjs
//
// No network, no framework. Covers every area level against every live code, and checks that the "go" screen in
// src/ui/views.js really calls the rule. Exits 1 on the first violation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { combineSea, areaLimits, areaLevel } from '../../frontend/src/services/sea-verdict.js';

const fail = message => { console.error('FAIL ' + message); process.exit(1); };
const pass = message => console.log('ok   ' + message);
function check(name, fn) { try { fn(); pass(name); } catch (e) { fail(`${name}: ${e.message}`); } }

check('red area is stop whatever today\'s forecast says', () => {
  for (const live of ['ok', 'caution', 'stop', 'wait']) assert.equal(combineSea('red', live), 'stop', `live ${live}`);
});
check('yellow area with a normal forecast is caution, never normal', () => {
  assert.equal(combineSea('yellow', 'ok'), 'caution');
  assert.equal(combineSea('yellow', 'wait'), 'caution');
  assert.equal(combineSea('yellow', 'caution'), 'caution');
  assert.equal(combineSea('yellow', 'stop'), 'stop');
});
check('green area follows the live forecast, and waits while it is missing', () => {
  assert.equal(combineSea('green', 'ok'), 'normal');
  assert.equal(combineSea('green', 'caution'), 'caution');
  assert.equal(combineSea('green', 'stop'), 'stop');
  assert.equal(combineSea('green', 'wait'), 'wait');
});
check('no area level at all (no API) is unknown too: a calm forecast never reassures', () => {
  for (const level of [null, undefined]) {
    assert.equal(combineSea(level, 'ok'), 'unknown');
    assert.equal(combineSea(level, 'wait'), 'unknown');
    assert.equal(combineSea(level, 'caution'), 'caution');
    assert.equal(combineSea(level, 'stop'), 'stop');
  }
});
check('an unknown area state is never normal: only a worse forecast may replace "unknown"', () => {
  for (const level of ['unknown', 'purple']) {
    assert.equal(combineSea(level, 'ok'), 'unknown', level);
    assert.equal(combineSea(level, 'wait'), 'unknown', level);
    assert.equal(combineSea(level, 'caution'), 'caution', level);
    assert.equal(combineSea(level, 'stop'), 'stop', level);
  }
});
check('areaLevel: with an API configured, every state without a usable sea state is unknown', () => {
  const at = (state, extra = {}) => areaLevel({ apiConfigured: true, state, status: null, seaState: null, ...extra });
  for (const state of ['demo', 'loading', 'fallback', 'error', 'empty']) assert.equal(at(state), 'unknown', state);
  assert.equal(at('empty', { status: 'no_data' }), 'unknown');
  assert.equal(at('ok'), 'unknown', 'ok without sea_state');
  assert.equal(at('ok', { seaState: { level: 'blue' } }), 'unknown', 'unrecognised level');
  assert.equal(at('fallback', { seaState: { level: 'green' } }), 'unknown', 'a stale sea state does not count');
  for (const level of ['green', 'yellow', 'red']) assert.equal(at('ok', { seaState: { level } }), level);
  assert.equal(at('empty', { status: 'withheld_sea_red' }), 'red', 'spots withheld because the sea is red');
});
check('areaLevel: with no API configured the area is unknown, whatever else is claimed', () => {
  assert.equal(areaLevel({ apiConfigured: false, state: 'demo', status: null, seaState: null }), 'unknown');
  assert.equal(areaLevel({ apiConfigured: false, state: 'ok', status: 'ok', seaState: { level: 'green' } }), 'unknown');
});
check('areaLimits: true only when a yellow or red area is what limits the verdict', () => {
  assert.equal(areaLimits('red', 'ok'), true);
  assert.equal(areaLimits('red', 'stop'), true);
  assert.equal(areaLimits('yellow', 'ok'), true);
  assert.equal(areaLimits('yellow', 'stop'), false);
  assert.equal(areaLimits('green', 'ok'), false);
  assert.equal(areaLimits(null, 'stop'), false);
});
check('the go screen calls combineSea with the area level', () => {
  const source = readFileSync(new URL('../../frontend/src/ui/views.js', import.meta.url), 'utf8');
  const go = source.slice(source.indexOf('  go() {'), source.indexOf('  price() {'));
  assert.ok(/combineSea\(\s*level\s*,\s*liveCode\s*\)/.test(go), 'go() must combine the area level with the live code');
  assert.ok(!/seaWord\(liveCode\)/.test(go), 'go() must not word the verdict from the live code alone');
});

// ---- the two screens, rendered for every area state ----
// An API is "configured" through the address bar; the weather answer is a stub, so nothing leaves the machine.
globalThis.location = { search: '?api=http%3A%2F%2F127.0.0.1%3A8010', hostname: '127.0.0.1' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.document = { getElementById: () => null, querySelector: () => null, documentElement: {} };
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
let waveStub = 0.3, windStub = 10;
globalThis.fetch = async url => ({ json: async () => ({ daily: String(url).includes('marine')
  ? { wave_height_max: Array(7).fill(waveStub) } : { wind_speed_10m_max: Array(7).fill(windStub) } }) });
const { VIEWS } = await import('../../frontend/src/ui/views.js');
const { areaSpots } = await import('../../frontend/src/services/area-spots.js');
const { loadWeekForecast } = await import('../../frontend/src/services/weather.js');
const set = (state, status = null, level = null) => Object.assign(areaSpots, { state, status, seaState: level ? { level, reasonCode: 'calm' } : null, reason: null });
const spoken = html => (html.match(/data-t="([^"]*)"/) || [])[1] || '';
const huge = html => (html.match(/<h2 class="huge"[^>]*>([^<]*)</) || [])[1];
const NORMAL = 'ทะเลปกติ', UNKNOWN = 'ยังไม่ทราบสภาพทะเลของพื้นที่ ห้ามใช้ตัดสินใจออกเรือ', GREEN = '#7bf0c8';
const UNKNOWN_STATES = [['demo'], ['loading'], ['fallback'], ['error'], ['empty', 'no_data'], ['ok']];

await loadWeekForecast();
check('go(): an unknown area with a calm forecast is grey "unknown": no normal word, no green, no cost cards', () => {
  for (const [state, status] of UNKNOWN_STATES) {
    set(state, status);
    const html = VIEWS.go();
    assert.ok(!html.includes(NORMAL), `${state}: shows the normal word`);
    assert.ok(!html.includes(GREEN), `${state}: green`);
    assert.ok(html.includes(UNKNOWN), `${state}: the unknown words are missing`);
    assert.ok(!html.includes('g g3'), `${state}: cost/profit cards shown`);
    assert.ok(spoken(html).includes(UNKNOWN) && !spoken(html).includes(NORMAL), `${state}: spoken text`);
  }
});
check('sea(): an unknown area prints no normal word and no green, and says it is unknown', () => {
  for (const [state, status] of UNKNOWN_STATES) {
    set(state, status);
    const html = VIEWS.sea();
    assert.ok(!html.includes(NORMAL), `${state}: shows the normal word`);
    assert.ok(!html.includes(GREEN) && !html.includes('net live'), `${state}: green`);
    assert.ok(html.includes('class="net wait"'), `${state}: the live mark must keep a neutral style, not lose it`);
    assert.ok(html.includes(UNKNOWN), `${state}: the unknown words are missing`);
  }
});
check('go() and sea(): spots withheld because the sea is red give a red "do not go"', () => {
  set('empty', 'withheld_sea_red');
  const go = VIEWS.go(), sea = VIEWS.sea();
  assert.equal(huge(go), 'ไม่ควรออก');
  assert.ok(!go.includes('g g3') && !go.includes(NORMAL) && !sea.includes(NORMAL));
  assert.ok(sea.includes('ไม่ควรออกเรือ'), 'sea() warns');
});
check('route() and fuel(): a red area warns on the planning screens too', () => {
  set('empty', 'withheld_sea_red');
  for (const name of ['route', 'fuel']) assert.ok(VIEWS[name]().includes('ไม่ควรออกเรือ'), name + '() warns');
});
check('route() and fuel(): an unknown area says so on the planning screens', () => {
  set('error');
  for (const name of ['route', 'fuel']) assert.ok(VIEWS[name]().includes('ยังไม่ทราบสภาพทะเลของพื้นที่'), name + '() says unknown');
});
check('go(): a green area with a calm forecast behaves as before', () => {
  set('ok', 'ok', 'green');
  const html = VIEWS.go();
  assert.equal(huge(html), NORMAL);
  assert.ok(html.includes('g g3') && !html.includes(UNKNOWN));
  assert.ok(VIEWS.sea().includes(NORMAL));
});
windStub = 35;
await loadWeekForecast();
check('go(): an unknown area with a dangerous forecast says do not go, and still says the area is unknown', () => {
  set('fallback');
  const html = VIEWS.go();
  assert.equal(huge(html), 'ไม่ควรออก');
  assert.ok(html.includes(UNKNOWN) && spoken(html).includes(UNKNOWN) && !html.includes('g g3'));
});

// The page with no API at all (what a public copy is until an https URL is committed). config.js reads the address bar
// once, so this runs in its own process.
const page = name => JSON.stringify(new URL('../../frontend/src/' + name, import.meta.url).href);
const noApi = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
  globalThis.location = { search: '' };
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.document = { getElementById: () => null, querySelector: () => null, documentElement: {} };
  globalThis.localStorage = { getItem: () => null, setItem: () => {} };
  globalThis.fetch = async url => ({ json: async () => ({ daily: String(url).includes('marine')
    ? { wave_height_max: Array(7).fill(0.3) } : { wind_speed_10m_max: Array(7).fill(10) } }) });
  const { VIEWS } = await import(${page('ui/views.js')});
  const { loadWeekForecast } = await import(${page('services/weather.js')});
  await loadWeekForecast();
  process.stdout.write(JSON.stringify({ go: VIEWS.go(), sea: VIEWS.sea() }));
`], { encoding: 'utf8' }));
check('no API: go() with a calm forecast is grey "unknown", with no cost cards and the same spoken words', () => {
  assert.ok(!noApi.go.includes(NORMAL), 'shows the normal word');
  assert.ok(!noApi.go.includes(GREEN), 'green');
  assert.ok(noApi.go.includes(UNKNOWN) && spoken(noApi.go).includes(UNKNOWN), 'the unknown words are missing');
  assert.ok(!noApi.go.includes('g g3'), 'cost/profit cards shown');
});
check('no API: sea() prints no normal word and no green, and says it is unknown', () => {
  assert.ok(!noApi.sea.includes(NORMAL), 'shows the normal word');
  assert.ok(!noApi.sea.includes(GREEN) && !noApi.sea.includes('net live'), 'green');
  assert.ok(noApi.sea.includes(UNKNOWN), 'the unknown words are missing');
});
console.log('sea-verdict check passed');
