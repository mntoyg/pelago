// Check that the only backend area is never mistaken for the place the user selected:
//
//     node tools/api-mock/check-area-scope.mjs
//
// - A selected place without backend data says its sea state is unknown where its scored points appear (side panel
//   and spot card).
// - The go, route, sea and fuel screens name the area they are about, and say when that is not the selected place.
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
globalThis.location = { search: '?api=http%3A%2F%2F127.0.0.1%3A8010&date=2026-11-30', hostname: '127.0.0.1' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
globalThis.document = { querySelector: element, getElementById: id => element('#' + id), createElement: fake, documentElement: {} };
globalThis.devicePixelRatio = 1;
globalThis.innerWidth = 375;
globalThis.fetch = async () => ({ ok: false, json: async () => ({}) });

const root = '../../frontend/src/';
const { COUNTRIES } = await import(root + 'data/spots.js');
const { selection, runtime } = await import(root + 'state.js');
const { areaSpots } = await import(root + 'services/area-spots.js');
const { setLang, latin } = await import(root + 'ui/i18n.js');
const popup = await import(root + 'ui/popup.js');
const { renderSelection } = await import(root + 'ui/sidebar.js');
const { VIEWS } = await import(root + 'ui/views.js');

const fail = message => { console.error('FAIL ' + message); process.exit(1); };
function check(name, fn) { try { fn(); console.log('ok   ' + name); } catch (e) { fail(`${name}: ${e.message}`); } }

Object.assign(areaSpots, { state: 'ok', status: 'ok', seaState: { level: 'red', reasonCode: 'wind_danger' }, generatedAt: '2026-11-30T21:14:05Z' });
for (const [country, province] of [['th', 0], ['th', 1], ['vn', 0]]) {
  for (const spot of COUNTRIES[country].provinces[province].spots) {
    spot.signal = { sst: 29, sstT: '2026-12-14T07:00', depth: 25, chl: null, moon: { ill: 0.3, ph: 0.2, age: 5 } };
    if (country === 'th' && province === 0) spot.api = { legalStatus: 'incomplete', confidence: 'low', confidenceReasons: [], ageDays: { sst: 1, chl: null } };
  }
}

const WORDS = {
  th: { area: 'สัตหีบ ชลบุรี', unknown: 'ยังไม่ทราบสภาพทะเลของพื้นที่', notFor: place => `ไม่ใช่ของ${place}ที่คุณเลือก`, unknownThere: place => `ยังไม่ทราบสภาพทะเลของ${place}` },
  en: { area: 'Sattahip, Chonburi', unknown: 'The sea state of the area is unknown', notFor: place => `not for ${place}, the place you selected`, unknownThere: place => `The sea state of ${place} is unknown` },
};
const nameOf = (country, province) => {
  const c = COUNTRIES[country];
  // A province without an English name is shown as 'Coast N', the same words the side panel uses.
  return province == null ? latin(c.name, c.short) : latin(c.provinces[province].name, 'Coast ' + (province + 1));
};
const select = (country, province = null, spot = null) => { Object.assign(selection, { country, province, spot }); runtime.focus = null; runtime.cardClosed = false; };
const SCREENS = ['go', 'route', 'sea', 'fuel'];
const ELSEWHERE = [['vn', 0], ['vn', null], ['th', 1]];
const HERE = [[null, null], ['th', null], ['th', 0]];
const red = html => html.indexOf('class="alert red"');
const unknownBox = (html, lg) => new RegExp(`<div class="alert" role=status><b>${WORDS[lg].unknown}`).exec(html)?.index ?? -1;

check('every plan screen names Sattahip, Chonburi; with no other place selected that is all', () => {
  for (const lg of ['th', 'en']) {
    setLang(lg);
    for (const [country, province] of HERE) {
      select(country, province);
      for (const screen of SCREENS) {
        const html = VIEWS[screen](), where = `${lg} ${screen} ${country}/${province}`;
        assert.ok(html.includes(`class="area-scope"`) && html.includes(WORDS[lg].area), `${where}: area not named`);
        assert.ok(!html.includes(lg === 'th' ? 'ที่คุณเลือก' : 'you selected'), `${where}: says "not for" for the area itself`);
        assert.equal(unknownBox(html, lg), -1, `${where}: unknown box over the area's own answer`);
        assert.ok(red(html) >= 0, `${where}: the area's red banner is gone`);
      }
    }
  }
  setLang('th');
});
check('another place selected: every plan screen says the answer is not for it and its sea is unknown, before the banner', () => {
  for (const lg of ['th', 'en']) {
    setLang(lg);
    for (const [country, province] of ELSEWHERE) {
      select(country, province);
      for (const screen of SCREENS) {
        const html = VIEWS[screen](), where = `${lg} ${screen} ${country}/${province}`;
        const notFor = html.indexOf(WORDS[lg].notFor(nameOf(country, province)));
        assert.ok(notFor >= 0, `${where}: does not say it is not for ${nameOf(country, province)}`);
        assert.ok(html.includes(WORDS[lg].area), `${where}: area not named`);
        // Named, so it cannot be read as the area the screen is about.
        const box = html.indexOf(WORDS[lg].unknownThere(nameOf(country, province)), notFor);
        assert.ok(box >= 0 && notFor < red(html) && box < red(html), `${where}: must come before the red banner`);
        assert.ok(!/class="alert (green|ok)"/.test(html), `${where}: nothing green`);
      }
    }
  }
  setLang('th');
});
check('side panel of another place: the sea is unknown, above the list', () => {
  for (const lg of ['th', 'en']) {
    setLang(lg);
    for (const [country, province] of ELSEWHERE) {
      select(country, province);
      renderSelection();
      const html = element('#side').innerHTML, at = unknownBox(html, lg);
      assert.ok(at >= 0 && at < html.indexOf('id="map-list"'), `${lg} side ${country}/${province}`);
    }
    for (const [country, province] of HERE) {
      select(country, province);
      renderSelection();
      assert.equal(unknownBox(element('#side').innerHTML, lg), -1, `${lg} side ${country}/${province} must be unchanged`);
    }
  }
  setLang('th');
});
check('spot card of another place: the sea is unknown, before the score; the area card is unchanged', () => {
  for (const lg of ['th', 'en']) {
    setLang(lg);
    for (const [country, province] of [['vn', 0], ['th', 1], ['th', 0]]) {
      select(country, province, 0);
      runtime.focus = { spot: COUNTRIES[country].provinces[province].spots[0], countryKey: country, provinceIndex: province, spotIndex: 0 };
      popup.renderPopup();
      const html = element('#pop').innerHTML, at = unknownBox(html, lg);
      if (country === 'th' && province === 0) assert.equal(at, -1, `${lg}: the area card must be unchanged`);
      else assert.ok(at >= 0 && at < html.indexOf('class="score"'), `${lg} card ${country}/${province}`);
    }
  }
  setLang('th');
});
// The worst case: the backend area is green and today's forecast is calm. Another place must still show nothing
// normal or green.
const { loadWeekForecast } = await import(root + 'services/weather.js');
globalThis.fetch = async url => ({ ok: true, json: async () => ({ daily: String(url).includes('wave_height')
  ? { wave_height_max: Array(7).fill(0.2) } : { wind_speed_10m_max: Array(7).fill(9) } }) });
await loadWeekForecast();
areaSpots.seaState = { level: 'green', reasonCode: 'calm' };
const VERDICT = { th: { fair: 'ทะเลปกติ', unknown: 'ยังไม่ทราบ' }, en: { fair: 'Fair', unknown: 'Unknown' } };
const verdictWord = html => /<h2 class="huge" style="color:(#[0-9a-f]+)">([^<]+)<\/h2>/.exec(html);
const spoken = html => /data-t="([^"]*)"/.exec(html)[1];

check('the area itself, and no selection, keep the normal verdict on a calm green day', () => {
  for (const lg of ['th', 'en']) {
    setLang(lg);
    for (const [country, province] of HERE) {
      select(country, province);
      const html = VIEWS.go(), word = verdictWord(html);
      assert.equal(word[2], VERDICT[lg].fair, `${lg} ${country}/${province}`);
      assert.equal(word[1], '#7bf0c8', `${lg} ${country}/${province}: colour`);
      assert.ok(html.includes('class="alert green"'), `${lg} ${country}/${province}: the green area banner`);
    }
  }
  setLang('th');
});
check('another place on a calm green day: the verdict is a grey "unknown", spoken the same, with no costs', () => {
  for (const lg of ['th', 'en']) {
    setLang(lg);
    for (const [country, province] of ELSEWHERE) {
      select(country, province);
      const html = VIEWS.go(), word = verdictWord(html), where = `${lg} go ${country}/${province}`;
      const sentence = WORDS[lg].unknownThere(nameOf(country, province));
      assert.equal(word[2], VERDICT[lg].unknown, where);
      assert.equal(word[1], '#9fb4bc', `${where}: colour`);
      assert.match(html, new RegExp(`<p class="reason">${sentence}`), `${where}: reason line`);
      assert.ok(spoken(html).startsWith(VERDICT[lg].unknown) && spoken(html).includes(sentence), `${where}: spoken "${spoken(html)}"`);
      assert.ok(!spoken(html).includes(VERDICT[lg].fair), `${where}: speaks the area's verdict`);
      assert.ok(!html.includes('class="g g3"'), `${where}: trip costs under an unknown verdict`);
    }
  }
  setLang('th');
});
check('another place on a calm green day: no screen shows a green banner, a normal word or a green "live" mark', () => {
  for (const lg of ['th', 'en']) {
    setLang(lg);
    for (const [country, province] of ELSEWHERE) {
      select(country, province);
      for (const screen of SCREENS) {
        const html = VIEWS[screen](), where = `${lg} ${screen} ${country}/${province}`;
        assert.ok(!html.includes('class="alert green"'), `${where}: green banner`);
        assert.ok(!html.includes(VERDICT[lg].fair) && !html.includes('#7bf0c8'), `${where}: a normal word or green colour`);
        if (screen === 'sea') assert.ok(!html.includes('net live'), `${where}: green live mark`);
      }
    }
  }
  setLang('th');
});
console.log('area-scope check passed');
