// No-network regression for translating API confidence reasons into the Thai spot explanation.
import assert from 'node:assert/strict';

globalThis.location = { search: '?api=http://127.0.0.1:8010' };
globalThis.matchMedia = () => ({ matches: false });

let responseBody;
globalThis.fetch = async () => new Response(JSON.stringify(responseBody), {
  status: 200,
  headers: { 'Content-Type': 'application/json' },
});

const { fetchAreaSpots } = await import('../../frontend/src/services/api.js?confidence-reasons-test');
const { spotSentence } = await import('../../frontend/src/ui/area-text.js?confidence-reasons-test');

const spot = reasons => ({
  rank: 1,
  position: { lat: 12.325, lon: 100.925 },
  fsi: 72,
  confidence: 'medium',
  legal_status: 'complete',
  ...(reasons === undefined ? {} : { confidence_reasons: reasons }),
  observations: {
    sst: { value: 29.3, observed_at: '2026-11-30T09:00:00Z', age_days: 1 },
    front: { value: 0.02, observed_at: '2026-11-30T09:00:00Z', age_days: 1 },
    chl: { value: 0.8, observed_at: '2026-11-30T09:00:00Z', age_days: 1, product: 'daily' },
    depth: { value: 31, observed_at: null, age_days: null },
    moon: { phase: 0.3, age_days: 9.2, illumination: 0.38 },
  },
});

async function sentenceFor(reasons) {
  responseBody = {
    area_id: 'th-chonburi-coast',
    boat_class: 'small',
    status: 'ok',
    generated_at: '2026-11-30T09:00:00Z',
    area_sea_state: { level: 'green', reason_code: 'calm' },
    spots: [spot(reasons)],
  };
  const result = await fetchAreaSpots();
  assert.equal(result.kind, 'ok');
  return spotSentence(result.spots[0]);
}

const cases = [
  ['sst_missing', 'ไม่มีข้อมูลอุณหภูมิผิวน้ำ'],
  ['sst_stale', 'ข้อมูลอุณหภูมิผิวน้ำเก่าเกินไป'],
  ['front_missing', 'ไม่มีข้อมูลแนวอุณหภูมิผิวน้ำ'],
  ['front_invalid', 'ข้อมูลแนวอุณหภูมิผิวน้ำไม่ผ่านการตรวจสอบ'],
  ['chl_missing', 'ไม่มีข้อมูลคลอโรฟิลล์'],
  ['chl_stale', 'ข้อมูลคลอโรฟิลล์เก่าเกินไป'],
  ['chl_invalid', 'ข้อมูลคลอโรฟิลล์ไม่ผ่านการตรวจสอบ'],
  ['depth_missing', 'ไม่มีข้อมูลความลึก'],
  ['depth_invalid', 'ข้อมูลความลึกไม่ผ่านการตรวจสอบ'],
  ['sst_invalid', 'ข้อมูลอุณหภูมิผิวน้ำไม่ผ่านการตรวจสอบ'],
  ['no_verified_catch_logs', 'ยังไม่มีบันทึกผลจับที่ยืนยันแล้ว'],
];

for (const [code, expected] of cases) {
  const sentence = await sentenceFor([code]);
  assert.ok(sentence.includes(expected), `${code} was not translated from confidence_reasons`);
  assert.ok(!sentence.includes('ไม่มีข้อมูลที่ขาด'), `${code} must not be described as having no missing data`);
  console.log(`ok ${code}`);
}

const empty = await sentenceFor([]);
assert.ok(!empty.includes('ไม่มีข้อมูลที่ขาด'), 'empty confidence_reasons must not claim no missing data');
assert.ok(!empty.includes('ข้อมูลที่ลดความเชื่อมั่น'), 'empty confidence_reasons must not invent a reason');
console.log('ok empty confidence_reasons');

const absent = await sentenceFor(undefined);
assert.ok(!absent.includes('ไม่มีข้อมูลที่ขาด'), 'absent confidence_reasons must not claim no missing data');
console.log('ok absent confidence_reasons');

const unknown = '<img src=x onerror=alert(1)>';
const unknownSentence = await sentenceFor([unknown]);
assert.ok(!unknownSentence.includes(unknown), 'unknown API reason text must never be rendered');
console.log('ok unknown confidence reason is ignored');
