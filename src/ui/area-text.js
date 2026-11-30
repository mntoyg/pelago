// Thai wording for the backend-driven area (Chonburi): why there are no spots, which confidence to show, data age.
// Everything shown comes from the tables below, never from free text in an API response, so API content cannot
// reach innerHTML.
import { DEMO_FALLBACK_LABEL, LEGAL_INCOMPLETE_LABEL } from '../config.js';
import { areaSpots, isFallbackMarker } from '../services/area-spots.js';

export const CONFIDENCE_DEMO = 'demo';

// Area sea state (contract 4.3) by reason_code; shown BEFORE any spot. Unknown codes fall back to the level's text.
const SEA_REASON_TH = {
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
const SEA_LEVEL_TH = { green: 'ปกติ', yellow: 'ระวัง', red: 'อันตราย' };
const SEA_LEVEL_COLOR = { green: '#7bf0c8', yellow: '#f5c451', red: '#ff8a8a' };

// { level, color, text } for the backend area's sea state, or null (no API spots shown, so nothing to say).
export function seaStateNotice() {
  if (areaSpots.state !== 'ok' || !areaSpots.seaState) return null;
  const { level, reasonCode } = areaSpots.seaState;
  return {
    level, color: SEA_LEVEL_COLOR[level],
    text: `สภาพทะเลของพื้นที่ (เรือเล็ก): ${SEA_LEVEL_TH[level]} · ${SEA_REASON_TH[reasonCode] || 'ดูรายละเอียดจากพยากรณ์'}`,
  };
}

// The same notice as a box for the sidebar or popup.
export function seaStateBox() {
  const n = seaStateNotice();
  return n ? `<div class=note style="margin-top:0;color:${n.color};border-color:${n.color}">${n.text}</div>` : '';
}
const CONFIDENCE_TH = { high: 'สูง', medium: 'กลาง', low: 'ต่ำ' };

// What to say for each API `status` that carries no spots (contract section 4.2). Unknown statuses use the default.
const NO_SPOTS_TEXT = {
  no_run: 'ยังไม่มีผลคำนวณของวันนี้ ระบบจึงไม่แนะนำจุด',
  no_data: 'ไม่มีข้อมูลอุณหภูมิผิวน้ำ ไม่มีข้อมูลจึงไม่แนะนำจุด',
  no_eligible_cells: 'ไม่มีจุดที่ผ่านเงื่อนไขความปลอดภัยและมีข้อมูลครบ ระบบจึงไม่แนะนำจุด',
  withheld_sea_red: 'ทะเลอยู่ในระดับอันตรายสำหรับเรือเล็ก ระบบจึงไม่แนะนำจุด',
  withheld_legal_incomplete: 'ข้อมูลกฎหมายของพื้นที่ยังไม่ครบ ระบบจึงไม่แสดงจุดแนะนำ',
};
const NO_SPOTS_DEFAULT = 'ระบบไม่มีจุดแนะนำสำหรับพื้นที่นี้';

// Short title + sentence for an area that shows no spots, or null when it shows spots (or runs the plain demo).
export function noSpotsNotice() {
  switch (areaSpots.state) {
    case 'loading': return { title: 'กำลังโหลด', text: 'กำลังอ่านคำแนะนำจากระบบ' };
    case 'empty': return { title: 'ไม่มีจุดแนะนำ', text: NO_SPOTS_TEXT[areaSpots.status] || NO_SPOTS_DEFAULT };
    case 'error': return { title: 'อ่านข้อมูลไม่ได้', text: `อ่านคำแนะนำจากระบบไม่ได้ ระบบจึงไม่แสดงจุดแนะนำ (รหัส ${areaSpots.reason})` };
    default: return null;
  }
}

// The one confidence value for a spot. `legacy` is today's in-browser rule, used only when no API is configured.
export function confidenceText(marker, legacy) {
  if (marker.spot.api) return CONFIDENCE_TH[marker.spot.api.confidence] || CONFIDENCE_TH.low;
  if (isFallbackMarker(marker)) return CONFIDENCE_DEMO;
  return legacy;
}

export { DEMO_FALLBACK_LABEL, LEGAL_INCOMPLETE_LABEL };

// "n วัน" for a data age in whole days, or "ไม่มี" when the API gave none.
export const ageText = days => Number.isInteger(days) ? days + ' วัน' : 'ไม่มี';
