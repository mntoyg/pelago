// The words of the app (English only). A quiet forecast is never called a clearance: the app does not know the sea state of an area.

export const REASON_TEXT = {
  forecast_stop: 'The forecast reaches the stop level (wave of 1.5 m or more, or wind of 30 km/h or more). Do not plan to go out.',
  forecast_caution: 'The forecast reaches the caution level (wave of 1.0 m or more, or wind of 20 km/h or more).',
  forecast_quiet_area_unknown: 'The forecast shows no warning, but the sea state of this area is not known. This is not a clearance to go out.',
  forecast_missing: 'There is no usable forecast for that day.',
  bad_point: 'The place is not a valid coordinate (latitude -90 to 90, longitude -180 to 180).',
  bad_date: 'The date must be a real calendar date written YYYY-MM-DD.',
  source_unavailable: 'The weather service did not answer. Try again in a moment.',
  bad_answer: 'The weather service sent an answer the app cannot read.',
  days_differ: 'The two weather answers cover different days, so the app will not use them.',
  day_not_in_forecast: 'That day is outside the forecast (about 7 days ahead). Choose a day within it.',
  value_missing: 'The forecast has no value for that day. If the point is on land or inland, choose a point at sea.',
};

export const PROTOTYPE_NOTE = 'Prototype: not a safety decision. Check official marine warnings before any trip.';
export const SOURCE_NOTE = 'Weather data: Open-Meteo.com (CC BY 4.0).';

const HEADLINE = { stop: 'Do not plan to go (forecast warning)', caution: 'Caution (forecast warning)', unknown: 'No forecast warning, sea state unknown' };
// Short words for the lozenge, which cuts off anything longer than about 24 characters.
const LABEL = { stop: 'Do not plan to go', caution: 'Caution', unknown: 'Sea state unknown' };

// { tone: 'stop' | 'caution' | 'unknown', headline, detail } for a result of checkSea().
export function describe(result) {
  if (result && result.ok) {
    const { word, reason } = result.verdict;
    const tone = word === 'stop' || word === 'caution' ? word : 'unknown';
    return { tone, label: LABEL[tone], headline: HEADLINE[tone], detail: REASON_TEXT[reason] || REASON_TEXT.forecast_missing };
  }
  const reason = result && result.reason;
  // The forecast days are the point's own local days, which can differ by one from the viewer's date: name them.
  if (reason === 'day_not_in_forecast' && result.first && result.last) {
    const detail = `That day is not in the forecast for this point. It covers ${result.first} to ${result.last} (days in the point's local time). Choose a day in it.`;
    return { tone: 'unknown', label: 'No usable forecast', headline: 'No usable forecast', detail };
  }
  return { tone: 'unknown', label: 'No usable forecast', headline: 'No usable forecast', detail: REASON_TEXT[reason] || REASON_TEXT.bad_answer };
}

// One short line of text: control, invisible and direction characters removed, tabs and line breaks folded into single spaces, at most 80 characters.
export function cleanLabel(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80).trim();
}

const shown = value => String(Number(value.toFixed(1)));

// The lines of the comment posted on the issue.
export function commentLines(result, label, date) {
  const view = describe(result);
  const place = cleanLabel(label) || 'chosen point';
  const lines = ['Pelago Sea Check (prototype)'];
  if (result && result.ok) {
    lines.push(`Place: ${place} (${result.point.lat}, ${result.point.lon})`);
    lines.push(`Planned day: ${result.day.date}`);
    lines.push(`Highest wave ${shown(result.day.wave)} m, highest wind ${shown(result.day.wind)} km/h`);
  } else {
    lines.push(`Place: ${place}`);
    if (date) lines.push(`Planned day: ${date}`);
  }
  lines.push(`Result: ${view.headline}`);
  lines.push(view.detail);
  lines.push(PROTOTYPE_NOTE);
  lines.push(SOURCE_NOTE);
  return lines;
}
