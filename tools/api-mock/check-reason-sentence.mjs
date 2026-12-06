// Check of the one-sentence reason in the spot card when chlorophyll is missing (UI polish):
//
//     node tools/api-mock/check-reason-sentence.mjs
//
// No network, no framework. With a null chlorophyll value the sentence must say plainly that chlorophyll data is
// missing (once) and must not print an "age" for it; with a value it keeps the age. Exits 1 on the first violation.
import assert from 'node:assert/strict';

globalThis.matchMedia = () => ({ matches: false });
globalThis.location = { search: '' };
const { spotSentence } = await import('../../frontend/src/ui/area-text.js');

const spot = (chl, chlAge, reasons) => ({
  signal: { sst: 29.3, chl, depth: 31, moon: { ill: 0.38 } },
  api: { ageDays: { sst: 1, chl: chlAge }, confidenceReasons: reasons },
});
const count = (text, part) => text.split(part).length - 1;
const fail = message => { console.error('FAIL ' + message); process.exit(1); };
const pass = message => console.log('ok   ' + message);

function check(name, fn) { try { fn(); pass(name); } catch (e) { fail(`${name}: ${e.message}`); } }

check('chlorophyll null: says it is missing, once, with no age for it', () => {
  const text = spotSentence(spot(null, null, ['chl_missing', 'no_verified_catch_logs']));
  assert.equal(count(text, 'ยังไม่มีข้อมูลคลอโรฟิลล์'), 1, text);
  assert.equal(count(text, 'ไม่มีข้อมูลคลอโรฟิลล์'), 1, 'the same fact must not be printed twice: ' + text);
  assert.ok(!text.includes('ไม่ทราบอายุ'), text);
  assert.ok(!text.includes('คลอโรฟิลล์อายุ'), text);
  assert.ok(text.includes('ยังไม่มีบันทึกผลจับที่ยืนยันแล้ว'), 'other reasons stay: ' + text);
});
check('chlorophyll null without any reason code: still says it is missing', () => {
  const text = spotSentence(spot(null, null, []));
  assert.equal(count(text, 'ยังไม่มีข้อมูลคลอโรฟิลล์'), 1, text);
  assert.ok(!text.includes('ไม่ทราบอายุ'), text);
});
check('chlorophyll present: keeps its age', () => {
  const text = spotSentence(spot(0.8, 3, []));
  assert.ok(text.includes('คลอโรฟิลล์อายุ 3 วัน'), text);
  assert.ok(!text.includes('ยังไม่มีข้อมูลคลอโรฟิลล์'), text);
});
console.log('reason-sentence check passed');
