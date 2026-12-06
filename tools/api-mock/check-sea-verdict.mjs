// Check of the go / no-go verdict rule: it is never better than the area sea-state banner.
//
//     node tools/api-mock/check-sea-verdict.mjs
//
// No network, no framework. Covers every area level against every live code, and checks that the "go" screen in
// src/ui/views.js really calls the rule. Exits 1 on the first violation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { combineSea, areaLimits } from '../../frontend/src/services/sea-verdict.js';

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
check('no API area behaves as before: the live code alone', () => {
  assert.equal(combineSea(null, 'ok'), 'normal');
  assert.equal(combineSea(null, 'caution'), 'caution');
  assert.equal(combineSea(null, 'stop'), 'stop');
  assert.equal(combineSea(null, 'wait'), 'wait');
  assert.equal(combineSea(undefined, 'ok'), 'normal');
});
check('an unknown area level is treated as caution, never as normal', () => {
  assert.equal(combineSea('purple', 'ok'), 'caution');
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
console.log('sea-verdict check passed');
