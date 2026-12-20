// Check of the map screen when the API cannot be reached (decision D9 shows the in-browser sample spots then): the
// sample must never look like a result. The area's sea state is unknown, and the map panel and the spot card say so
// before any spot or score:
//
//     node tests/frontend/check-api-down.mjs
//
// No network, no browser: a minimal stand-in DOM records what the modules write. Exits 1 on the first violation.
import assert from 'node:assert/strict';

const elements = new Map();
const fake = () => ({
  innerHTML: '', textContent: '', hidden: false, style: {}, dataset: {},
  classList: { toggle() {}, add() {}, remove() {} }, addEventListener() {}, setAttribute() {}, focus() {},
  getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }),
  getBoundingClientRect: () => ({ width: 360, height: 351, left: 0, top: 0 }),
});
const element = selector => { if (!elements.has(selector)) elements.set(selector, fake()); return elements.get(selector); };
const FROZEN_LOCAL = '?api=http%3A%2F%2F127.0.0.1%3A8010&date=2026-11-30';
globalThis.location = { search: FROZEN_LOCAL, hostname: '127.0.0.1' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
globalThis.document = { querySelector: element, getElementById: id => element('#' + id), createElement: fake, documentElement: {} };
globalThis.devicePixelRatio = 1;
globalThis.innerWidth = 360;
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

const WORDS = {
  th: { unknown: 'ยังไม่ทราบสภาพทะเลของพื้นที่', sample: 'ตัวอย่าง ไม่ได้กรอง ไม่ใช่คำแนะนำ', frozenList: 'จุดจากข้อมูลวันที่หยุดไว้' },
  en: { unknown: 'The sea state of the area is unknown', sample: 'Sample, unfiltered, not advice', frozenList: 'Points from the frozen data date' },
};
const spotOf = province => {
  const spot = COUNTRIES.th.provinces[province].spots[0];
  spot.signal = { sst: 30.4, sstT: '2026-12-11T05:00', depth: 25, chl: null };
  return spot;
};
const set = (state, status = null, seaState = null) => Object.assign(areaSpots, { state, status, seaState, reason: null, generatedAt: null });
function render(province, { card = true } = {}) {
  Object.assign(selection, { country: 'th', province, spot: card ? 0 : null });
  runtime.focus = null;
  runtime.cardClosed = false;
  element('#side').innerHTML = '';
  element('#pop').innerHTML = '';
  if (card) { const spot = spotOf(province); runtime.focus = { spot, countryKey: 'th', provinceIndex: province, spotIndex: 0 }; }
  renderSelection();
  return { side: element('#side').innerHTML, card: element('#pop').innerHTML };
}
// The text must sit in an alert box (not a small note) that comes before `marker`.
function boxBefore(html, words, marker, where) {
  const at = html.indexOf(words), limit = html.indexOf(marker);
  assert.ok(at >= 0, `${where}: "${words}" is missing`);
  assert.ok(limit >= 0 && at < limit, `${where}: "${words}" must come before ${marker}`);
  assert.match(html.slice(0, at), /<div class="alert[^"]*"[^>]*><b>[^<]*$/, `${where}: "${words}" is not the title of an alert box`);
}

check('API unreachable: the map panel says the sea is unknown and the points are a sample, above the list', () => {
  for (const lg of ['th', 'en']) {
    setLang(lg);
    set('fallback');
    const { side } = render(0);
    boxBefore(side, WORDS[lg].unknown, 'id="map-list"', `${lg} sidebar`);
    boxBefore(side, WORDS[lg].sample, 'id="map-list"', `${lg} sidebar`);
    assert.ok(!side.includes(WORDS[lg].frozenList), `${lg}: sample points are not "from the frozen data date"`);
  }
  setLang('th');
});
check('API unreachable: the spot card says both before the score', () => {
  for (const lg of ['th', 'en']) {
    setLang(lg);
    set('fallback');
    const { card } = render(0);
    boxBefore(card, WORDS[lg].unknown, 'class="score"', `${lg} card`);
    boxBefore(card, WORDS[lg].sample, 'class="score"', `${lg} card`);
  }
  setLang('th');
});
check('no usable answer (error, empty) also says unknown; a red withholding stays red', () => {
  set('error');
  assert.ok(render(0, { card: false }).side.includes(WORDS.th.unknown), 'error');
  set('empty', 'no_run');
  assert.ok(render(0, { card: false }).side.includes(WORDS.th.unknown), 'empty');
  set('empty', 'withheld_sea_red');
  const { side } = render(0, { card: false });
  assert.match(side, /class="alert red"/);
  assert.ok(!side.includes(WORDS.th.unknown) && !side.includes(WORDS.th.sample), 'red is not "unknown" or a sample');
});
check('no API configured: the area is unknown on the map too, without the sample banner', () => {
  globalThis.location = { search: '', hostname: '127.0.0.1' };
  set('demo');
  const { side, card } = render(0);
  boxBefore(side, WORDS.th.unknown, 'id="map-list"', 'sidebar');
  boxBefore(card, WORDS.th.unknown, 'class="score"', 'card');
  assert.ok(!side.includes(`<b>${WORDS.th.sample}`), 'no "API down" banner when there is no API');
  globalThis.location = { search: FROZEN_LOCAL, hostname: '127.0.0.1' };
});
check('a normal answer is unchanged: its sea box, no "unknown", no sample', () => {
  set('ok', 'ok', { level: 'red', reasonCode: 'wind_danger' });
  const { side, card } = render(0);
  for (const html of [side, card]) {
    assert.ok(!html.includes(WORDS.th.unknown) && !html.includes(WORDS.th.sample));
  }
  assert.match(side, /class="alert red"/);
  assert.ok(side.includes(WORDS.th.frozenList), 'the frozen list label stays on a real frozen answer');
});
// Another province has no backend data at all: its sea is unknown (check-area-scope.mjs), and it is never the area's
// sample.
check('another province says unknown, without the sample banner', () => {
  set('fallback');
  const { side, card } = render(1);
  for (const html of [side, card]) assert.ok(html.includes(WORDS.th.unknown) && !html.includes(WORDS.th.sample));
});
console.log('api-down check passed');
