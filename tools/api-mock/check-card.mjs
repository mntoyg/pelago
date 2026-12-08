// Check of the spot card on a phone: it can be closed (a labelled button in Thai and English), stays closed until a spot
// is chosen again, and the red sea-state box still comes first:
//
//     node tools/api-mock/check-card.mjs
//
// No network, no browser: a minimal stand-in DOM records what the modules write. Exits 1 on the first violation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const elements = new Map();
const fake = () => ({
  innerHTML: '', textContent: '', hidden: false, style: {}, dataset: {},
  classList: { toggle() {}, add() {}, remove() {} }, addEventListener() {}, setAttribute() {}, focus() {},
  getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }),
  getBoundingClientRect: () => ({ width: 360, height: 351, left: 0, top: 0 }),
});
const element = selector => { if (!elements.has(selector)) elements.set(selector, fake()); return elements.get(selector); };
globalThis.location = { search: '?api=http%3A%2F%2F127.0.0.1%3A8010', hostname: '127.0.0.1' };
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
const { go } = await import(root + 'navigation.js');

const spot = COUNTRIES.th.provinces[0].spots[0];
spot.api = { legalStatus: 'incomplete', confidence: 'low', confidenceReasons: [], ageDays: { sst: 1, chl: null } };
spot.signal = { sst: 29.8, sstT: '2026-11-29T09:00', depth: 25, chl: null, moon: { ill: 0.5, ph: 0.5, age: 15 } };
Object.assign(areaSpots, { state: 'ok', status: 'ok', seaState: { level: 'red', reasonCode: 'wind_danger' }, generatedAt: '2026-11-30T21:14:05Z' });

const fail = message => { console.error('FAIL ' + message); process.exit(1); };
const pass = message => console.log('ok   ' + message);
function check(name, fn) { try { fn(); pass(name); } catch (e) { fail(`${name}: ${e.message}`); } }
const card = () => element('#pop');
const openCard = () => { Object.assign(selection, { country: 'th', province: 0, spot: 0 }); runtime.focus = { spot, countryKey: 'th', provinceIndex: 0, spotIndex: 0 }; popup.renderPopup(); };

check('the detail card has a close button with a Thai and an English label', () => {
  for (const [lg, label] of [['th', 'ปิดการ์ดจุด'], ['en', 'Close the spot card']]) {
    setLang(lg);
    openCard();
    assert.match(card().innerHTML, new RegExp(`<button type="button" class="card-close" aria-label="${label}" onclick="closeCard\\(\\)">`), lg);
  }
  setLang('th');
});
check('the red sea-state box comes before the spot in the card, and before the list in the sidebar', () => {
  openCard();
  const html = card().innerHTML, red = html.indexOf('alert red');
  assert.ok(red >= 0 && red < html.indexOf('class=tag') && red < html.indexOf('class="score"'), 'card order');
  renderSelection();
  const side = element('#side').innerHTML, box = side.indexOf('alert red');
  assert.ok(box >= 0 && box < side.indexOf('id="map-list"'), 'sidebar order');
});
check('a closed card stays closed through re-renders and opens again when a spot is chosen', () => {
  openCard();
  assert.equal(card().hidden, false);
  popup.closeCard();
  assert.equal(card().hidden, true, 'closeCard hides it');
  popup.renderPopup();
  assert.equal(card().hidden, true, 'a data refresh must not reopen it');
  go('th', 0, 0);
  assert.equal(card().hidden, false, 'choosing the spot again opens it');
});
check('main.js gives the inline handler its function', () => {
  const main = readFileSync(new URL(root + 'main.js', import.meta.url), 'utf8');
  assert.match(main, /import \{[^}]*\bcloseCard\b[^}]*\} from '\.\/ui\/popup\.js';/);
  assert.match(main, /Object\.assign\(window, \{[\s\S]*\bcloseCard\b[\s\S]*\}\);/);
});
const { goalForSelection } = await import(root + 'map/camera.js');
const { viewport } = await import(root + 'map/canvas.js');
check('on a phone the camera lifts the province and the spot above the card; desktop framing is unchanged', () => {
  Object.assign(viewport, { w: 360, h: 351 });
  for (const chosen of [null, 0]) {
    Object.assign(selection, { country: 'th', province: 0, spot: chosen });
    globalThis.innerWidth = 1366;
    const desktop = goalForSelection();
    globalThis.innerWidth = 360;
    const phone = goalForSelection();
    const lift = (desktop.la - phone.la) * phone.R * Math.PI / 180;
    assert.ok(Math.abs(lift - 0.2 * 351) < 0.5, `spot ${chosen}: lifted ${lift.toFixed(1)} px`);
    assert.equal(phone.lo, desktop.lo);
  }
  Object.assign(selection, { country: 'th', province: null, spot: null });
  globalThis.innerWidth = 360;
  const country = goalForSelection();
  globalThis.innerWidth = 1366;
  assert.deepEqual(country, goalForSelection(), 'the country view has no card to avoid');
});
check('main.js measures the map again whenever its box changes size (the phone sheet shrinks it after the first paint)', () => {
  const main = readFileSync(new URL(root + 'main.js', import.meta.url), 'utf8');
  assert.match(main, /new ResizeObserver\(resize\)\.observe\(\$\('#map'\)\);/);
});
console.log('card check passed');
