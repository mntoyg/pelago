// Open-Meteo requests for one point and the reader of their answers. Pure functions: the fetch itself is done by the caller,
// so this file can be tested without a network and without Forge.
//
// Source: Open-Meteo (https://open-meteo.com), data CC BY 4.0, free API for non-commercial use.

const NUMBER = /^-?\d+(\.\d+)?$/;

// True only for a real calendar date written YYYY-MM-DD.
export function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

// { lat, lon } for a coordinate given as numbers or plain decimal text, otherwise null.
export function checkPoint(lat, lon) {
  const read = value => {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value === 'string' && NUMBER.test(value.trim())) return Number(value.trim());
    return null;
  };
  const a = read(lat), b = read(lon);
  if (a === null || b === null || a < -90 || a > 90 || b < -180 || b > 180) return null;
  return { lat: a, lon: b };
}

// The two requests (highest wave per day, highest wind per day). Throws on a point that is not a coordinate.
export function forecastUrls(lat, lon) {
  const point = checkPoint(lat, lon);
  if (!point) throw new Error('not a coordinate');
  const common = { latitude: String(point.lat), longitude: String(point.lon), timezone: 'auto', forecast_days: '7' };
  const marine = new URLSearchParams({ ...common, daily: 'wave_height_max' });
  const wind = new URLSearchParams({ ...common, daily: 'wind_speed_10m_max' });
  return {
    marine: `https://marine-api.open-meteo.com/v1/marine?${marine}`,
    wind: `https://api.open-meteo.com/v1/forecast?${wind}`,
  };
}

const addDays = (isoDate, count) => {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + count)).toISOString().slice(0, 10);
};

// The day the panel starts with. The forecast covers today and the six days after it, so the due date of the issue is the day only
// when it falls in that window; otherwise the panel starts on today and says why. `todayIso` is the viewer's own date.
export function planDay(dueDate, todayIso) {
  if (!isIsoDate(todayIso)) return { date: null, source: 'none' };
  if (!isIsoDate(dueDate)) return { date: todayIso, source: 'none' };
  if (dueDate >= todayIso && dueDate <= addDays(todayIso, 6)) return { date: dueDate, source: 'due_date' };
  return { date: todayIso, source: 'due_date_outside', due: dueDate };
}

const days = answer => (answer && answer.daily && Array.isArray(answer.daily.time) ? answer.daily.time : null);
const series = (answer, key) => (answer && answer.daily && Array.isArray(answer.daily[key]) ? answer.daily[key] : null);
const usable = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;

// The planned day from the two answers: { ok: true, date, wave, wind } or { ok: false, reason }. A gap is never turned into 0.
export function readDay(marine, wind, date) {
  if (!isIsoDate(date)) return { ok: false, reason: 'bad_date' };
  const marineDays = days(marine), windDays = days(wind);
  const waves = series(marine, 'wave_height_max'), winds = series(wind, 'wind_speed_10m_max');
  if (!marineDays || !windDays || !waves || !winds) return { ok: false, reason: 'bad_answer' };
  if (marineDays.length !== windDays.length || marineDays.some((day, i) => day !== windDays[i])) return { ok: false, reason: 'days_differ' };
  const index = marineDays.indexOf(date);
  if (index === -1) return { ok: false, reason: 'day_not_in_forecast' };
  if (!usable(waves[index]) || !usable(winds[index])) return { ok: false, reason: 'value_missing' };
  return { ok: true, date, wave: waves[index], wind: winds[index] };
}
