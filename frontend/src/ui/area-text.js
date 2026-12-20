// Thai wording for the backend-driven area (Chonburi): why there are no spots, which confidence to show, data age.
// Everything shown comes from the tables below, never from free text in an API response, so API content cannot
// reach innerHTML.
import { DEMO_FALLBACK_LABEL, LEGAL_INCOMPLETE_LABEL, frozenDate, usingDeployedApi } from '../config.js';
import { areaSpots, isElsewhere, isFallbackMarker } from '../services/area-spots.js';
import { COUNTRIES } from '../data/spots.js';
import { selection } from '../state.js';
import { thaiDate } from '../utils.js';
import { lang, latin, t } from './i18n.js';
import { isApiConfigured } from '../services/api.js';
import { areaLevel } from '../services/sea-verdict.js';
import { S } from './strings.js';
import * as EN from './strings-en.js';

export const CONFIDENCE_DEMO = 'demo';

// Area sea state (contract 4.3) by reason_code; shown BEFORE any spot. Unknown codes fall back to the level's text.
export const SEA_REASON_TH = {
  calm: 'คลื่นลมต่ำกว่าเกณฑ์ระวังของเรือเล็ก',
  wave_caution: 'คลื่นสูงถึงระดับระวังสำหรับเรือเล็ก',
  wind_caution: 'ลมแรงถึงระดับระวังสำหรับเรือเล็ก',
  wave_wind_caution: 'คลื่นและลมถึงระดับระวังสำหรับเรือเล็ก',
  wave_danger: 'คลื่นสูงถึงระดับอันตรายสำหรับเรือเล็ก',
  wind_danger: 'ลมแรงถึงระดับอันตรายสำหรับเรือเล็ก',
  wave_wind_danger: 'คลื่นและลมถึงระดับอันตรายสำหรับเรือเล็ก',
  forecast_missing: 'ยังไม่มีพยากรณ์คลื่นลมของบางส่วนของพื้นที่',
  forecast_stale: 'พยากรณ์คลื่นลมของบางส่วนของพื้นที่เก่าเกินไป',
};
export const SEA_LEVEL_TH = { green: 'ปกติ', yellow: 'ระวัง', red: 'อันตราย' };
const SEA_LEVEL_COLOR = { green: '#7bf0c8', yellow: '#f5c451', red: '#ff8a8a' };

// { level, color, text } for the backend area's sea state, or null (no API spots shown, so nothing to say).
export function seaStateNotice() {
  if (areaSpots.state !== 'ok' || !areaSpots.seaState) return null;
  const { level, reasonCode } = areaSpots.seaState;
  return {
    level, color: SEA_LEVEL_COLOR[level],
    text: lang() === 'en'
      ? EN.SEA_STATE_LINE(EN.SEA_LEVEL[level], EN.SEA_REASON[reasonCode] || EN.SEA_REASON_DEFAULT)
      : `สภาพทะเลของพื้นที่ (เรือเล็ก): ${SEA_LEVEL_TH[level]} · ${SEA_REASON_TH[reasonCode] || 'ดูรายละเอียดจากพยากรณ์'}`,
  };
}

// The area sea state as a banner for the sidebar or popup. Red is the loudest thing on screen: it says not to go, and
// the line under it says the spots below are a ranking, not advice. The detail line keeps the contract's reason code.
export function seaStateBox() {
  const n = seaStateNotice();
  if (!n) return '';
  const [title, rule] = S().SEA_BANNER[n.level];
  return `<div class="alert ${n.level}" role=alert><b>${title}</b><span>${n.text}</span><span>${rule}</span></div>`;
}

// 'green' | 'yellow' | 'red', or 'unknown' without a usable answer or without an API (see services/sea-verdict.js).
export const areaSeaLevel = () => areaLevel({ apiConfigured: isApiConfigured(), state: areaSpots.state, status: areaSpots.status, seaState: areaSpots.seaState });

// The warning on top of the sea screens: the area banner; the red banner when spots were withheld because the sea is
// red (that answer carries no sea state to print); and, when asked, a neutral box saying the area state is unknown.
export function areaWarningBox({ unknown = false } = {}) {
  // With another place selected, a green banner about the area would read as an answer for that place; a warning stays.
  if (seaStateNotice()) return isElsewhere() && areaSpots.seaState.level === 'green' ? '' : seaStateBox();
  const level = areaSeaLevel();
  if (level === 'red') {
    const notice = noSpotsNotice();
    return `<div class="alert red" role=alert><b>${S().SEA_BANNER.red[0]}</b><span>${notice ? notice.text : ''}</span></div>`;
  }
  return level === 'unknown' && unknown ? unknownBox() : '';
}

// The neutral box for a sea state nobody knows.
export const unknownBox = () => `<div class="alert" role=status><b>${t('sea.areaUnknown')}</b></div>`;

// The selected place as the user sees it written (only meaningful when a country is selected).
export function selectedPlaceName() {
  const country = COUNTRIES[selection.country];
  const province = selection.province != null ? country.provinces[selection.province] : null;
  return province ? latin(province.name, t('place.coast') + ' ' + (selection.province + 1)) : latin(country.name, country.short);
}

// The go, route, sea and fuel screens are about one place. Name it, and say so when the selected place is another one.
export function areaScopeBox() {
  const name = `<p class="area-scope"><b>${S().AREA_SCOPE}</b></p>`;
  if (!isElsewhere()) return name;
  const chosen = selectedPlaceName();
  return name + `<div class="alert" role=status><b>${S().NOT_FOR_SELECTED(chosen)}</b><span>${S().SEA_UNKNOWN_AT(chosen)}</span></div>`;
}

// The two labels of src/config.js in the current language.
export const legalLabel = () => (lang() === 'en' ? EN.LEGAL_INCOMPLETE_LABEL : LEGAL_INCOMPLETE_LABEL);
export const fallbackLabel = () => (lang() === 'en' ? EN.DEMO_FALLBACK_LABEL : DEMO_FALLBACK_LABEL);

// The sample banner of decision D9: the API could not be reached, so the spots and scores on screen are not results.
export const fallbackBox = () => (areaSpots.state === 'fallback' ? `<div class="alert amber"><b>${fallbackLabel()}</b></div>` : '');

// The legal-incomplete banner for API spots (the label is the one constant in src/config.js, open question 3).
export function legalBox(spot) {
  if (!spot.api || spot.api.legalStatus !== 'incomplete') return '';
  return `<div class="alert amber"><b>${legalLabel()}</b><span>${S().LEGAL_BANNER_DETAIL}</span></div>`;
}

// "How to read this" panel (collapsed by default, keyboard accessible).
export function howToReadBox() {
  const how = S().HOW_TO_READ;
  return `<details class=how><summary>${how.title}</summary><ul>${how.items.map(t => `<li>${t}</li>`).join('')}</ul></details>`;
}
export const CONFIDENCE_TH = { high: 'สูง', medium: 'กลาง', low: 'ต่ำ' };

// What to say for each API `status` that carries no spots (contract section 4.2). Unknown statuses use the default.
export const NO_SPOTS_TEXT = {
  no_run: 'ยังไม่มีผลคำนวณของวันนี้ ระบบจึงไม่แนะนำจุด',
  no_data: 'ไม่มีข้อมูลอุณหภูมิผิวน้ำ ไม่มีข้อมูลจึงไม่แนะนำจุด',
  no_eligible_cells: 'ไม่มีจุดที่ผ่านเงื่อนไขความปลอดภัยและมีข้อมูลครบ ระบบจึงไม่แนะนำจุด',
  withheld_sea_red: 'ทะเลอยู่ในระดับอันตรายสำหรับเรือเล็ก ระบบจึงไม่แนะนำจุด',
  withheld_legal_incomplete: 'ข้อมูลกฎหมายของพื้นที่ยังไม่ครบ ระบบจึงไม่แสดงจุดแนะนำ',
};
export const NO_SPOTS_DEFAULT = 'ระบบไม่มีจุดแนะนำสำหรับพื้นที่นี้';

// Short title + sentence for an area that shows no spots, or null when it shows spots (or runs the plain demo).
export function noSpotsNotice() {
  if (lang() === 'en') {
    switch (areaSpots.state) {
      case 'loading': return { title: EN.NO_SPOTS_TITLES.loading, text: usingDeployedApi() ? EN.WAKING_TEXT : EN.NO_SPOTS_LOADING };
      case 'empty': return { title: EN.NO_SPOTS_TITLES.empty, text: EN.NO_SPOTS_TEXT[areaSpots.status] || EN.NO_SPOTS_DEFAULT };
      case 'error': return { title: EN.NO_SPOTS_TITLES.error, text: EN.NO_SPOTS_ERROR(areaSpots.reason) };
      default: return null;
    }
  }
  switch (areaSpots.state) {
    case 'loading': return { title: 'กำลังโหลด', text: usingDeployedApi() ? S().WAKING_TEXT : 'กำลังอ่านคำแนะนำจากระบบ' };
    case 'empty': return { title: 'ไม่มีจุดแนะนำ', text: NO_SPOTS_TEXT[areaSpots.status] || NO_SPOTS_DEFAULT };
    case 'error': return { title: 'อ่านข้อมูลไม่ได้', text: `อ่านคำแนะนำจากระบบไม่ได้ ระบบจึงไม่แสดงจุดแนะนำ (รหัส ${areaSpots.reason})` };
    default: return null;
  }
}

// The deployed page waiting for its first answer (the host may be waking up): say so wherever the user is.
export function wakingBox() {
  return areaSpots.state === 'loading' && usingDeployedApi() ? `<div class="alert green" role=status><b>${S().WAKING_TEXT}</b></div>` : '';
}

// A data day 'YYYY-MM-DD' as a date in the current language (Thai Buddhist-era date, or an English date).
export const dataDateText = day => (lang() === 'en'
  ? new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  : thaiDate(day));
export const frozenTitleText = day => S().frozenTitle(dataDateText(day));

// The deployed page showing one frozen day: say plainly which day, and that it is not today's forecast. Only when the
// API answered for that day (ok, or empty); the demo fallback has its own label.
export function frozenBox() {
  const day = frozenDate();
  if (!day || !['ok', 'empty'].includes(areaSpots.state)) return '';
  return `<div class="alert amber"><b>${frozenTitleText(day)}</b><span>${S().FROZEN_DETAIL}</span></div>`;
}

// The one confidence value for a spot. `legacy` is today's in-browser rule, used only when no API is configured.
// `legacy` is 'high' | 'medium' | 'low' (a Thai word is passed through unchanged).
export function confidenceText(marker, legacy) {
  const word = code => (lang() === 'en' ? EN.CONFIDENCE : CONFIDENCE_TH)[code];
  if (marker.spot.api) return word(marker.spot.api.confidence) || word('low');
  if (isFallbackMarker(marker)) return CONFIDENCE_DEMO;
  return word(legacy) || legacy;
}

export { DEMO_FALLBACK_LABEL, LEGAL_INCOMPLETE_LABEL };

// The one plain sentence for an API spot (see whySentence in strings-th.js and strings-en.js).
export const spotSentence = spot => S().whySentence({
  sst: spot.signal.sst, depth: spot.signal.depth, moonIllumination: spot.signal.moon.ill,
  sstAge: spot.api.ageDays.sst, chlAge: spot.api.ageDays.chl, chlMissing: spot.signal.chl == null,
  confidenceReasons: spot.api.confidenceReasons,
});

// "n วัน" for a data age in whole days, or "ไม่มี" when the API gave none.
export const ageText = days => Number.isInteger(days) ? days + (lang() === 'en' ? (days === 1 ? ' day' : ' days') : ' วัน') : (lang() === 'en' ? 'none' : 'ไม่มี');
