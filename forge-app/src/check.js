// The sea check: one point, one day. Everything the resolver does except talking to Jira, with the fetch function passed in so it
// can be tested with a stub. A failure is always a named reason, never a number and never a clear verdict.
import { checkPoint, forecastUrls, isIsoDate, readDay } from './forecast.js';
import { verdictFor } from './sea-rules.js';

async function getJson(url, fetchImpl) {
  const response = await fetchImpl(url, { headers: { Accept: 'application/json' } });
  if (!response || !response.ok) throw new Error('source answered with an error');
  return response.json();
}

// { ok: true, point, day, verdict } or { ok: false, reason }.
export async function checkSea(input, fetchImpl) {
  const { lat, lon, date } = input || {};
  const point = checkPoint(lat, lon);
  if (!point) return { ok: false, reason: 'bad_point' };
  if (!isIsoDate(date)) return { ok: false, reason: 'bad_date' };
  const urls = forecastUrls(point.lat, point.lon);
  let marine, wind;
  try {
    [marine, wind] = await Promise.all([getJson(urls.marine, fetchImpl), getJson(urls.wind, fetchImpl)]);
  } catch (error) {
    return { ok: false, reason: 'source_unavailable' };
  }
  const day = readDay(marine, wind, date);
  if (!day.ok) return { ok: false, reason: day.reason };
  return { ok: true, point, day, verdict: verdictFor(day.wave, day.wind) };
}
