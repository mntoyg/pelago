// Check of the landing estimate client (src/services/landing-api.js): what each server answer becomes on screen.
//
//     node tools/api-mock/check-landing.mjs
//
// No browser, no network: fetch is a stub. A wrong input must read as "invalid", a missing model as "unavailable",
// and a body that does not match the contract as "error", never as an answer. All bodies are ILLUSTRATIVE test data.
// Prints one line per case, exits 1 on the first violation.
import assert from 'node:assert/strict';

globalThis.location = { search: '?api=http://127.0.0.1:8000' };
const { askLanding } = await import('../../frontend/src/services/landing-api.js');

const species = { name_th: 'ปลาทดสอบ', tonnes_estimate: 12.5, tonnes_min: 3, tonnes_max: 20, price_baht_per_kg: 40, price_year: 2023 };
const good = { province: 'จังหวัดก', month: 3, method: 'ridge', basis: 'typical month', species: [species],
  test: { year: 2023, mae_model: 1, mae_baseline: 2, top5_overlap: 0.5 }, limits: [] };
const problem = (code, param) => ({ code, errors: param ? [{ param, code: 'invalid_format', message: 'x' }] : [] });

let asked = '';
const reply = (status, body) => { globalThis.fetch = async url => { asked = String(url); return { status, json: async () => body }; }; };

const cases = [
  ['a good answer', 200, good, 'ok'],
  ['no species for the province', 200, { ...good, species: [] }, 'empty'],
  ['bad month', 422, problem('validation_error', 'month'), 'invalid'],
  ['empty province', 422, problem('validation_error', 'province'), 'invalid'],
  ['unknown province', 404, problem('province_not_found'), 'invalid'],
  ['an older API without the route', 404, problem('not_found'), 'unavailable'],
  ['no model on the server', 503, problem('model_unavailable'), 'unavailable'],
  ['rate limited', 429, problem('rate_limited'), 'busy'],
  ['six species', 200, { ...good, species: Array(6).fill(species) }, 'error'],
  ['negative tonnes', 200, { ...good, species: [{ ...species, tonnes_estimate: -1 }] }, 'error'],
  ['tonnes as text', 200, { ...good, species: [{ ...species, tonnes_max: '<img src=x>' }] }, 'error'],
  ['body is not an object', 200, null, 'error'],
  ['unexpected status', 302, null, 'error'],
];
for (const [name, status, body, kind] of cases) {
  reply(status, body);
  const result = await askLanding('จังหวัดก', '3');
  assert.equal(result.kind, kind, `${name}: ${JSON.stringify(result)}`);
  console.log('ok   ' + name + ' -> ' + kind);
}

reply(422, problem('validation_error', 'month'));
assert.equal((await askLanding('x', '13')).param, 'month');
reply(404, problem('province_not_found'));
assert.equal((await askLanding('what should I cook', '1')).param, 'province');
await askLanding('a&month=9#', '1&x=2');
assert.equal(new URL(asked).searchParams.get('province'), 'a&month=9#');
assert.equal(new URL(asked).searchParams.get('month'), '1&x=2');
assert.equal([...new URL(asked).searchParams].length, 2);
console.log('ok   user text cannot add query parameters');
globalThis.fetch = async () => { throw new TypeError('network down'); };
assert.equal((await askLanding('จังหวัดก', '3')).kind, 'unavailable');
console.log('ok   network failure -> unavailable');
console.log('landing check passed');
