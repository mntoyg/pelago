// Pelago backend API client: GET /v1/areas/{area_id}/spots (contract: backend/API_CONTRACT.md sections 4, 5, 8).
// Pure data access: no DOM. Returns a result object; area-spots.js decides what to show.
//
// Safety rules implemented here (decision D9):
//   - only a network failure (including timeout) or an HTTP 5xx is "unavailable", the one case where the caller may
//     use the in-browser demo path;
//   - a 200 NEVER means "unavailable", whatever its body: an empty or non-"ok" status is "no recommendation", and a
//     body that does not match the contract is "error" (no recommendation, no demo);
//   - any other HTTP status (3xx, 4xx) is "error", never the demo path.
import { API_BASE_URL, API_AREA_ID, API_BOAT_CLASS, API_TIMEOUT_MS, API_FIRST_WAIT_MS, localDemoDateFromAddressBar, isValidLocalDemoDate, frozenDate, usingDeployedApi } from '../config.js';

const STATUSES = ['ok', 'no_run', 'no_data', 'no_eligible_cells', 'withheld_sea_red', 'withheld_legal_incomplete'];
const CONFIDENCES = ['high', 'medium', 'low'];
const SEA_LEVELS = ['green', 'yellow', 'red'];

// The base URL must be https, or http on a loopback host (for the local mock). Anything else is ignored with an error.
export function configuredBase() {
  if (!API_BASE_URL) return null;
  try {
    const u = new URL(API_BASE_URL);
    const loopback = u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '[::1]';
    if (u.protocol === 'https:' || (u.protocol === 'http:' && loopback)) return u.origin + u.pathname.replace(/\/+$/, '');
  } catch (e) { /* falls through to the error below */ }
  console.error('API_BASE_URL in src/config.js must be an https URL (or http on localhost); the API is not used.');
  return null;
}

export const isApiConfigured = () => configuredBase() !== null;

const isNum = v => typeof v === 'number' && Number.isFinite(v);
const isNumOrNull = v => v === null || isNum(v);
// Timestamps are shown on screen, so they must be exactly UTC ISO 8601 (contract section 2): no free text gets through.
const isTimestamp = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v);
const isTimestampOrNull = v => v === null || isTimestamp(v);
const isIntOrNull = v => v === null || (Number.isInteger(v) && v >= 0);
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

// One API spot -> the front end's spot shape (contract section 8). Returns null when the spot violates the contract.
// Nothing from the response that is a free-text string is kept, so it cannot reach innerHTML.
function adaptSpot(raw) {
  if (!isObj(raw) || !isObj(raw.position) || !isObj(raw.observations)) return null;
  const { lat, lon } = raw.position, o = raw.observations;
  const confidenceReasons = raw.confidence_reasons === undefined ? [] : raw.confidence_reasons;
  if (!Array.isArray(confidenceReasons) || !confidenceReasons.every(reason => typeof reason === 'string')) return null;
  if (!isNum(lat) || !isNum(lon) || lat < -90 || lat >= 90 || lon < -180 || lon >= 180) return null;
  if (!Number.isInteger(raw.rank) || !isNum(raw.fsi) || raw.fsi < 0 || raw.fsi > 100) return null;   // null FSI = not a spot
  if (!CONFIDENCES.includes(raw.confidence) || !['complete', 'incomplete'].includes(raw.legal_status)) return null;
  for (const k of ['sst', 'chl', 'depth']) {
    if (!isObj(o[k]) || !isNumOrNull(o[k].value) || !isTimestampOrNull(o[k].observed_at) || !isIntOrNull(o[k].age_days)) return null;
  }
  if (!isObj(o.moon) || !isNum(o.moon.phase) || !isNum(o.moon.age_days) || !isNum(o.moon.illumination)) return null;
  const signal = {
    sst: o.sst.value, sstT: o.sst.observed_at,
    chl: o.chl.value, chlT: o.chl.observed_at,
    depth: o.depth.value,
    moon: { ph: o.moon.phase, age: o.moon.age_days, ill: o.moon.illumination },
  };
  return {
    name: lat.toFixed(3) + '° N, ' + lon.toFixed(3) + '° E',   // API spots are grid cells, not named places
    coord: [lon, lat],
    fsi: Math.round(raw.fsi),
    signal,
    signalPromise: Promise.resolve(signal),
    api: {
      rank: raw.rank,
      confidence: raw.confidence,
      confidenceReasons,
      legalStatus: raw.legal_status,
      ageDays: { sst: o.sst.age_days, chl: o.chl.age_days },
    },
  };
}

// Validates and adapts a 200 body. Returns { kind: 'ok'|'empty'|'error', ... }.
function interpretBody(body) {
  if (!isObj(body) || body.area_id !== API_AREA_ID || body.boat_class !== API_BOAT_CLASS || typeof body.status !== 'string'
      || !Array.isArray(body.spots) || !isTimestamp(body.generated_at)) {
    return { kind: 'error', reason: 'malformed' };
  }
  const meta = { status: body.status, generatedAt: body.generated_at };
  if (body.status !== 'ok') {
    // Includes unknown future statuses: the contract says to treat them as "no recommendation". Spots are ignored.
    return { kind: 'empty', ...meta, known: STATUSES.includes(body.status) };
  }
  // Contract 4.2: the area sea state is shown before any spot (an "ok" answer can still carry level "red").
  const sea = body.area_sea_state;
  if (!isObj(sea) || !SEA_LEVELS.includes(sea.level) || typeof sea.reason_code !== 'string' || !/^[a-z_]{1,40}$/.test(sea.reason_code)) {
    return { kind: 'error', reason: 'malformed' };
  }
  meta.seaState = { level: sea.level, reasonCode: sea.reason_code };
  // The calendar date the data is for (area-local). Only a real YYYY-MM-DD counts; anything else is dropped, never guessed.
  meta.dataDate = typeof body.date === 'string' && isValidLocalDemoDate(body.date) ? body.date : null;
  if (body.spots.length === 0) return { kind: 'error', reason: 'malformed' };   // "ok" must carry at least one spot
  const spots = body.spots.map(adaptSpot);
  if (spots.some(s => s === null)) return { kind: 'error', reason: 'malformed' };
  return { kind: 'ok', ...meta, spots };
}

// Set once the deployed API has had its single long first wait.
let firstDeployedRequestMade = false;

// Reads the recommended spots. Results:
//   { kind: 'ok', spots, status, generatedAt }      recommended spots, adapted
//   { kind: 'empty', status, generatedAt, known }   200 with nothing to recommend (status says why)
//   { kind: 'unavailable' }                         network error, timeout or 5xx: the only case the demo may be used
//   { kind: 'error', reason }                       anything else (4xx, 3xx, malformed 200): no recommendation, no demo
export async function fetchAreaSpots() {
  const base = configuredBase();
  if (!base) return { kind: 'error', reason: 'not_configured' };
  const localDemoDate = localDemoDateFromAddressBar();
  if (localDemoDate === '') return { kind: 'error', reason: 'invalid_local_date' };
  const frozen = frozenDate();
  if (frozen === '') return { kind: 'error', reason: 'invalid_frozen_date' };
  const date = localDemoDate !== null ? localDemoDate : frozen;   // frozen is null whenever a loopback override is active
  let url = `${base}/v1/areas/${encodeURIComponent(API_AREA_ID)}/spots?boat_class=${encodeURIComponent(API_BOAT_CLASS)}`;
  if (date !== null) url += `&date=${encodeURIComponent(date)}`;
  const longWait = usingDeployedApi() && !firstDeployedRequestMade;
  if (longWait) firstDeployedRequestMade = true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), longWait ? API_FIRST_WAIT_MS : API_TIMEOUT_MS);
  let res;
  try {
    // No credentials, no custom headers: a plain CORS GET with no preflight.
    res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' }, credentials: 'omit', signal: controller.signal });
  } catch (e) {
    return { kind: 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
  if (res.status >= 500) return { kind: 'unavailable' };
  if (res.status !== 200) return { kind: 'error', reason: 'http_' + res.status };
  let body;
  try {
    body = await res.json();
  } catch (e) {
    return { kind: 'error', reason: 'malformed' };   // a 200 with a broken body is NOT a reason to show the demo
  }
  const result = interpretBody(body);
  // A frozen run must be OF the frozen day: an ok answer for any other (or no) day is refused, never shown as that day.
  if (frozen && result.kind === 'ok' && result.dataDate !== frozen) return { kind: 'error', reason: 'frozen_date_mismatch' };
  return result;
}
