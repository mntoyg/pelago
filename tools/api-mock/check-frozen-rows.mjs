// Check that a frozen run never calls the backend area's points "live", and never tags a coast "latest":
//
//     node tools/api-mock/check-frozen-rows.mjs
//
// No network, no browser: a minimal stand-in DOM records what the modules write. Exits 1 on the first violation.
// Reference points of other coasts DO use a live temperature, so their rows keep saying so.
import assert from 'node:assert/strict';

const elements = new Map();
const fake = () => ({
  innerHTML: '', textContent: '', hidden: false, style: {}, dataset: {},
  classList: { toggle() {}, add() {}, remove() {} }, addEventListener() {}, setAttribute() {}, focus() {},
  getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }),
  getBoundingClientRect: () => ({ width: 360, height: 351, left: 0, top: 0 }),
});
const element = selector => { if (!elements.has(selector)) elements.set(selector, fake()); return elements.get(selector); };
const FROZEN = '?api=http%3A%2F%2F127.0.0.1%3A8010&date=2026-11-30';
const LIVE = '?api=http%3A%2F%2F127.0.0.1%3A8010';
globalThis.location = { search: FROZEN, hostname: '127.0.0.1' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
globalThis.document = { querySelector: element, getElementById: id => element('#' + id), createElement: fake, documentElement: {} };
globalThis.devicePixelRatio = 1;
globalThis.innerWidth = 1366;
globalThis.fetch = async () => ({ ok: false, json: async () => ({}) });

const root = '../../frontend/src/';
const { COUNTRIES } = await import(root + 'data/spots.js');
const { selection, runtime } = await import(root + 'state.js');
const { areaSpots } = await import(root + 'services/area-spots.js');
const { setLang } = await import(root + 'ui/i18n.js');
const popup = await import(root + 'ui/popup.js');
const { renderSelection } = await import(root + 'ui/sidebar.js');

const fail = message => { console.error('FAIL ' + message); process.exit(1); };
function check(name, fn) { try { fn(); console.log('ok   ' + name); } catch (e) { fail(`${name}: ${e.message}`); } }

// In the 'ok' state every spot of the area is the backend's.
for (const spot of COUNTRIES.th.provinces[0].spots) {
  spot.api = { legalStatus: 'incomplete', confidence: 'low', confidenceReasons: [], ageDays: { sst: 1, chl: null } };
  spot.signal = { sst: 29.8, sstT: '2026-11-29T09:00', depth: 25, chl: null, moon: { ill: 0.5, ph: 0.5, age: 15 } };
}
const area = COUNTRIES.th.provinces[0].spots[0];
const reference = COUNTRIES.th.provinces[1].spots[0];
reference.signal = { sst: 30.4, sstT: '2026-12-11T05:00', depth: 25, chl: null, moon: { ill: 0.5, ph: 0.5, age: 15 } };
Object.assign(areaSpots, { state: 'ok', status: 'ok', seaState: { level: 'red', reasonCode: 'wind_danger' }, generatedAt: '2026-11-30T21:14:05Z' });

function side(province, search) {
  globalThis.location = { search, hostname: '127.0.0.1' };
  Object.assign(selection, { country: 'th', province, spot: null });
  runtime.focus = null;
  renderSelection();
  const html = element('#side').innerHTML;
  const rows = html.slice(html.indexOf('id="map-list"'), html.indexOf('</nav>'));
  const rest = html.slice(html.indexOf('</nav>'));
  return { rows: rows.replace(/<details[\s\S]*?<\/details>/, ''), rest };
}
function teaser(province, search) {
  globalThis.location = { search, hostname: '127.0.0.1' };
  const spot = province === 0 ? area : reference;
  Object.assign(selection, { country: 'th', province: null, spot: null });
  runtime.focus = { spot, countryKey: 'th', provinceIndex: province, spotIndex: 0 };
  popup.renderPopup();
  return element('#pop').innerHTML;
}
const WORDS = { th: { live: /สด/, past: 'ข้อมูลย้อนหลัง', latest: 'ข้อมูลล่าสุด' }, en: { live: /\blive\b/i, past: /past data/i, latest: '>Latest<' } };
const has = (html, word) => (word instanceof RegExp ? word.test(html) : html.includes(word));

check('frozen run: the area rows, the layer label and the note say past data, never live', () => {
  for (const lg of ['th', 'en']) {
    setLang(lg);
    const { rows, rest } = side(0, FROZEN);
    assert.ok(has(rows, WORDS[lg].past), `${lg} row: ${rows.slice(0, 300)}`);
    assert.ok(!has(rows, WORDS[lg].live), `${lg} row says live`);
    assert.ok(has(rest, WORDS[lg].past), `${lg} note`);
    assert.ok(!has(rest, WORDS[lg].live), `${lg} layer or note says live: ${rest}`);
  }
  setLang('th');
});
check('without a frozen date the area still says live', () => {
  const { rows, rest } = side(0, LIVE);
  assert.ok(WORDS.th.live.test(rows) && WORDS.th.live.test(rest));
});
check('another coast on a frozen run keeps live: its temperature really is live', () => {
  const { rows } = side(1, FROZEN);
  assert.ok(WORDS.th.live.test(rows), rows.slice(0, 300));
});
check('a coast card is never tagged "latest" on a frozen run', () => {
  for (const lg of ['th', 'en']) {
    setLang(lg);
    for (const province of [0, 1]) assert.ok(!has(teaser(province, FROZEN), WORDS[lg].latest), `${lg} province ${province}`);
    assert.ok(has(teaser(0, FROZEN), WORDS[lg].past), `${lg} the frozen area card says past data`);
    assert.ok(!has(teaser(1, FROZEN).split('<h3>')[0], WORDS[lg].past), `${lg} a reference coast is not called past data`);
    assert.ok(has(teaser(1, LIVE), WORDS[lg].latest), `${lg} live run keeps "latest"`);
  }
  setLang('th');
});
console.log('frozen-rows check passed');
