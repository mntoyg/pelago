// Check that the page asks Open-Meteo only for the opened country, never for the whole catalog.
// No browser, no network: fetch is a stub that records the URLs. Exits 1 on the first violation.
import assert from 'node:assert/strict';

globalThis.location = { search: '' };
globalThis.matchMedia = () => ({ matches: false });
const asked = [];
globalThis.fetch = async url => { asked.push(String(url)); return { ok: false, status: 429, json: async () => ({}) }; };

const { pumpLiveSignals, liveProgress } = await import('../../frontend/src/services/marine-data.js');
const { ALL_SPOTS } = await import('../../frontend/src/data/spots.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fail = message => { console.error('FAIL ' + message); process.exit(1); };

try {
  pumpLiveSignals(() => {}, null);
  await sleep(300);
  assert.equal(asked.length, 0, `no country open, but ${asked.length} requests were made`);
  console.log('ok   no country open: no live requests');

  const singapore = ALL_SPOTS.filter(entry => entry.countryKey === 'sg');
  assert.ok(singapore.length > 0 && singapore.length < 20);
  await new Promise(done => pumpLiveSignals(batch => { if (!batch.length) done(); }, 'sg'));
  assert.equal(asked.length, singapore.length, `${asked.length} requests for ${singapore.length} spots`);
  for (const { spot } of singapore) assert.ok(asked.some(u => u.includes(`latitude=${spot.coord[1]}&longitude=${spot.coord[0]}`)), 'missing ' + spot.coord);
  assert.equal(liveProgress.total, singapore.length);
  console.log(`ok   one country open: ${asked.length} requests, only for its spots`);
  console.log('live-volume check passed');
  process.exit(0);
} catch (e) {
  fail(e.message);
}
