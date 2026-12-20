// The floating info card (#pop): a teaser for the focused spot/province, or the detail card for a chosen spot.
import { $ } from '../utils.js';
import { COUNTRIES, bestSpot } from '../data/spots.js';
import { selection, runtime, markersInScope } from '../state.js';
import { viewport } from '../map/canvas.js';
import { project } from '../map/projection.js';
import { fetchSpotSignal, hasLiveSignal, pumpLiveSignals } from '../services/marine-data.js';
import { t, latin, moonLine } from './i18n.js';
import { sourceStatus } from '../services/source-status.js';
import { areaSpots, isAreaMarker, isFallbackMarker } from '../services/area-spots.js';
import { noSpotsNotice, frozenBox, seaStateBox, seaStateNotice, areaWarningBox, unknownBox, fallbackBox, legalBox, spotSentence, confidenceText, frozenTitleText } from './area-text.js';
import { S } from './strings.js';
import { frozenDate, isFrozenRun } from '../config.js';
import { thaiDate } from '../utils.js';

// Keeps the teaser card next to the focused marker (the detail card is pinned by CSS instead).
export function placePopup() {
  const el = $('#pop');
  if (selection.province != null || !runtime.focus) return;
  const q = project(runtime.focus.spot.coord[0], runtime.focus.spot.coord[1]);
  el.style.left = Math.min(Math.max(q[0] - 118, 12), viewport.w - 250) + 'px';
  el.style.top = Math.min(Math.max(q[1] + 26, 70), viewport.h - 260) + 'px';
}

export function setFocus(marker) {
  if (runtime.focus && runtime.focus.spot === marker.spot) return;
  runtime.focus = marker;
  renderPopup();
}

// Fetches live data for every marker at the current level, refreshing the popup as results arrive.
export function prefetchSignals() {
  if (!selection.country) return;
  pumpLiveSignals(null, selection.country);
  // A whole country can hold dozens of spots. Live NOAA calls wait until a province is open,
  // plus the one spot the card is showing, so the map stays usable.
  const markers = selection.province != null
    ? markersInScope()
    : (runtime.focus ? [runtime.focus] : markersInScope().slice(0, 1));
  markers.forEach(marker => fetchSpotSignal(marker.spot).then(() => {
    if (runtime.focus && runtime.focus.spot === marker.spot || selection.spot != null) renderPopup();
  }));
}

// The phone's close button on the spot card. The card stays closed through data refreshes; choosing a spot, province or
// country again (navigation.go) opens it.
export function closeCard() {
  runtime.cardClosed = true;
  $('#pop').hidden = true;
}

export function renderPopup() {
  const el = $('#pop'), country = COUNTRIES[selection.country];
  const province = country && selection.province != null ? country.provinces[selection.province] : null;
  el.hidden = !!province && !!runtime.cardClosed;
  if (!runtime.focus) runtime.focus = bestSpot(markersInScope());
  if (!runtime.focus) {   // nothing to show at this level (the backend area has no spots)
    const notice = noSpotsNotice();
    el.classList.toggle('det', selection.province != null);
    el.innerHTML = notice ? `<span class=tag>${notice.title}</span><p style="margin-top:8px">${notice.text}</p>` : '';
    return;
  }
  const marker = selection.spot != null ? { ...runtime.focus, spot: province.spots[selection.spot], spotIndex: selection.spot } : runtime.focus;
  const spot = marker.spot;
  el.classList.toggle('det', selection.province != null);
  el.classList.toggle('api', !!spot.api);   // the taller backend card scrolls instead of running off the screen

  if (selection.province != null) {
    // Detail card. Live values win; demoMetrics (if any) fill in until the data arrives.
    const signal = spot.signal || {}, demo = spot.demoMetrics;
    const waiting = spot.liveMiss ? t('net.unset') : '…';
    const metrics = [
      signal.sst != null ? signal.sst.toFixed(1) : waiting,
      signal.chl != null ? signal.chl.toFixed(2) : waiting,
      signal.depth != null ? Math.round(signal.depth) : (signal.sst != null ? '—' : waiting),
      demo ? demo[3] : '—',
    ];
    const lat = spot.coord[1], lon = spot.coord[0];
    const where = Math.abs(lat).toFixed(3) + '° ' + (lat < 0 ? 'S' : 'N') + ', ' + Math.abs(lon).toFixed(3) + '° ' + (lon < 0 ? 'W' : 'E');
    const fx = spot.factors;
    const factorLine = (key, value) => `<div class=mt>${t(key)}<b>${latin(value, t('place.local'))}</b></div>`;
    const factorBlock = fx
      ? factorLine('factor.front', fx.front)
        + factorLine('factor.current', fx.current)
        + factorLine('factor.salt', fx.salinity)
        + factorLine('factor.oxygen', fx.oxygen)
        + factorLine('factor.mld', fx.mld)
        + factorLine('factor.turb', fx.turbidity)
        + factorLine('factor.chl', fx.chlTrend)
        + factorLine('factor.wind', fx.monsoon)
        + `<p class="muted">${latin(fx.catch, t('place.local'))}</p>`
      : '';
    const liveNow = hasLiveSignal(spot);
    const feedDown = !liveNow && sourceStatus.sst === -1;
    const age = signal.sstT ? String(signal.sstT).slice(0, 16).replace('T', ' ') : '';
    const metric = (label, value) => `<div class="metric"><span>${label}</span><b>${value}</b></div>`;
    const allLive = signal.sst != null && signal.chl != null && signal.depth != null;
    // The close button floats beside the first box, so the red box stays the first thing in the card.
    el.innerHTML = `<button type="button" class="card-close" aria-label="${t('card.close')}" onclick="closeCard()">✕</button>` +
      (spot.api ? frozenBox() + seaStateBox() + legalBox(spot) : isAreaMarker(marker) ? areaWarningBox({ unknown: true }) + fallbackBox() : unknownBox()) +
      `<p class="trial">${t('trial.badge')}</p>` +
      `<span class=tag>${t('card.point', { n: String(marker.spotIndex + 1).padStart(2, '0'), place: latin(COUNTRIES[marker.countryKey].name, COUNTRIES[marker.countryKey].short) })}</span>` +
      `<h3>${latin(spot.name, t('spot.point') + ' ' + (marker.spotIndex + 1))}</h3>` +
      (spot.api ? '' : `<p>${where}</p>`) +
      (liveNow || spot.api
        ? `<div class="score"><span class=fsi>${spot.fsi}</span><small>/100</small></div>`
        : `<p>${t('card.need')}</p>`) +
      `<p class="status-line">${t('card.confidence', { value: confidenceText(marker, allLive ? 'medium' : 'low') })}</p>` +
      (feedDown
        ? `<p class="net fail"><b>${t('net.failed')}</b> <button type="button" class="retry" onclick="retryLive()">${t('net.retry')}</button></p>`
        : `<p class="status-line">${spot.api ? t('card.api') : liveNow ? t('card.live') : (spot.liveMiss ? t('card.miss') : t('card.loading'))}</p>`) +
      (signal.sst != null ? `<p class="age">${t('card.age', { value: signal.sst.toFixed(1) + ' ' + t('unit.c'), time: age })}</p>` : '') +
      (spot.api && areaSpots.generatedAt ? `<p class="age">${t('card.computed', { date: areaSpots.generatedAt.slice(0, 10) })}</p>` : '') +
      (spot.api ? `<p>${latin(spotSentence(spot), t('place.local'))}</p>` : '') +
      `<div class="metrics">` +
      metric(t('card.sst'), signal.sst != null ? metrics[0] + ' ' + t('unit.c') : (feedDown ? t('net.failed') : waiting)) +
      metric(t('card.chl'), signal.chl != null ? metrics[1] + ' mg/m³' : t('card.chlMap')) +
      metric(t('card.depth'), signal.depth != null ? metrics[2] + ' ' + t('unit.m') : t('card.depthUnset')) +
      metric(t('card.moon'), moonLine()) +
      `</div>` +
      (spot.api ? `<p>${S().NO_PLACE_NAME}</p>` : `<div class=mt>${t('card.range')}<b>${metrics[3]} ${t('unit.nm')}</b></div>`) +
      factorBlock +
      (fx ? `<p class="muted">${t('card.factors')}</p>` : '') +
      (spot.api
        ? `<p class="amber">${t('card.warnApi')}</p>`
        : `<p class="amber">${isFallbackMarker(marker) ? t('demo.fallback') + ' · ' : ''}${t('card.warn')}</p>`) +
      `<button class=btn onclick="show('route')">${t('card.route')}</button>`;
    return;
  }

  // Teaser card: best signal across countries, or the province behind the focused marker.
  const place = latin(COUNTRIES[marker.countryKey].name, COUNTRIES[marker.countryKey].short);
  const coast = country ? latin(country.provinces[marker.provinceIndex].name, t('place.coast')) : '';
  el.innerHTML = !selection.country
    ? `<span class=tag>${t('pop.tag')}</span><h3>${latin(COUNTRIES[marker.countryKey].waters, place + ' ' + t('place.waters'))}</h3><p>${hasLiveSignal(spot) ? t('pop.live', { n: spot.fsi }) : t('pop.wait')}</p><a onclick="go('${marker.countryKey}')">${t('pop.openCountry', { name: place })}</a>`
    : `<span class=tag>${!marker.spot.api && isFrozenRun() ? t('place.coast') : marker.spot.api && isFrozenRun() ? S().FROZEN_CHIP_NOTE : t('pop.latest')}</span><h3>${coast}</h3><p>${t('pop.count', { n: country.provinces[marker.provinceIndex].spots.length })}${marker.spot.api ? '<br>' + latin(seaStateNotice() && seaStateNotice().text, t('place.local')) : ''}${marker.spot.api && frozenDate() ? '<br><b>' + frozenTitleText(frozenDate()) + '</b>' : ''}${isFallbackMarker(marker) ? '<br>' + t('demo.fallback') : marker.spot.api && marker.spot.api.legalStatus === 'incomplete' ? '<br>' + t('legal.incomplete') : ''}</p><a onclick="go('${marker.countryKey}',${marker.provinceIndex})">${t('pop.openCoast', { name: coast })}</a>`;
}
