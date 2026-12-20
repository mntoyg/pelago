// Which spots the Chonburi area shows: the backend's, or (only after a network error / 5xx) the in-browser demo.
// Owns the area's state and applies results to the spot tree. Rules: decision D9 in TASK.md.
import { API_AREA_NODE } from '../config.js';
import { COUNTRIES, setProvinceSpots } from '../data/spots.js';
import { selection, runtime } from '../state.js';
import { fetchAreaSpots, isApiConfigured } from './api.js';

// state:
//   'demo'     no API configured: today's browser-only behaviour, nothing changes
//   'loading'  waiting for the API: the area shows no spots yet (never the demo spots)
//   'ok'       the API's recommended spots are shown
//   'empty'    the API answered 200 with nothing to recommend; `status` says why (no demo, no fallback)
//   'error'    the API answered, but not usably (4xx, malformed 200): no recommendation, no demo
//   'fallback' network error or 5xx: the demo spots are shown, labelled "demo, not filtered, not a recommendation"
export const areaSpots = { state: 'demo', status: null, reason: null, generatedAt: null, seaState: null, dataDate: null };

let requestSeq = 0;   // a slower, older response must not overwrite a newer one

const isAreaNode = (countryKey, provinceIndex) => countryKey === API_AREA_NODE.country && provinceIndex === API_AREA_NODE.province;

// True while the user is looking at the API's area (the country level shows it as one of its provinces).
export const isInAreaNode = () => selection.country === API_AREA_NODE.country && selection.province === API_AREA_NODE.province;

// True when the user has selected a place that is not the backend's area: another country, or another province. The
// country of the area with no province chosen is not "another place".
export const isElsewhere = () => !!selection.country && !(selection.country === API_AREA_NODE.country
  && (selection.province == null || selection.province === API_AREA_NODE.province));

// True for any spot or province of the backend's area, whichever data it currently shows.
export const isAreaMarker = marker => isAreaNode(marker.countryKey, marker.provinceIndex);

// True for a demo spot that is shown because the API was unreachable (these need the "demo" label).
export const isFallbackMarker = marker => areaSpots.state === 'fallback' && isAreaNode(marker.countryKey, marker.provinceIndex);

function apply(spots) {
  setProvinceSpots(API_AREA_NODE.country, API_AREA_NODE.province, spots);
  // The selection or popup focus may point at a spot that no longer exists.
  const count = COUNTRIES[API_AREA_NODE.country].provinces[API_AREA_NODE.province].spots.length;
  if (isInAreaNode() && selection.spot != null && selection.spot >= count) selection.spot = null;
  if (runtime.focus && isAreaNode(runtime.focus.countryKey, runtime.focus.provinceIndex)) runtime.focus = null;
}

// Starts loading. With no API configured this does nothing. Call once before the first render, then again to refresh.
// `onChange` is called after every state change so the UI can re-render.
export async function loadAreaSpots(onChange) {
  if (!isApiConfigured()) return;
  const mine = ++requestSeq;
  if (areaSpots.state === 'demo') {   // first load: hide the demo spots until the API has answered
    areaSpots.state = 'loading';
    apply([]);
    onChange();
  }
  const result = await fetchAreaSpots();
  if (mine !== requestSeq) return;
  areaSpots.reason = result.reason || null;
  areaSpots.status = result.status || null;
  areaSpots.generatedAt = result.generatedAt || null;
  areaSpots.seaState = result.seaState || null;
  areaSpots.dataDate = result.kind === 'ok' ? result.dataDate || null : null;   // only a normal (ok) answer dates the screen
  if (result.kind === 'ok') {
    areaSpots.state = 'ok';
    apply(result.spots);
  } else if (result.kind === 'unavailable') {
    areaSpots.state = 'fallback';
    apply(COUNTRIES[API_AREA_NODE.country].provinces[API_AREA_NODE.province].demoSpots);
  } else {
    areaSpots.state = result.kind;   // 'empty' or 'error'
    apply([]);
  }
  onChange();
}
