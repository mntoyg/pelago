// The sea rules of the Pelago web page, for the Forge app. Pure functions, no network, no Forge code.
//
// The numbers are the web page's own (frontend/src/ui/views.js seaCode) and are PROTOTYPE values, not a safety standard:
// a wave of 1.5 m or wind of 30 km/h reads "stop", 1.0 m or 20 km/h reads "caution". One rule is stricter than the page:
// a missing or impossible number is "wait", never 0 (the page turned a gap into 0).
//
// combineSea() is a copy of frontend/src/services/sea-verdict.js and forge-app/tests/check-sea-rules.mjs fails when the two
// differ: an area whose sea state is not known can never read "normal", whatever the forecast says.

export const THRESHOLDS = { cautionWave: 1, stopWave: 1.5, cautionWind: 20, stopWind: 30 };

const RANK = { normal: 1, caution: 2, stop: 3 };
const AREA = { green: 'normal', yellow: 'caution', red: 'stop' };
const LIVE = { ok: 'normal', normal: 'normal', caution: 'caution', stop: 'stop' };

const usable = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;

// 'stop' | 'caution' | 'ok' from one day's highest wave (m) and highest wind (km/h); 'wait' when either is not a usable number.
export function codeFor(wave, wind) {
  if (!usable(wave) || !usable(wind)) return 'wait';
  if (wave >= THRESHOLDS.stopWave || wind >= THRESHOLDS.stopWind) return 'stop';
  if (wave >= THRESHOLDS.cautionWave || wind >= THRESHOLDS.cautionWind) return 'caution';
  return 'ok';
}

// level: 'green' | 'yellow' | 'red' (a known sea state of the area) or anything else for "not known".
// liveCode: what codeFor() returned. Returns 'stop' | 'caution' | 'normal' | 'wait' | 'unknown'.
export function combineSea(level, liveCode) {
  const live = LIVE[liveCode] || null;
  const area = Object.hasOwn(AREA, level) ? AREA[level] : null;
  if (!area) return live === 'caution' || live === 'stop' ? live : 'unknown';
  if (!live) return area === 'normal' ? 'wait' : area;
  return RANK[area] >= RANK[live] ? area : live;
}

// The verdict and the reason code for one day. The app never knows the sea state of an area, so `level` is normally left out
// and a quiet forecast reads "unknown", not "normal".
export function verdictFor(wave, wind, level = 'unknown') {
  const code = codeFor(wave, wind);
  const word = combineSea(level, code);
  let reason;
  if (word === 'stop') reason = code === 'stop' ? 'forecast_stop' : 'area_stop';
  else if (word === 'caution') reason = code === 'caution' ? 'forecast_caution' : 'area_caution';
  else if (word === 'normal') reason = 'forecast_and_area_normal';
  else if (word === 'unknown' && code === 'ok') reason = 'forecast_quiet_area_unknown';
  else reason = 'forecast_missing';
  return { word, reason };
}
