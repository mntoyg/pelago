// External services and tunables.
// Every endpoint below is a public, key-less API: no secrets belong in this file.

const GIBS_BASE = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/';
export const ESRI_IMAGERY_TILE_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
export const ERDDAP_BASE = 'https://coastwatch.pfeg.noaa.gov/erddap/griddap/';
export const OPEN_METEO_MARINE_URL = 'https://marine-api.open-meteo.com/v1/marine';
export const OPEN_METEO_FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

// Pelago backend API (contract: backend/API_CONTRACT.md). Leave API_BASE_URL empty to run the browser-only demo
// exactly as before. Set it to the deployed service's origin, https only (plain http is accepted for localhost, so
// the mock in tools/api-mock can be used). No keys or tokens belong here: the API is public and read-only.
export const API_BASE_URL_DEFAULT = '';
// The DEPLOYED page's frozen day (YYYY-MM-DD, area-local). Used only with the committed https URL above: the page asks the
// API for this day and says on screen that it is a frozen run, not today's forecast. Leave '' for live behaviour.
// The address bar can never set it; a value that is not a real date shows an error, never today's data or the demo.
export const API_FROZEN_DATE_DEFAULT = '';

// Local override without editing this file: open the page as http://localhost:8000/?api=http://127.0.0.1:8010
// Only an http URL on a loopback host is accepted from the address bar (a link must never be able to point the page at
// someone else's server); anything else in `api` is ignored. The default above stays the only way to set an https URL.
export const apiFromAddressBar = () => {
  try {
    const value = new URLSearchParams(location.search).get('api');
    if (!value) return '';
    const u = new URL(value);
    const loopback = u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '[::1]';
    return u.protocol === 'http:' && loopback ? u.origin : '';
  } catch (e) { return ''; }   // no `location` (Node) or not a URL: no override
};
export const API_BASE_URL = apiFromAddressBar() || API_BASE_URL_DEFAULT;
export function isValidLocalDemoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  if (year < 1 || month < 1 || month > 12) return false;
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysByMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day >= 1 && day <= daysByMonth[month - 1];
}

export const localDemoDateFromAddressBar = () => {
  try {
    const params = new URLSearchParams(location.search);
    const apiValue = params.get('api');
    if (!apiValue) return null;
    const api = new URL(apiValue);
    const loopback = api.hostname === 'localhost' || api.hostname === '127.0.0.1' || api.hostname === '[::1]';
    if (api.protocol !== 'http:' || !loopback) return null;
    const dates = params.getAll('date');
    if (dates.length === 0) return null;
    if (dates.length !== 1 || !isValidLocalDemoDate(dates[0])) return '';
    return dates[0];
  } catch (e) { return null; }
};
// True when the page talks to the committed https API (no loopback override from the address bar).
export const usingDeployedApi = () => apiFromAddressBar() === '' && API_BASE_URL_DEFAULT.startsWith('https://');

// The frozen day for the deployed page: null = not frozen, '' = configured but invalid, otherwise YYYY-MM-DD.
export const frozenDate = () => {
  if (!usingDeployedApi() || API_FROZEN_DATE_DEFAULT === '') return null;
  return isValidLocalDemoDate(API_FROZEN_DATE_DEFAULT) ? API_FROZEN_DATE_DEFAULT : '';
};
// The spots on screen belong to a stopped day: the local demo's ?date= or the deployed page's frozen day. Words such as
// "latest" or "today" must not be used for them.
export const isFrozenRun = () => !!(frozenDate() || localDemoDateFromAddressBar());
export const API_AREA_ID = 'th-chonburi-coast';   // the one area the API serves this week
export const API_AREA_NODE = { country: 'th', province: 0 };   // the province in COUNTRIES that this area replaces
export const API_BOAT_CLASS = 'small';            // decision D10: small boats only in the UI
export const API_TIMEOUT_MS = 10000;              // a request slower than this counts as a network failure
// The FIRST request to the deployed API only: a free host may be asleep and need tens of seconds to wake (UNVERIFIED
// figure), so it gets one longer wait, with a loading message. No retries; every later request uses API_TIMEOUT_MS.
export const API_FIRST_WAIT_MS = 60000;

// Thai labels tied to open decisions. Each is ONE line so the owner can change it without touching logic.
// Open question 3 (TASK.md): while legal layers are incomplete, spots are shown with this label (or withheld by the API).
export const LEGAL_INCOMPLETE_LABEL = 'ทดลอง: ข้อมูลกฎหมายยังไม่ครบ ไม่ใช่สำหรับใช้จริง';
// Decision D9: shown on the in-browser fallback after a network error or 5xx (that path has no safety filter).
export const DEMO_FALLBACK_LABEL = 'ตัวอย่าง ไม่ได้กรอง ไม่ใช่คำแนะนำ';

// Point used for the 7-day wave/wind forecast (off Sattahip, demo location).
export const FORECAST_POINT = { lat: 12.31, lon: 100.92 };

// How often imagery dates and per-spot live data are refreshed (30 minutes).
export const REFRESH_INTERVAL_MS = 18e5;

// Globe raster layers drawn by map/tiles.js, in this object's key order (draw order is set in tiles.js).
// template: {z}/{y}/{x} are tile coordinates, {date} is yesterday's date (YYYY-MM-DD) where a layer is daily.
// maxZoom: highest tile level the layer offers; alpha: layer opacity.
// UNVERIFIED layer ids / tile-matrix sets: confirm against GIBS WMTSCapabilities.xml before relying on them
export const TILE_LAYERS = {
  img: { template: GIBS_BASE + 'BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg', maxZoom: 8, alpha: 1 },
  // NASA MODIS Aqua L2 chlorophyll. A Level-7 tile over the Gulf returns HTTP 200.
  // OCI_PACE_Chlorophyll_a on the same path returns HTTP 400, so it is not the layer drawn.
  chl: { template: GIBS_BASE + 'MODIS_Aqua_L2_Chlorophyll_A/default/{date}/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png', maxZoom: 7, alpha: 0.72 },
  sst: { template: GIBS_BASE + 'GHRSST_L4_MUR_Sea_Surface_Temperature/default/{date}/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png', maxZoom: 7, alpha: 0.75 },
  // layer id UNVERIFIED; daily swath gaps are black, hence 'lighten' blending
  liv: { template: GIBS_BASE + 'VIIRS_SNPP_CorrectedReflectance_TrueColor/default/{date}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg', maxZoom: 9, alpha: 0.9 },
};

// FSI v1 inputs per the project guide.
// STARTING weights/targets, untuned: tune from verified catch logs
export const FSI_WEIGHTS = { sst: 1.5, chl: 1.5, depth: 1, moon: 0.5, season: 0.5 };
export const FSI_TARGETS = {
  sst: 29,    // ideal sea surface temperature, °C
  sw: 2.5,    // temperature tolerance (std-dev), °C
  lc: 0,      // ideal log10(chlorophyll-a) -> 1 mg/m³
  lw: 0.5,    // chlorophyll tolerance (std-dev in log10 units)
  bloom: 10,  // chlorophyll above this (mg/m³) is treated as a bloom and scores 0
};
