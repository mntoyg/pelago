// Check that what a person types is handled as data, never as markup or as a nonsense number:
//
//     node tests/frontend/check-user-input.mjs
//
// - Text saved by the price and pin screens (the pier, the pin name) is shown as text: no tag typed there becomes an
//   element, in Thai or English.
// - The four fuel boxes never hold a negative number or an enormous one, so the budget cannot be negative or infinite.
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
const store = {};
globalThis.location = { search: '', hostname: '127.0.0.1' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.localStorage = { getItem: key => (key in store ? store[key] : null), setItem: (key, value) => { store[key] = value; } };
globalThis.document = { querySelector: element, getElementById: id => element('#' + id), createElement: fake, documentElement: {} };
globalThis.devicePixelRatio = 1;
globalThis.innerWidth = 375;
globalThis.fetch = async () => ({ ok: false, json: async () => ({}) });

const root = '../../frontend/src/';
const { setLang } = await import(root + 'ui/i18n.js');
const views = await import(root + 'ui/views.js');
const { VIEWS, fuelInputs, renderFuelResult } = views;

const fail = message => { console.error('FAIL ' + message); process.exit(1); };
function check(name, fn) { try { fn(); console.log('ok   ' + name); } catch (e) { fail(`${name}: ${e.message}`); } }

// ---- typed text is text
const PAYLOADS = {
  pr: [['<i id="x1">a</i>', 50, '<img src=x onerror=alert(1)>', '<b>d</b>']],
  pins: [['<script>alert(1)</script>', '<u>1</u>', '"><svg onload=1>', "'><iframe>"]],
};
const TAGS = ['<i id="x1">', '<img', '<b>d</b>', '<script', '<u>', '<svg', '<iframe'];
for (const lg of ['th', 'en']) {
  setLang(lg);
  for (const [screen, key] of [['price', 'pr'], ['pins', 'pins']]) {
    check(`${lg} ${screen}: a tag typed by the person is not turned into an element`, () => {
      store[key] = JSON.stringify(PAYLOADS[key]);
      const html = VIEWS[screen]();
      for (const tag of TAGS) assert.ok(!html.includes(tag), `the page contains ${tag} that was typed as text`);
    });
  }
}
check('th price and pins: ordinary text is shown as it was typed', () => {
  setLang('th');
  store.pr = JSON.stringify([['ปลาทู', 45, 'ท่าเรือบางเสร่ & ตลาด', '20 ธ.ค.']]);
  store.pins = JSON.stringify([['จุดของฉัน', '12.42000', '100.98000', '20 ธ.ค.']]);
  const price = VIEWS.price(), pins = VIEWS.pins();
  assert.ok(price.includes('ท่าเรือบางเสร่ &amp; ตลาด') && price.includes('45'), 'the pier text or the price is missing');
  assert.ok(pins.includes('จุดของฉัน') && pins.includes('12.42000, 100.98000'), 'the pin name or its position is missing');
});
check('broken stored data does not throw', () => {
  store.pr = '{"not":"a list"}';
  store.pins = '[[null, {"a":1}, [], 7]]';
  VIEWS.price(); VIEWS.pins();
});

// ---- fuel boxes
function type(value, which = 0) {
  const html = VIEWS.fuel();
  const handlers = [...html.matchAll(/<input type=number[^>]*oninput="([^"]+)"/g)].map(m => m[1]);
  assert.equal(handlers.length, 4, 'the fuel screen must have four number boxes');
  const scope = { M: fuelInputs, fu: renderFuelResult, setFuel: views.setFuel };
  new Function(...Object.keys(scope), handlers[which]).call({ value }, ...Object.values(scope));
  return element('#fr').innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
}
const reset = () => Object.assign(fuelInputs, { km: 80, rate: 0.35, price: 30, res: 20 });
setLang('th');
check('a normal distance still gives the budget (100 km: 1,260 baht with the 20% reserve)', () => {
  reset();
  const text = type('100');
  assert.equal(fuelInputs.km, 100);
  assert.ok(text.includes('1,260'), text);
});
for (const [which, name, key] of [[0, 'distance', 'km'], [1, 'litres per km', 'rate'], [2, 'price per litre', 'price'], [3, 'reserve', 'res']]) {
  check(`${name}: a negative number becomes 0, never a negative budget`, () => {
    reset();
    const text = type('-50', which);
    assert.equal(fuelInputs[key], 0, `${key} kept ${fuelInputs[key]}`);
    assert.ok(!/-\d/.test(text), 'a minus sign is shown in the result: ' + text);
  });
  check(`${name}: an enormous number is capped and the result stays finite`, () => {
    reset();
    const text = type('1e308', which);
    assert.ok(Number.isFinite(fuelInputs[key]) && fuelInputs[key] <= 1e6, `${key} is ${fuelInputs[key]}`);
    assert.ok(!/∞|Infinity|NaN/.test(text), 'the result shows a non-number: ' + text);
  });
  check(`${name}: an empty box counts as 0`, () => {
    reset();
    type('', which);
    assert.equal(fuelInputs[key], 0);
  });
}
reset();
console.log('User input check passed');
