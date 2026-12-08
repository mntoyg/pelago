// The go / no-go verdict may never be better than the sea-state of the area, and an area whose sea state is not known
// can never read as "normal". That includes a page with no API at all. Pure functions, no DOM.
//
// level:    'green' | 'yellow' | 'red' (the backend's answer), or 'unknown' (no answer, or no API to ask).
// liveCode: the code made from today's general forecast: 'ok' | 'caution' | 'stop', or 'wait' while it is missing.
// Returns 'stop' | 'caution' | 'normal' | 'wait' | 'unknown'. Any level that is not recognised counts as 'unknown'.
const RANK = { normal: 1, caution: 2, stop: 3 };
const AREA = { green: 'normal', yellow: 'caution', red: 'stop' };
const LIVE = { ok: 'normal', normal: 'normal', caution: 'caution', stop: 'stop' };

export function combineSea(level, liveCode) {
  const live = LIVE[liveCode] || null;
  const area = Object.hasOwn(AREA, level) ? AREA[level] : null;
  // Unknown area: today's forecast may only make the answer worse, never reassure.
  if (!area) return live === 'caution' || live === 'stop' ? live : 'unknown';
  if (!live) return area === 'normal' ? 'wait' : area;
  return RANK[area] >= RANK[live] ? area : live;
}

// True when the area banner (caution or stop) is what limits the verdict, so the reason line must name the area first.
export function areaLimits(level, liveCode) {
  const area = Object.hasOwn(AREA, level) ? AREA[level] : null;
  return area != null && area !== 'normal' && combineSea(level, liveCode) === area;
}

// The level for the state of the area loader (services/area-spots.js). `state` alone is not enough to know whether an
// API exists: before the first request it is still 'demo'. A sea state is only believed in a current 'ok' answer, and
// spots withheld because the sea is red are red.
export function areaLevel({ apiConfigured, state, status, seaState }) {
  if (!apiConfigured) return 'unknown';
  if (state === 'ok' && seaState && Object.hasOwn(AREA, seaState.level)) return seaState.level;
  if (state === 'empty' && status === 'withheld_sea_red') return 'red';
  return 'unknown';
}
