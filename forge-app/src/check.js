// The sea check: one point, one day. Everything the resolver does except talking to Jira, with the fetch function passed in so it
// can be tested with a stub. A failure is always a named reason, never a number and never a clear verdict.
import { checkPoint, forecastUrls, isIsoDate, readDay } from './forecast.js';
import { verdictFor } from './sea-rules.js';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// One retry after a short wait: the free service answers 429 or 5xx now and then, and Forge's servers share their addresses with other apps.
async function getJson(url, fetchImpl, retryDelayMs, retries = 1) {
  try {
    const response = await fetchImpl(url, { headers: { Accept: 'application/json' } });
    if (!response || !response.ok) throw new Error('source answered with an error');
    return await response.json();
  } catch (error) {
    if (retries <= 0) throw error;
    await sleep(retryDelayMs);
    return getJson(url, fetchImpl, retryDelayMs, retries - 1);
  }
}

// { ok: true, point, day, verdict } or { ok: false, reason } (a day outside the forecast also says which days the point has).
export async function checkSea(input, fetchImpl, { retryDelayMs = 600 } = {}) {
  const { lat, lon, date } = input || {};
  const point = checkPoint(lat, lon);
  if (!point) return { ok: false, reason: 'bad_point' };
  if (!isIsoDate(date)) return { ok: false, reason: 'bad_date' };
  const urls = forecastUrls(point.lat, point.lon);
  // Wait for both, so that one host failing never leaves the other request running after the answer.
  const settled = await Promise.allSettled([getJson(urls.marine, fetchImpl, retryDelayMs), getJson(urls.wind, fetchImpl, retryDelayMs)]);
  if (settled.some(item => item.status === 'rejected')) return { ok: false, reason: 'source_unavailable' };
  const [marine, wind] = settled.map(item => item.value);
  const day = readDay(marine, wind, date);
  if (!day.ok) return day.first ? { ok: false, reason: day.reason, first: day.first, last: day.last } : { ok: false, reason: day.reason };
  return { ok: true, point, day, verdict: verdictFor(day.wave, day.wind) };
}
