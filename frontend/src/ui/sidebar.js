// Re-renders everything that depends on the current selection: sidebar, headline, breadcrumb, popup.
import { $ } from '../utils.js';
import { COUNTRIES } from '../data/spots.js';
import { selection, layers } from '../state.js';
import { renderPopup, prefetchSignals } from './popup.js';
import { isElsewhere, isFallbackMarker, isInAreaNode } from '../services/area-spots.js';
import { frozenDate, isFrozenRun } from '../config.js';
import { S } from './strings.js';
import { hasLiveSignal, liveProgress } from '../services/marine-data.js';
import { noSpotsNotice, areaWarningBox, unknownBox, fallbackBox, fallbackLabel, legalBox, howToReadBox, frozenBox, wakingBox, confidenceText } from './area-text.js';
import { t, latin } from './i18n.js';

const chevron = '<span style="color:var(--mu)">›</span>';

// Map-layer checkboxes. Only the chlorophyll layer is switchable for now (the others are display-only).
function layerToggles(past) {
  return [['fsi', past ? S().FROZEN_LAYER : t('side.layerLive'), 1], ['chl', t('side.layerChl'), layers.chl], ['zone', t('side.layerZone'), 0]]
    .map(([key, name, on]) => `<div class="ck ${on ? '' : 'off'}" onclick="tg('${key}')" style="cursor:pointer"><span></span>${name}</div>`)
    .join('');
}

// Handler for the layer checkboxes (inline onclick).
export function toggleLayer(key) {
  if (key === 'chl') { layers.chl = !layers.chl; renderSelection(); }
}

export function renderSelection() {
  const country = COUNTRIES[selection.country];
  const province = country && selection.province != null ? country.provinces[selection.province] : null;

  // sidebar
  // For the backend area the safety banners come FIRST (before the headline and the selects, so they are not buried on a phone).
  let h = wakingBox();
  if (province && isInAreaNode()) h += frozenBox() + areaWarningBox({ unknown: true }) + fallbackBox() + (province.spots.length ? legalBox(province.spots[0]) : '');
  else if (isElsewhere()) h += unknownBox();   // other places have scored points but no sea state
  const cname = country ? latin(country.name, country.short) : '';
  const pname = province ? latin(province.name, t('place.coast') + ' ' + (selection.province + 1)) : '';
  h += '<div class=eb>OCEAN INTELLIGENCE</div>';
  h += !country ? `<h2>${t('side.ask')}</h2><p>${t('side.askSub')}</p>`
    : !province ? `<h2>${t('side.countryTitle', { name: cname })}</h2><p>${t('side.countrySub')}</p>`
    : `<h2>${t('side.provinceTitle', { name: pname })}</h2><p>${latin(province.area, cname)}</p>`;
  h += `<label>${t('side.pickCountry')}</label><select onchange="pickC(this.value)"><option value="">${t('side.anyCountry')}</option>` +
    Object.keys(COUNTRIES).map(k => `<option value=${k} ${k === selection.country ? 'selected' : ''}>${latin(COUNTRIES[k].name, COUNTRIES[k].short)}</option>`).join('') + '</select>';
  if (country) {
    h += `<label>${t('side.pickProvince')}</label><select onchange="pickP(this.value)"><option value="">${t('side.anyProvince')}</option>` +
      country.provinces.map((q, i) => `<option value=${i} ${i === selection.province ? 'selected' : ''}>${latin(q.name, t('place.coast') + ' ' + (i + 1))}</option>`).join('') + '</select>';
  }
  h += '<label>' + (!country ? t('side.start') : !province ? t('side.coasts') : isFallbackMarker({ countryKey: selection.country, provinceIndex: selection.province }) ? fallbackLabel() : isInAreaNode() && isFrozenRun() ? S().FROZEN_SPOTS_LABEL : t('side.pointsToday')) + '</label>';
  h += '<nav id="map-list" aria-label="' + t('a11y.spots') + '">';
  if (!country) {
    h += `<div class=note>${t('side.legal')}</div>`;
    h += Object.keys(COUNTRIES).map(k => {
      const count = COUNTRIES[k].provinces.reduce((sum, q) => sum + q.spots.length, 0);
      const shown = latin(COUNTRIES[k].name, COUNTRIES[k].short);
      const sub = shown === COUNTRIES[k].short ? t('unit.spots', { n: count }) : `${COUNTRIES[k].short} · ${t('unit.spots', { n: count })}`;
      return `<button type="button" class=it onclick="go('${k}')"><span><b>${shown}</b><i>${sub}</i></span>${chevron}</button>`;
    }).join('');
  } else if (!province) {
    h += country.provinces.map((q, i) => `<button type="button" class=it onclick="go('${selection.country}',${i})"><span><b>${latin(q.name, t('place.coast') + ' ' + (i + 1))}</b><i>${latin(q.area, t('place.coast'))} · ${t('unit.spots', { n: q.spots.length })}</i></span>${chevron}</button>`).join('');
  } else {
    const notice = noSpotsNotice();
    if (notice && !province.spots.length) h += `<div class=note style="margin-top:0">${latin(notice.title, t('net.failed'))} ${latin(notice.text, t('net.failed'))}</div>`;
    h += province.spots.map((q, i) => {
      const live = hasLiveSignal(q);
      const marker = { countryKey: selection.country, provinceIndex: selection.province, spot: q };
      const confidence = t('side.conf', { value: confidenceText(marker, q.fsi >= 75 ? 'medium' : 'low') });
      // A frozen run's backend point is past data; a reference point of another coast really has a live temperature.
      const signal = q.api && isFrozenRun() ? `FSI ${q.fsi} · ${S().FROZEN_CHIP_NOTE}` : t('side.live', { n: q.fsi });
      const score = live ? signal + ' · ' + confidence : (q.liveMiss ? t('side.miss') : t('side.wait'));
      return `<button type="button" class="it ${i === selection.spot ? 'on' : ''}" onclick="go('${selection.country}',${selection.province},${i})"><span><b>${String(i + 1).padStart(2, '0')} ${latin(q.name, t('spot.point'))}</b><i><span class="trial">${t('trial.badge')}</span> ${score}</i></span>${chevron}</button>`;
    }).join('');
    if (province.spots.length && isFallbackMarker({ countryKey: selection.country, provinceIndex: selection.province })) h += `<div class=note style="margin-top:0">${t('demo.fallback')}</div>`;
    if (province.spots.length && province.spots[0].api) h += howToReadBox();
  }
  h += '</nav>';
  const past = isInAreaNode() && isFrozenRun() && !!province?.spots[0]?.api;
  h += `<label class=dsk>${t('side.layers')}</label>` + layerToggles(past) + '';
  h += `<div class=note>${past ? S().FROZEN_SIDE_NOTE : t('side.note')}</div>`;
  $('#side').innerHTML = h;

  // headline and breadcrumb over the map
  $('#h1').textContent = !country ? t('head.asia') : !province ? cname : t('head.province', { name: pname });
  $('#sub').textContent = !country ? t('head.asiaSub') : !province ? t('head.countrySub') : t('head.provinceSub');
  $('#bc').innerHTML = [
    `<button type="button" onclick="go()">${t('crumb.asia')}</button>`,
    country ? `<button type="button" onclick="go('${selection.country}')">${cname}</button>` : '',
    province ? `<button type="button" onclick="go('${selection.country}',${selection.province})">${pname}</button>` : '',
  ].join('');
  // restart the headline's fade-up animation
  const headline = $('#h1');
  headline.style.animation = 'none';
  void headline.offsetWidth;
  headline.style.animation = 'up .8s .5s both';

  $('#sig').style.display = country ? 'none' : '';   // '' lets the stylesheet hide it on phones
  $('#pill').textContent = liveProgress.total ? t('pill', { ok: liveProgress.ok, total: liveProgress.total }) : t('pill.idle');
  renderPopup();
  prefetchSignals();
}
