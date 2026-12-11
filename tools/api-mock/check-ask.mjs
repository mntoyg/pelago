// Check of the question box in the AI panel (GET /v1/landings/ask): client verdicts and what reaches the screen.
//
//     node tools/api-mock/check-ask.mjs
//
// No browser, no network: fetch is a stub and the DOM is a small stand-in that THROWS if anything assigns innerHTML,
// so every string from the user or the server can only reach the screen as text. Bodies are ILLUSTRATIVE test data.
// Prints one line per case, exits 1 on the first violation.
import assert from 'node:assert/strict';

class Node {
  constructor(tag, text = '') { this.tagName = tag; this.children = []; this.attributes = {}; this.listeners = {}; this.own = text; this.value = ''; this.disabled = false; this.className = ''; }
  get textContent() { return this.own + this.children.map(c => (typeof c === 'string' ? c : c.textContent)).join(' '); }
  set textContent(v) { this.own = String(v); this.children = []; }
  set innerHTML(v) { throw new Error('innerHTML must not be used in the AI panel'); }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.own = ''; this.children = [...nodes]; }
  setAttribute(name, v) { this.attributes[name] = String(v); }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  showModal() {}
  close() { this.closed = true; }
  focus() {}
  all(match, found = []) {
    for (const c of this.children) if (c instanceof Node) { if (match(c)) found.push(c); c.all(match, found); }
    return found;
  }
}
const header = new Node('header'), head = new Node('head'), body = new Node('body');
let languageChanged = () => {};
globalThis.location = { search: '?api=http%3A%2F%2F127.0.0.1%3A8000' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
globalThis.MutationObserver = class { constructor(fn) { languageChanged = fn; } observe() {} };
globalThis.document = {
  querySelector: s => (s === 'header' ? header : new Node('div')), documentElement: {}, head, body,
  createElement: tag => new Node(tag), createTextNode: text => new Node('#text', text),
};
const shownViews = [];
globalThis.window = { show: v => shownViews.push(v) };

const calls = [];
let answerWith;
globalThis.fetch = async url => { calls.push(String(url)); return answerWith(String(url)); };
const reply = (status, json) => () => ({ status, json: async () => json });

const species = { name_th: 'หมึกกล้วย', tonnes_estimate: 377.3, tonnes_min: 250, tonnes_max: 665, price_baht_per_kg: 217.4, price_year: 2023 };
const base = (status, extra = {}) => ({ status, intent: null, understood: { province: null, month: null, species: null }, missing: [], answer: null, basis: 'x', limits: [], ...extra });
const TOP = base('ok', { intent: 'top_species', understood: { province: 'ชลบุรี', month: 12, species: null }, answer: { species: [species] } });
const PLACES = base('ok', { intent: 'species_places', understood: { province: null, month: null, species: 'หมึกกล้วย' }, answer: { places: [{ province: 'ระยอง', tonnes_estimate: 120.5, price_baht_per_kg: 210, price_year: 2023 }] } });
const PRICES = base('ok', { intent: 'species_price', understood: { province: 'ระยอง', month: null, species: 'หมึกกล้วย' }, answer: { prices: [{ province: 'ระยอง', price_baht_per_kg: 210, price_year: 2023 }] } });
const NEED = base('need_more', { intent: 'top_species', understood: { province: 'ชลบุรี', month: null, species: null }, missing: ['month'] });
const LOST = base('not_understood');
const OUT = base('out_of_scope');

const { askQuestion } = await import('../../frontend/src/services/landing-api.js');
const pass = message => console.log('ok   ' + message);

// ---- the client ----
for (const [name, status, json, kind] of [
  ['top species', 200, TOP, 'ok'], ['places', 200, PLACES, 'ok'], ['prices', 200, PRICES, 'ok'],
  ['need more', 200, NEED, 'need_more'], ['not understood', 200, LOST, 'not_understood'], ['out of scope', 200, OUT, 'out_of_scope'],
  ['bad q', 422, { code: 'validation_error', errors: [{ param: 'q' }] }, 'invalid'],
  ['no model', 503, { code: 'model_unavailable' }, 'unavailable'],
  ['an API without the route', 404, { code: 'not_found' }, 'unavailable'],
  ['rate limited', 429, { code: 'rate_limited' }, 'busy'],
  ['unknown status word', 200, base('maybe'), 'error'],
  ['ok without an answer', 200, base('ok', { intent: 'top_species' }), 'error'],
  ['answer does not match the intent', 200, { ...TOP, intent: 'species_price' }, 'error'],
  ['number sent as text', 200, { ...PRICES, answer: { prices: [{ province: 'ระยอง', price_baht_per_kg: '<img>', price_year: 2023 }] } }, 'error'],
  ['month out of range', 200, { ...NEED, understood: { province: null, month: 13, species: null } }, 'error'],
  ['body is not an object', 200, null, 'error'],
]) {
  answerWith = reply(status, json);
  assert.equal((await askQuestion('q')).kind, kind, name);
}
pass('every status and refusal maps to its kind; a body off the contract is an error');
answerWith = reply(200, LOST);
await askQuestion('a&q=b#&month=1');
assert.deepEqual([...new URL(calls.at(-1)).searchParams], [['q', 'a&q=b#&month=1']]);
answerWith = () => { throw new TypeError('network down'); };
assert.equal((await askQuestion('q')).kind, 'unavailable');
pass('the question cannot add parameters; a network failure is unavailable');

// ---- the panel ----
const { mountLandingAi } = await import('../../frontend/src/ui/landing-ai.js');
const { setLang } = await import('../../frontend/src/ui/i18n.js');
const language = code => { setLang(code); languageChanged(); };
language('th');
mountLandingAi();
const dialog = body.children.find(c => c.tagName === 'dialog');
const forms = () => dialog.all(c => c.tagName === 'form');
assert.equal(forms().length, 2, 'the question form and the old form');
const [askForm, oldForm] = forms();
const question = askForm.all(c => c.tagName === 'input')[0];
const askButton = () => askForm.all(c => c.tagName === 'button' && c.type === 'submit')[0];
const [province, month] = oldForm.all(c => c.tagName === 'input');
const examples = () => dialog.all(c => c.tagName === 'button' && c.className === 'lai-example');
const output = () => dialog.all(c => c.className === 'lai-answer')[0];
const submit = async text => { if (text !== undefined) question.value = text; await askForm.listeners.submit({ preventDefault() {} }); };
const THAI = /[฀-๿]/;

assert.equal(question.maxLength, 200);
assert.equal(question.type, 'text', 'one text field: Enter submits its form');
assert.equal(examples().length, 3);
assert.ok(dialog.all(() => true).indexOf(askForm) < dialog.all(() => true).indexOf(oldForm), 'the question box is above the old form');
pass('one question field with three examples above the old form');

answerWith = reply(200, TOP);
await submit('ชลบุรี เดือนธันวาคม');
let text = output().textContent;
for (const part of ['ชลบุรี', 'ธันวาคม', 'หมึกกล้วย', '377.3', 'ตัน', '217.4', 'บาท', '2566']) assert.ok(text.includes(part), `top species: ${part} in ${text}`);
answerWith = reply(200, PLACES);
await submit('x');
text = output().textContent;
for (const part of ['หมึกกล้วย', 'ระยอง', '120.5', 'ตัน', '210', '2566']) assert.ok(text.includes(part), `places: ${part}`);
answerWith = reply(200, PRICES);
await submit('x');
text = output().textContent;
for (const part of ['หมึกกล้วย', 'ระยอง', '210', 'บาท', '2566']) assert.ok(text.includes(part), `prices: ${part}`);
pass('Thai answers show what was understood, units and the data year');

province.value = ''; month.value = '';
answerWith = reply(200, NEED);
await submit('ชลบุรีมีปลาอะไร');
assert.equal(province.value, 'ชลบุรี');
assert.equal(month.value, '');
assert.ok(output().textContent.includes('เดือน'), 'says what to add');
answerWith = reply(200, LOST);
await submit('zzz');
assert.ok(output().textContent.includes('ตัวอย่าง'), 'points at the examples');
answerWith = reply(200, OUT);
await submit('พรุ่งนี้ฝนตกไหม');
const goButton = output().all(c => c.tagName === 'button')[0];
assert.ok(goButton, 'out of scope offers the go / no-go screen');
goButton.listeners.click();
assert.deepEqual(shownViews, ['go']);
assert.equal(dialog.closed, true);
pass('need_more fills the known field, not_understood points at examples, out_of_scope opens the go screen');

answerWith = () => { throw new TypeError('network down'); };
await submit('คำถามเดิม');
assert.equal(question.value, 'คำถามเดิม', 'typed text stays after an error');
assert.equal(askButton().disabled, false);
const before = calls.length;
await submit('   ');
assert.equal(calls.length, before, 'an empty question is not sent');
pass('an error keeps the typed text; an empty question is not sent');

let release;
answerWith = () => new Promise(done => { release = () => done(reply(200, LOST)()); });
question.value = 'หนึ่ง';
const first = submit();
const second = submit();
assert.equal(calls.length, before + 1, 'a second Enter while waiting sends nothing');
assert.equal(askButton().disabled, true);
release();
await Promise.all([first, second]);
assert.equal(calls.length, before + 1, 'a second Enter while waiting sends nothing');
assert.equal(askButton().disabled, false);
pass('no double submit');

answerWith = reply(200, LOST);
const sent = calls.length;
await examples()[0].listeners.click();
assert.equal(calls.length, sent + 1);
assert.equal(new URL(calls.at(-1)).searchParams.get('q'), question.value);
assert.ok(question.value.length > 0);
pass('tapping an example fills the field and asks');

const hostile = '<img src=x onerror="window.__xss=1">';
answerWith = reply(200, { ...PLACES, understood: { province: null, month: null, species: hostile }, answer: { places: [{ province: hostile, tonnes_estimate: 1, price_baht_per_kg: 1, price_year: 2023 }] } });
await submit(hostile);
assert.ok(output().textContent.includes(hostile), 'server text is shown as text');
assert.equal(output().all(c => c.tagName === 'img').length, 0);
pass('hostile text stays text');

// The real route (backend/API_CONTRACT.md 13.1): an asked province with nothing landed, and an empty price list.
const NONE_THERE = { ...PLACES, understood: { province: 'ตราด', month: 12, species: 'หมึกกล้วย' }, answer: { places: [] } };
const NO_PRICE = { ...PRICES, understood: { province: null, month: null, species: 'หมึกกล้วย' }, answer: { prices: [] } };
answerWith = reply(200, NONE_THERE);
await submit('x');
text = output().textContent;
assert.ok(text.includes('ไม่มีหมึกกล้วยขึ้นท่าที่จังหวัดตราด'), `says the species is not landed there: ${text}`);
answerWith = reply(200, NO_PRICE);
await submit('x');
assert.ok(output().textContent.includes('ไม่มีข้อมูลราคาของหมึกกล้วย'), output().textContent);
pass('an empty places or price list says what is missing');

for (const json of [TOP, PLACES, PRICES, NONE_THERE, NO_PRICE, NEED, LOST, OUT]) {
  answerWith = reply(200, json);
  await submit('x');
  assert.ok(output().textContent.includes('ไม่ใช่จุดจับปลา'), `${json.status} ${json.intent}: the landed-not-fished limit is shown`);
}
pass('every reply says the provinces are where seafood was landed, not where to fish');

// The route asks for a month with "which province": every example must carry what its intent needs.
assert.ok(examples()[1].textContent.includes('ธันวาคม'), examples()[1].textContent);

language('en');
assert.ok(examples()[1].textContent.includes('December'), examples()[1].textContent);
answerWith = reply(200, NONE_THERE);
await submit('x');
assert.ok(output().textContent.includes('Squid is not among the landings for Trat'), output().textContent);
assert.ok(output().textContent.includes('not where the fish were caught'), 'EN limit');
assert.ok(!THAI.test(dialog.textContent), 'EN: no Thai');
for (const [json, parts] of [[TOP, ['Chonburi', 'December', '377.3', 'tonnes', '2023']], [PLACES, ['Rayong', 'tonnes']], [PRICES, ['Rayong', 'baht']], [NEED, ['Month']], [LOST, ['example']], [OUT, ['landed']]]) {
  answerWith = reply(200, json);
  await submit('x');
  text = dialog.textContent;
  for (const part of parts) assert.ok(text.toLowerCase().includes(part.toLowerCase()), `EN ${json.status} ${json.intent}: ${part} in ${output().textContent}`);
  assert.ok(!THAI.test(text), `EN ${json.status} ${json.intent}: Thai left: ${text}`);
}
answerWith = reply(200, { ...PRICES, understood: { province: 'จังหวัดใหม่', month: null, species: 'ปลาใหม่' }, answer: { prices: [{ province: 'จังหวัดใหม่', price_baht_per_kg: 1, price_year: 2023 }] } });
await submit('x');
assert.ok(!THAI.test(dialog.textContent), 'a name without an English twin is not shown in Thai');
pass('English mode shows English names and no Thai at all');
console.log('ask check passed');
