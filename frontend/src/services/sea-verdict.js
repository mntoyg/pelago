// The go / no-go verdict may never be better than the sea-state banner of the area. Pure functions, no DOM.
//
// areaLevel: the backend area level 'green' | 'yellow' | 'red', or null when no API area is shown.
// liveCode:  the code made from today's general forecast: 'ok' | 'caution' | 'stop', or 'wait' while it is missing.
// Returns 'stop' | 'caution' | 'normal' | 'wait': the worse of the two. An unknown area level counts as 'caution'.
const RANK = { normal: 1, caution: 2, stop: 3 };
const AREA = { green: 'normal', yellow: 'caution', red: 'stop' };
const LIVE = { ok: 'normal', normal: 'normal', caution: 'caution', stop: 'stop' };

const areaVerdict = areaLevel => (areaLevel == null ? null : AREA[areaLevel] || 'caution');

export function combineSea(areaLevel, liveCode) {
  const area = areaVerdict(areaLevel);
  const live = LIVE[liveCode] || null;
  if (!area && !live) return 'wait';
  if (!area) return live;
  if (!live) return area === 'normal' ? 'wait' : area;
  return RANK[area] >= RANK[live] ? area : live;
}

// True when the area banner (caution or stop) is what limits the verdict, so the reason line must name the area first.
export function areaLimits(areaLevel, liveCode) {
  const area = areaVerdict(areaLevel);
  return area != null && area !== 'normal' && combineSea(areaLevel, liveCode) === area;
}
