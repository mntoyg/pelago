// 7-day wave and wind forecast from Open-Meteo (free for non-commercial use).
// Data-access seam: replace loadWeekForecast() to source the forecast from a backend instead.
import { FORECAST_POINT, OPEN_METEO_MARINE_URL, OPEN_METEO_FORECAST_URL } from '../config.js';
import { sourceStatus } from './source-status.js';
import { t } from '../ui/i18n.js';

// null until the forecast arrives (or if it fails); then { wave: [7 daily max wave heights, m], wind: [7 daily max
// wind speeds, km/h] }. Readers fall back to sample values while it is null. `export let` is a live binding.
export let weekForecast = null;
export let forecastAt = '';

export async function loadWeekForecast() {
  try {
    const { lat, lon } = FORECAST_POINT;
    const [marine, forecast] = await Promise.all([
      fetch(`${OPEN_METEO_MARINE_URL}?latitude=${lat}&longitude=${lon}&daily=wave_height_max&timezone=auto`),
      fetch(`${OPEN_METEO_FORECAST_URL}?latitude=${lat}&longitude=${lon}&daily=wind_speed_10m_max&timezone=auto`),
    ]).then(responses => Promise.all(responses.map(r => r.json())));
    const wave = marine.daily.wave_height_max.slice(0, 7).map(v => +(+v || 0).toFixed(1));
    const wind = forecast.daily.wind_speed_10m_max.slice(0, 7).map(v => Math.round(+v || 0));
    if (wave.length === 7 && wind.length === 7) {
      weekForecast = { wave, wind };
      forecastAt = new Date().toISOString().slice(0, 16).replace('T', ' ');
      sourceStatus.wx = 1;
    } else sourceStatus.wx = -1;
  } catch (e) {
    sourceStatus.wx = -1;
  }
  paintWaveCard();
}

export function paintWaveCard() {
  const card = document.getElementById('met-wave');
  if (!card) return;
  if (sourceStatus.wx === 1 && weekForecast) {
    card.innerHTML = t('met.waveLive') + '<b>' + weekForecast.wave[0] + ' ' + t('unit.m') + '</b>'
      + t('sea.wind') + ' ' + weekForecast.wind[0] + ' ' + t('unit.kmh') + ' · ' + t('net.live') + ' ' + forecastAt;
  } else if (sourceStatus.wx === -1) {
    card.innerHTML = t('met.waveLoading') + '<b>' + t('net.failed') + '</b><button type="button" class="retry" onclick="retryWx()">' + t('net.retry') + '</button>';
  } else {
    card.innerHTML = t('met.waveLoading') + '<b>…</b>' + t('net.loading');
  }
}
