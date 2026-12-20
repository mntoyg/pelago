// Check that a frozen run is never worded as current: the local demo (?date=) and the deployed frozen day both count.
// No browser, no network. Exits 1 on the first violation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fail = message => { console.error('FAIL ' + message); process.exit(1); };
const read = name => readFileSync(new URL('../../frontend/src/' + name, import.meta.url), 'utf8');
try {
  globalThis.location = { search: '?api=http%3A%2F%2F127.0.0.1%3A8000&date=2026-11-30' };
  const config = await import('../../frontend/src/config.js');
  assert.equal(config.isFrozenRun(), true, 'a local run with ?date= is frozen');
  globalThis.location = { search: '?api=http%3A%2F%2F127.0.0.1%3A8000' };
  assert.equal(config.isFrozenRun(), false, 'a local run without a date is not frozen');
  globalThis.location = { search: '' };
  assert.equal(config.isFrozenRun(), false, 'no API and no frozen day configured');
  console.log('ok   isFrozenRun covers the local demo date');

  // every place that says "latest" or "today's spots" asks first
  assert.ok(/dataDate && isFrozenRun\(\) \? S\(\)\.FROZEN_CHIP_NOTE : t\('date\.latest'\)/.test(read('ui/overview.js')), 'date chip');
  assert.ok(/isInAreaNode\(\) && isFrozenRun\(\) \? S\(\)\.FROZEN_SPOTS_LABEL/.test(read('ui/sidebar.js')), 'sidebar label');
  assert.ok(/marker\.spot\.api && isFrozenRun\(\) \? S\(\)\.FROZEN_CHIP_NOTE : t\('pop\.latest'\)/.test(read('ui/popup.js')), 'teaser tag');
  console.log('ok   date chip, sidebar label and teaser tag use it');
  console.log('frozen-wording check passed');
} catch (e) {
  fail(e.message);
}
