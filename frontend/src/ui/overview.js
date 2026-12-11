// Static overlays on the map: today's date chip and the (sample) time-of-day strip.
import { $ } from '../utils.js';
import { apiFromAddressBar, frozenDate, isFrozenRun } from '../config.js';
import { dataDateText } from './area-text.js';
import { S } from './strings.js';
import { areaSpots } from '../services/area-spots.js';
import { COUNTRIES, ALL_SPOTS } from '../data/spots.js';
import { t, lang } from './i18n.js';

const DATE_OPTIONS = { day: 'numeric', month: 'short', year: 'numeric' };

// The date chip shows today, except in a frozen run (the local demo with an http api= on a loopback host, or the deployed
// page with API_FROZEN_DATE_DEFAULT): there the data is a frozen
// run of a past day, so the chip shows the DATE OF THE DATA, taken from the API's own `date` field of a normal (ok)
// answer, never from the URL parameter. Everything else (no api=, a non-loopback API, any non-ok answer) shows today.
export function dataDateForChip() {
  if ((apiFromAddressBar() === '' && !frozenDate()) || areaSpots.state !== 'ok' || !areaSpots.dataDate) return null;
  return areaSpots.dataDate;
}

export function renderOverview() {
  const dataDate = dataDateForChip();
  const label = dataDate ? dataDateText(dataDate) : new Date().toLocaleDateString(lang() === 'en' ? 'en-GB' : 'th-TH-u-ca-buddhist', DATE_OPTIONS);
  $('#date').innerHTML = label + '<em>' + (dataDate && isFrozenRun() ? S().FROZEN_CHIP_NOTE : t('date.latest')) + '</em>';
  const sig = $('#sig');
  if (sig) {
    sig.innerHTML = '<h4>' + t('sig.title') + '</h4><p>' + t('sig.body') + '</p><div><span><b>'
      + ALL_SPOTS.length + '</b>' + t('sig.points') + '</span><span><b>'
      + Object.keys(COUNTRIES).length + '</b>' + t('sig.countries') + '</span></div>';
  }
  const leg = document.querySelector('.leg');
  if (leg) leg.innerHTML = '<div>' + t('leg.title') + '</div><div class="bar"></div><div><span>' + t('leg.low') + '</span><span>' + t('leg.high') + '</span></div>';
  $('#tl').innerHTML = '<b>' + t('tl.today') + '</b>' +
    ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00']
      .map((t, i) => `<button class="${i == 2 ? 'on' : ''}" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.remove('on'));this.classList.add('on')">${t}</button>`)
      .join('') +
    '<s>' + t('tl.sample') + '</s>';
}
