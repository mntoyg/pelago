// Check that the data-health screen never calls a feed "live" that nothing has tested:
//
//     node tests/frontend/check-admin-status.mjs
//
// The chlorophyll row is a NASA map image. The page makes no request for it, so the screen must not show it as live
// or give it a date; it says that it is a map image and that its status is not checked.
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
globalThis.location = { search: '', hostname: '127.0.0.1' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
globalThis.document = { querySelector: element, getElementById: id => element('#' + id), createElement: fake, documentElement: {} };
globalThis.devicePixelRatio = 1;
globalThis.innerWidth = 375;
globalThis.fetch = async () => ({ ok: false, json: async () => ({}) });

const root = '../../frontend/src/';
const { setLang } = await import(root + 'ui/i18n.js');
const { VIEWS } = await import(root + 'ui/views.js');
const { sourceStatus } = await import(root + 'services/source-status.js');

const fail = message => { console.error('FAIL ' + message); process.exit(1); };
function check(name, fn) { try { fn(); console.log('ok   ' + name); } catch (e) { fail(`${name}: ${e.message}`); } }

const WORDS = {
  th: { title: 'แผนที่คลอโรฟิลล์', note: 'ภาพบนแผนที่ ยังไม่ได้ตรวจสถานะ' },
  en: { title: 'Chlorophyll map', note: 'Map image. Its status is not checked.' },
};
const cards = html => html.split('<div class="card pd health">').slice(1);
const chlCard = (html, lg) => {
  const found = cards(html).filter(card => card.includes(`<h3>${WORDS[lg].title}</h3>`));
  assert.equal(found.length, 1, `${lg}: expected one chlorophyll card, found ${found.length}`);
  return found[0];
};

for (const state of [1, 0, -1]) {
  Object.assign(sourceStatus, { sst: state, wx: state });
  for (const lg of ['th', 'en']) {
    setLang(lg);
    const html = VIEWS.admin();
    check(`${lg} (feeds ${state === 1 ? 'up' : state === 0 ? 'waiting' : 'down'}): the chlorophyll card is not shown as live and has no date`, () => {
      const card = chlCard(html, lg);
      assert.ok(!card.includes('net live'), 'the chlorophyll card is marked live without any request behind it');
      assert.ok(!/\d{4}-\d{2}-\d{2}/.test(card), 'the chlorophyll card carries a date that nothing measured');
      assert.ok(card.includes(WORDS[lg].note), `the card does not say "${WORDS[lg].note}"`);
    });
    check(`${lg} (feeds ${state === 1 ? 'up' : state === 0 ? 'waiting' : 'down'}): the other three cards still follow their own state`, () => {
      assert.equal(cards(html).length, 4, 'the screen must keep its four cards');
      const live = cards(html).filter(card => card.includes('net live')).length;
      assert.equal(live, state === 1 ? 1 : 0, `expected ${state === 1 ? 1 : 0} live card(s) (the point temperature only; the weather has no forecast in this stand-in), got ${live}`);
    });
  }
}
console.log('Admin status check passed');
