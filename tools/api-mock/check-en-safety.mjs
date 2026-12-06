// Check that every Thai safety and data string has an English twin with the same warnings:
//
//     node tools/api-mock/check-en-safety.mjs
//
// No network, no framework. The Thai text is the source of truth (src/ui/strings-th.js, the tables in src/ui/area-text.js,
// the labels in src/config.js). The English twins live in src/ui/strings-en.js. Fails when a Thai key has no English key,
// when an English string holds a Thai letter, or when an English warning lost its meaning (red = do not go, not advice,
// trial, legal data incomplete, frozen data is not today's). Exits 1 on the first violation.
import assert from 'node:assert/strict';

globalThis.matchMedia = () => ({ matches: false });
globalThis.location = { search: '' };
const TH = await import('../../frontend/src/ui/strings-th.js');
const EN = await import('../../frontend/src/ui/strings-en.js');
const AT = await import('../../frontend/src/ui/area-text.js');
const CFG = await import('../../frontend/src/config.js');
const { COUNTRIES } = await import('../../frontend/src/data/spots.js');

const THAI = /[฀-๿]/;
const fail = message => { console.error('FAIL ' + message); process.exit(1); };
const pass = message => console.log('ok   ' + message);
function check(name, fn) { try { fn(); pass(name); } catch (e) { fail(`${name}: ${e.message}`); } }

// Same shape: same keys, same array lengths, same types, recursively (functions are compared by name only).
function sameShape(a, b, where) {
  assert.equal(typeof a, typeof b, `${where}: type differs`);
  if (Array.isArray(a)) {
    assert.ok(Array.isArray(b), `${where}: not an array`);
    assert.equal(a.length, b.length, `${where}: length ${a.length} vs ${b.length}`);
    a.forEach((v, i) => sameShape(v, b[i], `${where}[${i}]`));
  } else if (a && typeof a === 'object') {
    assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort(), `${where}: keys differ`);
    for (const k of Object.keys(a)) sameShape(a[k], b[k], `${where}.${k}`);
  }
}
// Every string reachable in a value, as 'path: text'.
function strings(value, where, out = []) {
  if (typeof value === 'string') out.push([where, value]);
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, `${where}[${i}]`, out));
  else if (value && typeof value === 'object') for (const k of Object.keys(value)) strings(value[k], `${where}.${k}`, out);
  return out;
}

check('every export of strings-th.js has an English twin of the same shape', () => {
  const renamed = { CONFIDENCE_REASON_TH: 'CONFIDENCE_REASON' };   // the English twin has no _TH suffix
  for (const name of Object.keys(TH)) {
    const twin = renamed[name] || name;
    assert.ok(twin in EN, `strings-en.js has no ${twin}`);
    sameShape(TH[name], EN[twin], name);
  }
});
check('the twins of the area-text tables and the config labels have the same keys', () => {
  sameShape(AT.SEA_REASON_TH, EN.SEA_REASON, 'SEA_REASON');
  sameShape(AT.SEA_LEVEL_TH, EN.SEA_LEVEL, 'SEA_LEVEL');
  sameShape(AT.CONFIDENCE_TH, EN.CONFIDENCE, 'CONFIDENCE');
  sameShape(AT.NO_SPOTS_TEXT, EN.NO_SPOTS_TEXT, 'NO_SPOTS_TEXT');
  sameShape(TH.CONFIDENCE_REASON_TH, EN.CONFIDENCE_REASON, 'CONFIDENCE_REASON');
  assert.ok(THAI.test(CFG.LEGAL_INCOMPLETE_LABEL) && EN.LEGAL_INCOMPLETE_LABEL, 'LEGAL_INCOMPLETE_LABEL');
  assert.ok(THAI.test(CFG.DEMO_FALLBACK_LABEL) && EN.DEMO_FALLBACK_LABEL, 'DEMO_FALLBACK_LABEL');
  assert.ok(typeof EN.NO_SPOTS_DEFAULT === 'string' && EN.NO_SPOTS_DEFAULT && EN.SEA_REASON_DEFAULT, 'defaults');
});
check('no English string holds a Thai letter', () => {
  const bad = [];
  for (const name of Object.keys(EN)) {
    if (name === 'PROVINCE_EN' || name === 'SPECIES_EN') { Object.entries(EN[name]).forEach(([k, v]) => THAI.test(v) && bad.push(`${name}.${k}`)); continue; }
    if (typeof EN[name] === 'function') continue;
    strings(EN[name], name).forEach(([where, text]) => THAI.test(text) && bad.push(where));
  }
  assert.deepEqual(bad, []);
});
check('English text produced by the functions has no Thai letter either', () => {
  const sample = EN.whySentence({ sst: 29.8, depth: 25, moonIllumination: 0.7, sstAge: 1, chlAge: null, chlMissing: true, confidenceReasons: ['chl_missing', 'no_verified_catch_logs', 'unknown_code'] });
  assert.ok(!THAI.test(sample), sample);
  assert.ok(sample.includes('no chlorophyll data yet') && sample.includes('No verified catch logs'), sample);
  assert.ok(!sample.includes('unknown_code'), 'an unknown reason code must not be shown: ' + sample);
  const L = EN.LANDING_TEXT;
  const lines = [EN.frozenTitle('30 Nov 2026'), EN.NO_SPOTS_ERROR('x'), L.heading('Chonburi', L.months[11]), L.basis('2019–2023'), L.amount(1, 2, 3), L.price(9, 2023), L.measured(2023, 1, 2, 3), EN.SEA_STATE_LINE('Dangerous', 'x')];
  lines.forEach(line => assert.ok(!THAI.test(line), line));
});
check('the English red banner still says do not go, and the points are not advice', () => {
  assert.match(EN.SEA_BANNER.red[0], /dangerous/i);
  assert.match(EN.SEA_BANNER.red[0], /do not go out/i);
  for (const level of ['red', 'yellow', 'green']) assert.match(EN.SEA_BANNER[level][1], /not advice/i, level);
  assert.match(EN.SEA_BANNER.yellow[1], /official warnings/i);
  assert.match(EN.SEA_BANNER.green[1], /official warnings/i);
  assert.equal(EN.SEA_LEVEL.red, 'Dangerous');
});
check('the English trial and legal labels still say trial, incomplete, not checked, not for real use', () => {
  assert.match(EN.LEGAL_INCOMPLETE_LABEL, /trial/i);
  assert.match(EN.LEGAL_INCOMPLETE_LABEL, /legal data is incomplete/i);
  assert.match(EN.LEGAL_INCOMPLETE_LABEL, /not for real use/i);
  assert.match(EN.LEGAL_BANNER_DETAIL, /has not checked/i);
  assert.match(EN.LEGAL_BANNER_DETAIL, /not a signal to go out/i);
  assert.match(EN.DEMO_FALLBACK_LABEL, /not advice/i);
});
check('the English frozen-data notice still says it is not today and not a forecast', () => {
  assert.match(EN.frozenTitle('30 Nov 2026'), /not from today/i);
  assert.match(EN.FROZEN_DETAIL, /not today's forecast/i);
});
check('the English how-to-read panel keeps its four warnings', () => {
  const text = EN.HOW_TO_READ.items.join(' ');
  assert.match(text, /not the amount of fish/i);
  assert.match(text, /guarantee/i);
  assert.match(text, /not been checked against real catches/i);
  assert.match(text, /check the official warnings/i);
});
check('the English landing panel keeps its limits and invents no accuracy claim', () => {
  assert.match(EN.LANDING_TEXT.limits, /commercial fishing only/i);
  assert.match(EN.LANDING_TEXT.limits, /not a promise/i);
  assert.match(EN.LANDING_TEXT.basis('x'), /not a forecast/i);
});
check('every Thai catalog province has an English name, and none is invented twice', () => {
  const missing = [];
  for (const country of Object.values(COUNTRIES)) if (country.name === 'ประเทศไทย') country.provinces.forEach(p => { if (!(p.name in EN.PROVINCE_EN)) missing.push(p.name); });
  assert.deepEqual(missing, []);
  const values = Object.values(EN.PROVINCE_EN);
  assert.equal(new Set(values).size, values.length, 'two provinces share an English name');
});
console.log('en-safety check passed');
