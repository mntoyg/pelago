// Check of the sea rules and the forecast reader used by the Forge app:
//
//     node forge-app/tests/check-sea-rules.mjs
//
// - A forecast that is missing, not a number or impossible never reads as clear: it is "unknown".
// - With no known sea state for the area, a quiet forecast never reads "normal" (same rule as the web page).
// - The rule table is the web page's own: every level and forecast code gives the same word in both.
// - The forecast reader picks the planned day, refuses a day outside the forecast and bad coordinates.
//
// No network. Exits 1 on the first violation.
import assert from 'node:assert/strict';
import { codeFor, combineSea, verdictFor, THRESHOLDS } from '../src/sea-rules.js';
import { combineSea as webCombineSea } from '../../frontend/src/services/sea-verdict.js';
import { forecastUrls, readDay, isIsoDate, checkPoint } from '../src/forecast.js';

const fail = message => { console.error('FAIL ' + message); process.exit(1); };
function check(name, fn) { try { fn(); console.log('ok   ' + name); } catch (e) { fail(`${name}: ${e.message}`); } }

check('thresholds are the web page values (1.0 / 1.5 m, 20 / 30 km/h)', () => {
  assert.deepEqual(THRESHOLDS, { cautionWave: 1, stopWave: 1.5, cautionWind: 20, stopWind: 30 });
});

check('codeFor: stop at 1.5 m or 30 km/h, caution at 1.0 m or 20 km/h, otherwise ok', () => {
  assert.equal(codeFor(1.5, 5), 'stop');
  assert.equal(codeFor(0.5, 30), 'stop');
  assert.equal(codeFor(1.4999, 29.99), 'caution');
  assert.equal(codeFor(1.0, 5), 'caution');
  assert.equal(codeFor(0.2, 20), 'caution');
  assert.equal(codeFor(0.6, 28), 'caution');
  assert.equal(codeFor(0.99, 19.99), 'ok');
  assert.equal(codeFor(0, 0), 'ok');
});

check('codeFor: a missing or impossible number is "wait", never "ok" (the web page turned a gap into 0)', () => {
  for (const bad of [null, undefined, NaN, Infinity, -Infinity, '1.0', '', {}, [], true, -0.1]) {
    assert.equal(codeFor(bad, 5), 'wait', `wave ${String(bad)}`);
    assert.equal(codeFor(0.5, bad), 'wait', `wind ${String(bad)}`);
  }
  assert.equal(codeFor(), 'wait');
});

check('verdictFor with no known sea state: a bad forecast says so, a quiet one is "unknown", never "normal"', () => {
  assert.equal(verdictFor(2, 10).word, 'stop');
  assert.equal(verdictFor(0.6, 28).word, 'caution');
  assert.equal(verdictFor(0.3, 8).word, 'unknown');
  assert.equal(verdictFor(null, null).word, 'unknown');
  assert.notEqual(verdictFor(0.1, 1).word, 'normal');
});

check('verdictFor gives a reason that matches the word', () => {
  assert.equal(verdictFor(2, 10).reason, 'forecast_stop');
  assert.equal(verdictFor(0.6, 28).reason, 'forecast_caution');
  assert.equal(verdictFor(0.3, 8).reason, 'forecast_quiet_area_unknown');
  assert.equal(verdictFor(undefined, 8).reason, 'forecast_missing');
});

check('verdictFor with a known green sea state can say "normal"; red or yellow limit it', () => {
  assert.equal(verdictFor(0.3, 8, 'green').word, 'normal');
  assert.equal(verdictFor(0.3, 8, 'yellow').word, 'caution');
  assert.equal(verdictFor(0.3, 8, 'red').word, 'stop');
  assert.equal(verdictFor(2, 8, 'green').word, 'stop');
  assert.equal(verdictFor(null, 8, 'green').word, 'wait');
});

check('combineSea equals the web page for every level and forecast code', () => {
  const levels = ['green', 'yellow', 'red', 'unknown', undefined, null, 'purple', '', 7];
  const codes = ['ok', 'normal', 'caution', 'stop', 'wait', undefined, null, 'bogus'];
  for (const level of levels) for (const code of codes) {
    assert.equal(combineSea(level, code), webCombineSea(level, code), `${String(level)} + ${String(code)}`);
  }
});

check('isIsoDate accepts only real calendar dates', () => {
  for (const good of ['2026-12-22', '2028-02-29']) assert.equal(isIsoDate(good), true, good);
  for (const bad of ['2026-02-30', '2026-13-01', '2026-1-1', '22/12/2026', '', null, undefined, 20261222, '2026-12-22T00:00', '2026-12-22 ']) {
    assert.equal(isIsoDate(bad), false, String(bad));
  }
});

check('checkPoint accepts a coordinate pair and refuses everything else', () => {
  assert.deepEqual(checkPoint(12.31, 100.92), { lat: 12.31, lon: 100.92 });
  assert.deepEqual(checkPoint('12.31', '100.92'), { lat: 12.31, lon: 100.92 });
  for (const [lat, lon] of [[91, 0], [-91, 0], [0, 181], [0, -181], [NaN, 1], [1, Infinity], [null, 1], ['', 1], ['abc', 1], [undefined, undefined]]) {
    assert.equal(checkPoint(lat, lon), null, `${String(lat)},${String(lon)}`);
  }
});

check('forecastUrls builds the two Open-Meteo requests for the point and nothing else', () => {
  const { marine, wind } = forecastUrls(12.31, 100.92);
  const m = new URL(marine), w = new URL(wind);
  assert.equal(m.host, 'marine-api.open-meteo.com');
  assert.equal(w.host, 'api.open-meteo.com');
  assert.equal(m.searchParams.get('daily'), 'wave_height_max');
  assert.equal(w.searchParams.get('daily'), 'wind_speed_10m_max');
  for (const u of [m, w]) {
    assert.equal(u.searchParams.get('latitude'), '12.31');
    assert.equal(u.searchParams.get('longitude'), '100.92');
    assert.equal(u.searchParams.get('timezone'), 'auto');
    assert.ok(Number(u.searchParams.get('forecast_days')) >= 7);
  }
  assert.throws(() => forecastUrls(200, 0));
});

check('readDay picks the planned day from both answers', () => {
  const marine = { daily: { time: ['2026-12-21', '2026-12-22', '2026-12-23'], wave_height_max: [0.4, 0.62, 1.7] } };
  const wind = { daily: { time: ['2026-12-21', '2026-12-22', '2026-12-23'], wind_speed_10m_max: [10, 28.4, 33] } };
  assert.deepEqual(readDay(marine, wind, '2026-12-22'), { ok: true, date: '2026-12-22', wave: 0.62, wind: 28.4 });
  assert.deepEqual(readDay(marine, wind, '2026-12-23'), { ok: true, date: '2026-12-23', wave: 1.7, wind: 33 });
});

check('readDay: a day outside the forecast, a gap or a broken answer is "not ok", never a number', () => {
  const marine = { daily: { time: ['2026-12-21', '2026-12-22'], wave_height_max: [0.4, null] } };
  const wind = { daily: { time: ['2026-12-21', '2026-12-22'], wind_speed_10m_max: [10, 12] } };
  assert.equal(readDay(marine, wind, '2027-01-30').ok, false);
  assert.equal(readDay(marine, wind, '2027-01-30').reason, 'day_not_in_forecast');
  assert.equal(readDay(marine, wind, '2026-12-22').ok, false);                 // wave is null
  assert.equal(readDay(marine, wind, '2026-12-22').reason, 'value_missing');
  for (const broken of [null, undefined, {}, { daily: null }, { daily: { time: 'x' } }, 'text', 7]) {
    assert.equal(readDay(broken, wind, '2026-12-21').ok, false);
    assert.equal(readDay(marine, broken, '2026-12-21').ok, false);
  }
  assert.equal(readDay(marine, wind, 'not-a-date').ok, false);
  assert.equal(readDay(marine, wind, 'not-a-date').reason, 'bad_date');
});

check('readDay: the two answers must use the same days', () => {
  const marine = { daily: { time: ['2026-12-21', '2026-12-22'], wave_height_max: [0.4, 0.5] } };
  const wind = { daily: { time: ['2026-12-20', '2026-12-21'], wind_speed_10m_max: [10, 12] } };
  assert.equal(readDay(marine, wind, '2026-12-21').ok, false);
  assert.equal(readDay(marine, wind, '2026-12-21').reason, 'days_differ');
});

console.log('Sea rules check passed');
