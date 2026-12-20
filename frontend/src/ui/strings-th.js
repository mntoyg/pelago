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

// Confidence reasons from the API are translated here; unknown codes are ignored instead of shown as API text.
export const CONFIDENCE_REASON_TH = {
  sst_missing: 'ไม่มีข้อมูลอุณหภูมิผิวน้ำ',
  sst_stale: 'ข้อมูลอุณหภูมิผิวน้ำเก่าเกินไป',
  sst_invalid: 'ข้อมูลอุณหภูมิผิวน้ำไม่ผ่านการตรวจสอบ',
  front_missing: 'ไม่มีข้อมูลแนวอุณหภูมิผิวน้ำ',
  front_invalid: 'ข้อมูลแนวอุณหภูมิผิวน้ำไม่ผ่านการตรวจสอบ',
  chl_missing: 'ไม่มีข้อมูลคลอโรฟิลล์',
  chl_stale: 'ข้อมูลคลอโรฟิลล์เก่าเกินไป',
  chl_invalid: 'ข้อมูลคลอโรฟิลล์ไม่ผ่านการตรวจสอบ',
  depth_missing: 'ไม่มีข้อมูลความลึก',
  depth_invalid: 'ข้อมูลความลึกไม่ผ่านการตรวจสอบ',
  no_verified_catch_logs: 'ยังไม่มีบันทึกผลจับที่ยืนยันแล้ว จึงจำกัดความเชื่อมั่น',
};

// One plain sentence per spot: what the score used, data ages, and API-reported confidence reasons.
// Inputs are numbers/codes from the API, never free-form API text.
export function whySentence({ sst, depth, moonIllumination, sstAge, chlAge, chlMissing = false, confidenceReasons = [] }) {
  const used = [`อุณหภูมิผิวน้ำ ${sst.toFixed(1)} °C`];
  if (depth != null) used.push(`ความลึก ${Math.round(depth)} ม.`);
  used.push(`ดวงจันทร์สว่าง ${Math.round(moonIllumination * 100)}%`);
  const age = d => (Number.isInteger(d) ? `${d} วัน` : 'ไม่ทราบอายุ');
  // No chlorophyll value: say so plainly instead of printing an "age" for data that does not exist.
  const ages = chlMissing
    ? `ข้อมูลอุณหภูมิอายุ ${age(sstAge)} · ยังไม่มีข้อมูลคลอโรฟิลล์`
    : `ข้อมูลอุณหภูมิอายุ ${age(sstAge)} คลอโรฟิลล์อายุ ${age(chlAge)}`;
  const reasons = Array.isArray(confidenceReasons)
    ? [...new Set(confidenceReasons.filter(code => Object.hasOwn(CONFIDENCE_REASON_TH, code) && !(chlMissing && code === 'chl_missing')))].map(code => CONFIDENCE_REASON_TH[code])
    : [];
  return `เหตุผล: คะแนนคิดจาก${used.join(' · ')} · ${ages}`
    + (reasons.length ? ` · ข้อจำกัดความเชื่อมั่น: ${reasons.join(' · ')}` : '');
}

// ---- Public frozen-day demo (task F1/F2). AI-written Thai, NOT yet read by a native speaker (F-47). ----
export const WAKING_TEXT = 'กำลังปลุกระบบข้อมูล ครั้งแรกอาจใช้เวลาถึง 1 นาที กรุณารอสักครู่';
export const frozenTitle = dateText => `ข้อมูลย้อนหลังของวันที่ ${dateText} ไม่ใช่ของวันนี้`;
export const FROZEN_DETAIL = 'เป็นผลคำนวณที่หยุดไว้เพื่อสาธิต ไม่ใช่การพยากรณ์ของวันนี้';
export const FROZEN_SPOTS_LABEL = 'จุดจากข้อมูลวันที่หยุดไว้';
export const FROZEN_CHIP_NOTE = 'ข้อมูลย้อนหลัง';
export const AREA_SCOPE = 'คำตอบในหน้านี้เป็นของพื้นที่: สัตหีบ ชลบุรี';
export const NOT_FOR_SELECTED = place => `คำตอบนี้ไม่ใช่ของ${place}ที่คุณเลือก`;
export const SEA_UNKNOWN_AT = place => `ยังไม่ทราบสภาพทะเลของ${place} ห้ามใช้ตัดสินใจออกเรือ`;
export const FROZEN_LAYER = 'ดัชนีจากข้อมูลย้อนหลัง';
export const FROZEN_SIDE_NOTE = 'คะแนนของจุดคิดจากข้อมูลย้อนหลังของวันที่หยุดไว้ สีคลอโรฟิลล์บนแผนที่มาจาก NASA MODIS Aqua และไม่ใช่ใบอนุญาตให้จับ';

// ---- Landing estimate panel (src/ui/landing-ai.js). AI-written Thai, NOT yet read by a native speaker (F-47). ----
export const LANDING_TEXT = {
  open: 'AI ปลาขึ้นท่า',
  openShort: 'AI ปลา',
  title: 'ถาม AI: สัตว์น้ำที่ขึ้นท่า',
  scope: 'ตอบได้เฉพาะเรื่องปริมาณสัตว์น้ำที่เรือประมงพาณิชย์นำขึ้นท่า ตามจังหวัดและเดือน',
  province: 'จังหวัด',
  provinceHint: 'เช่น ชลบุรี',
  month: 'เดือน (1–12)',
  ask: 'ถามโมเดล',
  close: 'ปิด',
  loading: 'กำลังถามโมเดล...',
  invalidTitle: 'ข้อมูลไม่ถูกต้อง (invalid input)',
  invalid: {
    province: 'ไม่มีจังหวัดนี้ในข้อมูล กรุณาเลือกหรือพิมพ์ชื่อจังหวัดเป็นภาษาไทย',
    month: 'เดือนต้องเป็นตัวเลข 1 ถึง 12',
    other: 'คำถามนี้ไม่ตรงรูปแบบที่โมเดลตอบได้',
  },
  empty: 'จังหวัดนี้ยังมีข้อมูลไม่พอสำหรับประมาณ',
  unavailable: 'ยังใช้โมเดลไม่ได้: เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ หรือเซิร์ฟเวอร์ไม่มีโมเดล',
  busy: 'ถามถี่เกินไป กรุณารอสักครู่แล้วลองใหม่',
  error: 'คำตอบจากเซิร์ฟเวอร์ผิดรูปแบบ จึงไม่แสดงผล',
  qLabel: 'พิมพ์คำถาม',
  qAsk: 'ถาม',
  examplesLabel: 'ตัวอย่างคำถาม (แตะเพื่อถาม)',
  examples: ['ชลบุรี เดือนธันวาคม ได้ปลาอะไรเยอะ', 'หมึกกล้วยเดือนธันวาคม ขึ้นท่าจังหวัดไหนเยอะ', 'ราคาปลากะตักที่ระยองเท่าไร'],
  understood: 'เข้าใจคำถามว่า',
  fields: { province: 'จังหวัด', month: 'เดือน', species: 'ชนิดสัตว์น้ำ' },
  needMore: list => `ยังขาด: ${list} · พิมพ์เพิ่มในคำถาม หรือกรอกช่องด้านล่าง`,
  notUnderstood: 'ยังไม่เข้าใจคำถามนี้ ลองแตะตัวอย่างคำถามด้านบน',
  outOfScope: 'โมเดลนี้รู้เฉพาะปริมาณสัตว์น้ำที่ขึ้นท่า ตอบเรื่องอื่นไม่ได้',
  toGo: 'ดูหน้า “วันนี้ออกเรือไหม”',
  askInvalid: 'กรุณาพิมพ์คำถาม 1–200 ตัวอักษร',
  placesTitle: species => `จังหวัดที่${species}ขึ้นท่ามาก`,
  pricesTitle: species => `ราคา${species}`,
  tonnes: n => `ประมาณ ${n} ตัน`,
  noData: 'ไม่มีข้อมูลสำหรับคำถามนี้',
  noneThere: (species, province) => `ในข้อมูลไม่มี${species}ขึ้นท่าที่จังหวัด${province}`,
  noPrice: species => `ไม่มีข้อมูลราคาของ${species}`,
  months: ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'],
  heading: (province, month) => `จังหวัด${province} · เดือน${month}`,
  basis: years => `ค่าประมาณของเดือนทั่วไป จากข้อมูลปี ${years} ไม่ใช่พยากรณ์ของปีนี้`,
  amount: (estimate, low, high) => `ประมาณ ${estimate} ตัน (เคยพบ ${low}–${high} ตัน)`,
  price: (baht, year) => `ราคาประมาณ ${baht} บาท/กก. (ข้อมูลปี ${year})`,
  measured: (year, model, baseline, top5) => `ทดสอบกับปี ${year}: คลาดเฉลี่ย ${model} ตันต่อชนิดต่อเดือน (วิธีง่าย ${baseline} ตัน) · ทาย 5 อันดับแรกตรง ${top5}%`,
  baseline: 'ใช้ค่าอ้างอิงอย่างง่าย เพราะโมเดลไม่ชนะในการทดสอบ',
  limits: 'ข้อจำกัด: เฉพาะประมงพาณิชย์ · เป็นจังหวัดที่นำขึ้นท่า ไม่ใช่จุดจับปลา · ไม่ใช่คำสัญญาว่าจะจับได้',
};
