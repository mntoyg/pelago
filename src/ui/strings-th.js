// NEW Thai wording of the local-UI work (task FE-3), kept in ONE place so a native speaker who knows fishing can read
// it all and approve or change it. Status of every string here: WRITTEN BY AN AI, NOT YET APPROVED BY A NATIVE SPEAKER.
// (Older strings are elsewhere: src/config.js labels, src/ui/area-text.js, and the screens in src/ui/views.js.)
// Rules for the wording: plain words, no promise of fish, no sentence that reads as "go to sea".

// Shown for an API spot instead of the old "distance from port: -" row. The area config has no ports yet, so there is
// no port name or distance to give; when the API adds such a field this row can show it.
export const NO_PLACE_NAME = 'จุดนี้เป็นช่องตารางกว้างราว 5 กม. ไม่มีชื่อสถานที่ และยังไม่มีข้อมูลระยะจากท่าเรือ';

// Area sea-state banner (before any spot). Levels: green, yellow, red.
export const SEA_BANNER = {
  red: ['ทะเลอยู่ระดับอันตราย ไม่ควรออกเรือ', 'จุดด้านล่างเป็นเพียงการจัดอันดับสภาพทะเล ไม่ใช่คำแนะนำให้ออกเรือ'],
  yellow: ['ทะเลอยู่ระดับระวัง', 'ตรวจคลื่น ลม และประกาศทางการก่อนตัดสินใจเสมอ จุดด้านล่างไม่ใช่คำแนะนำให้ออกเรือ'],
  green: ['ทะเลต่ำกว่าเกณฑ์ระวังของเรือเล็ก', 'ยังต้องตรวจประกาศทางการก่อนออกเรือ จุดด้านล่างไม่ใช่คำแนะนำให้ออกเรือ'],
};

// Banner under the legal label (the label itself is LEGAL_INCOMPLETE_LABEL in src/config.js).
export const LEGAL_BANNER_DETAIL = 'ระบบยังไม่ได้ตรวจเขตห้ามจับ ฤดูปิดอ่าว และเขตอนุรักษ์ จุดเหล่านี้ไม่ใช่สัญญาณให้ออกเรือ';

// Credit line on the satellite-data screen for the backend's boundary data (Marine Regions, CC BY 4.0) and the
// coastline (Natural Earth). English on purpose: it is a licence credit and must read exactly like this.
export const DATA_ATTRIBUTION = 'Marine boundaries: Flanders Marine Institute (VLIZ), Maritime Boundaries Geodatabase (Marine Regions), CC BY 4.0. Coastline: Natural Earth. Not a legal boundary.';

// "How to read this" panel.
export const HOW_TO_READ = {
  title: 'วิธีอ่านค่าเหล่านี้',
  items: [
    'FSI คือคะแนนจัดอันดับสภาพทะเลของแต่ละจุด 0 ถึง 100 ไม่ใช่จำนวนปลาที่จะจับได้ และไม่รับประกันว่าจะมีปลา',
    'ความเชื่อมั่น บอกว่าข้อมูลที่ใช้คิดคะแนนครบและสดแค่ไหน ยังไม่ได้ตรวจกับผลจับจริง',
    'อายุข้อมูล คือจำนวนวันตั้งแต่ดาวเทียมวัดค่านั้น ยิ่งเก่า คะแนนยิ่งเชื่อได้น้อยลง',
    'ก่อนออกเรือ ตรวจประกาศเตือนภัยทางการและสภาพทะเลจริงทุกครั้ง',
  ],
};

// One plain sentence per spot: what the score was built from, how old the data is, what is missing.
// Inputs are numbers from the API (never free text): sst, depth, moon illumination 0..1, ages in days (or null).
export function whySentence({ sst, depth, moonIllumination, sstAge, chlAge, chlMissing, depthMissing }) {
  const used = [`อุณหภูมิผิวน้ำ ${sst.toFixed(1)} °C`];
  if (!depthMissing) used.push(`ความลึก ${Math.round(depth)} ม.`);
  used.push(`ดวงจันทร์สว่าง ${Math.round(moonIllumination * 100)}%`);
  const age = d => (Number.isInteger(d) ? `${d} วัน` : 'ไม่ทราบอายุ');
  const ages = chlMissing ? `ข้อมูลอุณหภูมิอายุ ${age(sstAge)}` : `ข้อมูลอุณหภูมิอายุ ${age(sstAge)} คลอโรฟิลล์อายุ ${age(chlAge)}`;
  const missing = [];
  if (chlMissing) missing.push('คลอโรฟิลล์ (เมฆบังหรือยังไม่มีข้อมูล)');
  if (depthMissing) missing.push('ความลึก');
  return `เหตุผล: คะแนนคิดจาก${used.join(' · ')} · ${ages}` + (missing.length ? ` · ข้อมูลที่ยังไม่มี: ${missing.join(' · ')}` : ' · ไม่มีข้อมูลที่ขาด');
}
