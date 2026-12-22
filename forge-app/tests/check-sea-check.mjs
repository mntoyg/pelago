// Check of the sea check itself (everything the Forge resolver does except talking to Jira):
//
//     node forge-app/tests/check-sea-check.mjs
//
// - checkSea() asks Open-Meteo for the point, reads the planned day and gives a verdict; every failure is a named reason and
//   never a number or a clear verdict.
// - It refuses a bad point or date before any request is made, and only ever calls the two Open-Meteo hosts.
// - The texts say "prototype, not a safety decision" and name the data source; a quiet forecast is never called a clearance.
// - The preset places are real coordinates.
//
// No network (fetch is a stub). Exits 1 on the first violation.
import assert from 'node:assert/strict';
import { checkSea } from '../src/check.js';
import { describe, commentLines, cleanLabel, REASON_TEXT } from '../src/messages.js';
import { PLACES } from '../src/places.js';
import { checkPoint, coordinateProblem, planDay } from '../src/forecast.js';

const fail = message => { console.error('FAIL ' + message); process.exit(1); };
async function check(name, fn) { try { await fn(); console.log('ok   ' + name); } catch (e) { fail(`${name}: ${e.message}`); } }

const DAYS = ['2026-12-21', '2026-12-22', '2026-12-23'];
const answers = (wave, wind) => ({
  'marine-api.open-meteo.com': { daily: { time: DAYS, wave_height_max: wave } },
  'api.open-meteo.com': { daily: { time: DAYS, wind_speed_10m_max: wind } },
});
function stub(wave, wind, calls = []) {
  const table = answers(wave, wind);
  return async url => {
    const host = new URL(url).host;
    calls.push(host);
    return { ok: true, status: 200, json: async () => table[host] };
  };
}

await check('a quiet day is "unknown", not a clearance, and carries the numbers', async () => {
  const calls = [];
  const result = await checkSea({ lat: 12.31, lon: 100.92, date: '2026-12-22' }, stub([0.3, 0.4, 0.5], [8, 9, 10], calls));
  assert.equal(result.ok, true);
  assert.deepEqual(result.day, { ok: true, date: '2026-12-22', wave: 0.4, wind: 9 });
  assert.deepEqual(result.verdict, { word: 'unknown', reason: 'forecast_quiet_area_unknown' });
  assert.deepEqual(calls.sort(), ['api.open-meteo.com', 'marine-api.open-meteo.com']);
});

await check('stop and caution days', async () => {
  const wave = [0.3, 1.6, 0.6], wind = [8, 12, 28];
  assert.equal((await checkSea({ lat: 12.31, lon: 100.92, date: '2026-12-22' }, stub(wave, wind))).verdict.word, 'stop');
  assert.equal((await checkSea({ lat: 12.31, lon: 100.92, date: '2026-12-23' }, stub(wave, wind))).verdict.word, 'caution');
});

await check('a bad point or date is refused before any request', async () => {
  let called = 0;
  const counting = async () => { called += 1; throw new Error('must not be called'); };
  assert.deepEqual(await checkSea({ lat: 99, lon: 0, date: '2026-12-22' }, counting), { ok: false, reason: 'bad_point' });
  assert.deepEqual(await checkSea({ lat: 'x', lon: 0, date: '2026-12-22' }, counting), { ok: false, reason: 'bad_point' });
  assert.deepEqual(await checkSea({ lat: 1, lon: 1, date: '2026-02-30' }, counting), { ok: false, reason: 'bad_date' });
  assert.deepEqual(await checkSea({}, counting), { ok: false, reason: 'bad_point' });
  assert.deepEqual(await checkSea(undefined, counting), { ok: false, reason: 'bad_point' });
  assert.equal(called, 0);
});

await check('a failing source is "source_unavailable": HTTP error, thrown error, answer that is not JSON', async () => {
  const point = { lat: 12.31, lon: 100.92, date: '2026-12-22' };
  const http500 = async () => ({ ok: false, status: 500, json: async () => ({}) });
  const thrown = async () => { throw new Error('network'); };
  const notJson = async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('x'); } });
  for (const fetchImpl of [http500, thrown, notJson]) {
    assert.deepEqual(await checkSea(point, fetchImpl), { ok: false, reason: 'source_unavailable' });
  }
});

await check('a day outside the forecast, a gap and a broken answer are named reasons', async () => {
  const point = { lat: 12.31, lon: 100.92 };
  assert.equal((await checkSea({ ...point, date: '2027-02-01' }, stub([1, 1, 1], [1, 1, 1]))).reason, 'day_not_in_forecast');
  assert.equal((await checkSea({ ...point, date: '2026-12-22' }, stub([1, null, 1], [1, 1, 1]))).reason, 'value_missing');
  const empty = async () => ({ ok: true, status: 200, json: async () => ({}) });
  assert.equal((await checkSea({ ...point, date: '2026-12-22' }, empty)).reason, 'bad_answer');
});

await check('describe(): one word, one tone, no "normal", a reason text for every code', async () => {
  const stop = describe(await checkSea({ lat: 1, lon: 1, date: '2026-12-22' }, stub([0, 1.6, 0], [0, 0, 0])));
  const caution = describe(await checkSea({ lat: 1, lon: 1, date: '2026-12-21' }, stub([1.2, 0, 0], [0, 0, 0])));
  const quiet = describe(await checkSea({ lat: 1, lon: 1, date: '2026-12-23' }, stub([0, 0, 0.1], [0, 0, 5])));
  const failed = describe({ ok: false, reason: 'source_unavailable' });
  assert.equal(stop.tone, 'stop');
  assert.equal(caution.tone, 'caution');
  assert.equal(quiet.tone, 'unknown');
  assert.equal(failed.tone, 'unknown');
  assert.match(quiet.detail, /not a clearance/i);
  for (const d of [stop, caution, quiet, failed]) {
    assert.ok(d.headline && d.detail, JSON.stringify(d));
    assert.ok(!/\bnormal\b|\bsafe\b|all clear/i.test(d.headline + ' ' + d.detail.replace(/not safe|unsafe|not a clearance/gi, '')), 'reassuring wording: ' + d.detail);
  }
  for (const code of ['forecast_stop', 'forecast_caution', 'forecast_quiet_area_unknown', 'forecast_missing', 'bad_point', 'bad_date',
    'source_unavailable', 'bad_answer', 'days_differ', 'day_not_in_forecast', 'value_missing']) {
    assert.ok(typeof REASON_TEXT[code] === 'string' && REASON_TEXT[code].length > 10, 'no text for ' + code);
  }
});

await check('the comment states the numbers, the prototype warning and the data source', async () => {
  const result = await checkSea({ lat: 12.42, lon: 100.98, date: '2026-12-22' }, stub([0.3, 1.6, 0.5], [8, 12, 10]));
  const text = commentLines(result, 'Chonburi').join('\n');
  assert.match(text, /Chonburi/);
  assert.match(text, /2026-12-22/);
  assert.match(text, /1\.6 m/);
  assert.match(text, /12 km\/h/);
  assert.match(text, /prototype/i);
  assert.match(text, /not .*safety decision/i);
  assert.match(text, /Open-Meteo/);
  const failed = commentLines({ ok: false, reason: 'day_not_in_forecast' }, 'Chonburi').join('\n');
  assert.ok(!/\d+(\.\d+)? (m|km\/h)\b/.test(failed), 'numbers in a failed check');
  assert.match(failed, /prototype/i);
});

await check('cleanLabel keeps one short line of text', () => {
  assert.equal(cleanLabel('  Chonburi \n coast  '), 'Chonburi coast');
  assert.equal(cleanLabel('x'.repeat(300)).length, 80);
  assert.equal(cleanLabel(null), '');
  assert.equal(cleanLabel({ a: 1 }), '');
  assert.equal(cleanLabel('a\u0000b\u202Ec'), 'abc');
});

await check('PLACES: unique ids and real coordinates, Thai coasts from the web page data', () => {
  assert.ok(PLACES.length >= 10);
  assert.equal(new Set(PLACES.map(p => p.id)).size, PLACES.length);
  for (const place of PLACES) {
    assert.ok(place.name && checkPoint(place.lat, place.lon), place.id);
  }
});

await check('planDay: the due date is the day only when the forecast covers it, otherwise today and a reason', () => {
  assert.deepEqual(planDay('2026-12-23', '2026-12-21'), { date: '2026-12-23', source: 'due_date' });
  assert.deepEqual(planDay('2026-12-21', '2026-12-21'), { date: '2026-12-21', source: 'due_date' });
  assert.deepEqual(planDay('2026-12-27', '2026-12-21'), { date: '2026-12-27', source: 'due_date' });        // today + 6 is the last day
  assert.deepEqual(planDay('2026-12-28', '2026-12-21'), { date: '2026-12-21', source: 'due_date_outside', due: '2026-12-28' });
  assert.deepEqual(planDay('2025-08-14', '2026-12-21'), { date: '2026-12-21', source: 'due_date_outside', due: '2025-08-14' });
  assert.deepEqual(planDay(null, '2026-12-21'), { date: '2026-12-21', source: 'none' });
  assert.deepEqual(planDay('not a date', '2026-12-21'), { date: '2026-12-21', source: 'none' });
  assert.deepEqual(planDay('2027-01-02', '2026-12-30'), { date: '2027-01-02', source: 'due_date' });        // across the new year
  assert.deepEqual(planDay('2026-12-23', 'bad'), { date: null, source: 'none' });
});

await check('describe(): a short label that fits a lozenge, and wind is shown with the decimal that decided the verdict', async () => {
  const ok = await checkSea({ lat: 1, lon: 1, date: '2026-12-22' }, stub([0, 0.7, 0], [0, 29.6, 0]));
  assert.equal(ok.verdict.word, 'caution');
  for (const result of [ok, await checkSea({ lat: 1, lon: 1, date: '2026-12-22' }, stub([0, 1.6, 0], [0, 5, 0])),
    await checkSea({ lat: 1, lon: 1, date: '2026-12-21' }, stub([0.1, 0, 0], [3, 0, 0])), { ok: false, reason: 'source_unavailable' }]) {
    const label = describe(result).label;
    assert.ok(label && label.length <= 24, `label "${label}" is too long for a lozenge`);
  }
  assert.equal(describe(ok).label, 'Caution');
  assert.match(commentLines(ok, 'Chonburi').join('\n'), /29\.6 km\/h/, 'the comment rounds 29.6 up to 30 beside a caution verdict');
});

await check('coordinateProblem(): a short visible reason for every typed coordinate the check would refuse, nothing for a valid one', () => {
  // Valid, including the four limits: no message.
  for (const [lat, lon] of [['12.42', '100.98'], [12.42, 100.98], ['90', '180'], ['-90', '-180'], [' 12.31 ', ' 100.92 '], ['0', '0']]) {
    assert.equal(coordinateProblem(lat, lon), null, `valid ${lat}, ${lon}`);
  }
  // Out of range: the message names the field and the limits.
  assert.match(coordinateProblem('999', '100'), /^Latitude must be between -90 and 90\.$/);
  assert.match(coordinateProblem('-91', '100'), /^Latitude must be between -90 and 90\.$/);
  assert.match(coordinateProblem('12', '181'), /^Longitude must be between -180 and 180\.$/);
  assert.match(coordinateProblem('12', '-180.5'), /^Longitude must be between -180 and 180\.$/);
  assert.match(coordinateProblem('90.0001', '0'), /Latitude must be between -90 and 90/);
  // Both wrong: both are named.
  assert.match(coordinateProblem('999', '999'), /Latitude must be between -90 and 90.*Longitude must be between -180 and 180/);
  // A gap in either field, or both: asked to type both, never read as 0.
  for (const [lat, lon] of [['', ''], ['12', ''], ['', '100'], ['  ', '100'], [undefined, undefined], [null, '100']]) {
    assert.equal(coordinateProblem(lat, lon), 'Type both latitude and longitude.', `gap ${JSON.stringify([lat, lon])}`);
  }
  // Not a number: text, NaN, Infinity, numbers too large to read, exponent form.
  for (const bad of ['abc', '1e999', '1e2', 'NaN', 'Infinity', '12,5', '--1', '12.', NaN, Infinity, -Infinity, {}, [], true]) {
    assert.match(coordinateProblem(bad, '100'), /^Latitude must be a number, for example 12\.31\.$/, `latitude ${String(bad)}`);
    assert.match(coordinateProblem('12', bad), /^Longitude must be a number, for example 100\.92\.$/, `longitude ${String(bad)}`);
  }
  // One rule set: a message exists exactly when checkPoint() refuses the point (no second copy of the rules).
  const samples = ['', ' ', '0', '-0', '12.5', '90', '-90', '90.1', '-90.1', '180', '-180', '180.1', '999', 'abc', 'NaN', '1e999', '1e2', '.5', '+5', 5, NaN, Infinity, null, undefined];
  for (const lat of samples) for (const lon of samples) {
    assert.equal(coordinateProblem(lat, lon) === null, checkPoint(lat, lon) !== null, `disagree on ${String(lat)}, ${String(lon)}`);
  }
  // The wording never reassures and never claims the sea is fine.
  for (const text of [coordinateProblem('999', '999'), coordinateProblem('', ''), coordinateProblem('abc', 'abc')]) {
    assert.ok(!/\bsafe\b|\bnormal\b|all clear/i.test(text), text);
  }
});

// The forecast days are the days of the POINT's own time zone (timezone=auto), the panel's "today" is the viewer's. A viewer whose date lags
// the point's (a judge in the Americas looking at a Thai coast) has a "today" that is not in the forecast.
function stubDays(days, wave, wind) {
  const table = {
    'marine-api.open-meteo.com': { daily: { time: days, wave_height_max: wave } },
    'api.open-meteo.com': { daily: { time: days, wind_speed_10m_max: wind } },
  };
  return async url => ({ ok: true, status: 200, json: async () => table[new URL(url).host] });
}

await check('a day outside the forecast names the days the point has, and the text says so', async () => {
  const ahead = stubDays(['2026-12-23', '2026-12-24', '2026-12-25'], [0.2, 0.3, 0.4], [5, 6, 7]);
  const point = { lat: 12.31, lon: 100.92 };
  const early = await checkSea({ ...point, date: '2026-12-22' }, ahead);   // the viewer's "today", one day before the point's first day
  assert.deepEqual(early, { ok: false, reason: 'day_not_in_forecast', first: '2026-12-23', last: '2026-12-25' });
  const late = await checkSea({ ...point, date: '2026-12-30' }, ahead);
  assert.deepEqual([late.reason, late.first, late.last], ['day_not_in_forecast', '2026-12-23', '2026-12-25']);
  const text = describe(early).detail;
  assert.match(text, /2026-12-23 to 2026-12-25/);
  assert.match(text, /time zone|local time/i, 'it must say the days are the point\'s own days');
  assert.match(commentLines(early, 'Chonburi', '2026-12-22').join('\n'), /2026-12-23 to 2026-12-25/);
  // Without a range (older answers) the plain sentence stays.
  assert.equal(describe({ ok: false, reason: 'day_not_in_forecast' }).detail, REASON_TEXT.day_not_in_forecast);
  // A day inside the range is read as before.
  assert.equal((await checkSea({ ...point, date: '2026-12-24' }, ahead)).ok, true);
});

await check('a gap at a point on land says that the point may be on land, and is still never a number', async () => {
  const land = await checkSea({ lat: 13.75, lon: 100.5, date: '2026-12-22' }, stub([null, null, null], [5, 6, 7]));
  assert.deepEqual(land, { ok: false, reason: 'value_missing' });
  assert.match(describe(land).detail, /on land/i);
  assert.ok(!/\bsafe\b|\bnormal\b|all clear/i.test(describe(land).detail));
});

await check('one failed attempt (rate limit or server error) is retried once; two failures stay "source_unavailable"', async () => {
  const point = { lat: 12.31, lon: 100.92, date: '2026-12-22' };
  const table = answers([0.3, 0.4, 0.5], [8, 9, 10]);
  const seen = {};
  const flaky = async url => {
    const host = new URL(url).host;
    seen[host] = (seen[host] || 0) + 1;
    if (seen[host] === 1) return { ok: false, status: 429, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => table[host] };
  };
  const recovered = await checkSea(point, flaky, { retryDelayMs: 0 });
  assert.equal(recovered.ok, true);
  assert.deepEqual(seen, { 'marine-api.open-meteo.com': 2, 'api.open-meteo.com': 2 });
  let attempts = 0;
  const down = async () => { attempts += 1; return { ok: false, status: 503, json: async () => ({}) }; };
  assert.deepEqual(await checkSea(point, down, { retryDelayMs: 0 }), { ok: false, reason: 'source_unavailable' });
  assert.equal(attempts, 4, 'two hosts, two attempts each, never more');
});

console.log('Sea check passed');
