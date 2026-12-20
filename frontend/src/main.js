// Entry point: exposes the inline-handler functions, then starts the app.
// Load order and layout of the modules is described in README.md ("Project structure").
import { $ } from './utils.js';
import { REFRESH_INTERVAL_MS } from './config.js';
import { ALL_SPOTS } from './data/spots.js';
import { selection, view, target, runtime, reducedMotion } from './state.js';
import { pumpLiveSignals, liveProgress } from './services/marine-data.js';
import { resize } from './map/canvas.js';
import { goalForSelection, zoomBy } from './map/camera.js';
import { refreshImageryDate } from './map/tiles.js';
import { frame } from './map/globe.js';
import { initGlobeInput } from './map/input.js';
import { go, pickCountry, pickProvince } from './navigation.js';
import { loadWeekForecast, paintWaveCard } from './services/weather.js';
import { sourceStatus } from './services/source-status.js';
import { loadAreaSpots } from './services/area-spots.js';
import { speak } from './services/device.js';
import { renderOverview } from './ui/overview.js';
import { renderSelection, toggleLayer } from './ui/sidebar.js';
import { closeCard } from './ui/popup.js';
import { fuelInputs, renderFuelResult, setFuel } from './ui/views.js';
import { show, mountBottomBar, addPrice, addPin, delPin, doSos, currentView } from './ui/workspace.js';
import { t, setLang, lang } from './ui/i18n.js';
import { refreshStatusView } from './ui/refresh.js';
import { mountLandingAi } from './ui/landing-ai.js';

// A status screen (a phone opens on go/no-go) is rebuilt when the weather or the area answer arrives.
const refreshView = () => refreshStatusView(currentView, show, $('#view'));
// Re-render everything that depends on the area's data after each load (the header date chip follows the data date).
const refreshScreen = () => { renderSelection(); renderOverview(); refreshView(); };

// The markup (index.html and the HTML built in src/ui/*) uses inline onclick/onchange/oninput attributes, which can
// only see globals. Every function or object those attributes call is listed here, under the name the markup uses.
Object.assign(window, {
  go, show, zoomBy,
  tg: toggleLayer,
  pickC: pickCountry,
  pickP: pickProvince,
  say: speak,
  addPr: addPrice,
  addPin, delPin, doSos, closeCard,
  fu: renderFuelResult,
  M: fuelInputs,
  setFuel,
  setLang: () => applyLang(),
  retryWx, retryLive,
});

// Daily imagery layers use yesterday's date; keep them (and the attribution line) current.
function refreshImagery() {
  const date = refreshImageryDate();
  $('.attr').textContent = t('attr', { date });
}

function paintChrome() {
  document.title = t('app.title');
  document.documentElement.lang = lang() === 'en' ? 'en' : 'th';
  const button = $('#lang');
  if (button) button.textContent = lang() === 'en' ? 'TH' : 'EN';
  const fuel = $('#met-fuel');
  if (fuel) fuel.innerHTML = t('met.fuel') + '<b>' + t('met.fuelBody') + '</b>' + t('met.fuelNote');
  const tide = $('#met-tide');
  if (tide) tide.innerHTML = t('met.tide') + '<b>' + t('met.tideBody') + '</b>' + t('met.tideNote');
}

function applyLang() {
  setLang(lang() === 'en' ? 'th' : 'en');
  paintChrome();
  refreshImagery();
  renderOverview();
  renderSelection();
  paintWaveCard();
  show(currentView);
}

function retryWx() {
  sourceStatus.wx = 0;
  paintWaveCard();
  loadWeekForecast().then(() => { if (currentView !== 'survey') show(currentView); });
}

function retryLive() {
  ALL_SPOTS.forEach(entry => { entry.spot.signalPromise = null; });
  sourceStatus.sst = 0;
  pumpLiveSignals(onLive, selection.country);
  if (currentView !== 'survey') show(currentView);
}

paintChrome();
renderOverview();
refreshImagery();
setInterval(refreshImagery, REFRESH_INTERVAL_MS);
loadWeekForecast().then(refreshView);
mountBottomBar();
mountLandingAi();   // no-op unless a backend API is configured

// Re-fetch live sea data for every catalog spot every 30 minutes. Scores stay hidden until each request returns.
function onLive(batch) {
  const pill = $('#pill');
  if (pill && liveProgress.total) pill.textContent = t('pill', { ok: liveProgress.ok, total: liveProgress.total });
  if (!batch || !batch.length) return;
  const focusHit = runtime.focus && batch.some(entry => entry.spot === runtime.focus.spot);
  const provinceHit = selection.province != null && batch.some(entry => entry.countryKey === selection.country && entry.provinceIndex === selection.province);
  if (focusHit || provinceHit) renderSelection();
}
pumpLiveSignals(onLive, selection.country);
setInterval(() => {
  ALL_SPOTS.forEach(entry => { entry.spot.signalPromise = null; });
  pumpLiveSignals(onLive, selection.country);
  loadWeekForecast().then(refreshView);
  loadAreaSpots(refreshScreen);
}, REFRESH_INTERVAL_MS);

initGlobeInput();
show('survey');

// Opening camera: start zoomed in and rotated away, then fly to the Asia view.
addEventListener('resize', resize);
resize();
// The map box also changes size without a window resize (the phone's bottom sheet fills after the first paint); a stale
// size squashes the picture, centres it wrongly and makes taps on a spot miss.
if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe($('#map'));
Object.assign(target, goalForSelection());
Object.assign(view, target);
runtime.anim = null;
renderSelection();
loadAreaSpots(refreshScreen);   // no-op unless API_BASE_URL is set in src/config.js
requestAnimationFrame(frame);
