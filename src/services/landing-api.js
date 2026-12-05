// Landing estimate client: GET /v1/landings/{provinces,estimate} (contract: backend/API_CONTRACT.md, landing routes).
// Pure data access: no DOM. The server is the only judge of the user's input; this module only reports its verdict.
//
// Result kinds: 'ok', 'empty' (known province, nothing to estimate), 'invalid' (the input; `param` says which),
// 'unavailable' (network, 5xx, or a server without the model), 'busy' (rate limit), 'error' (anything else).
// A body that does not match the contract is 'error', never an answer.
import { API_TIMEOUT_MS } from '../config.js';
import { configuredBase } from './api.js';

const isNum = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const SPECIES_NUMBERS = ['tonnes_estimate', 'tonnes_min', 'tonnes_max', 'price_baht_per_kg'];

async function getJson(path) {
  const base = configuredBase();
  if (!base) return { status: 0, body: null };
  try {
    const response = await fetch(base + path, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(API_TIMEOUT_MS) });
    return { status: response.status, body: await response.json().catch(() => null) };
  } catch (e) { return { status: 0, body: null }; }
}

function refusal({ status, body }) {
  const code = isObj(body) ? body.code : '';
  if (status === 422) {
    const param = Array.isArray(body?.errors) ? body.errors[0]?.param : '';
    return { kind: 'invalid', param: param === 'month' || param === 'province' ? param : 'other' };
  }
  if (status === 404 && code === 'province_not_found') return { kind: 'invalid', param: 'province' };
  if (status === 429) return { kind: 'busy' };
  if (status === 0 || status >= 500 || status === 404) return { kind: 'unavailable' };
  return { kind: 'error' };
}

function validSpecies(s) {
  return isObj(s) && typeof s.name_th === 'string' && SPECIES_NUMBERS.every(k => isNum(s[k])) && Number.isInteger(s.price_year);
}

export async function askLanding(province, month) {
  const response = await getJson('/v1/landings/estimate?' + new URLSearchParams({ province, month }));
  if (response.status !== 200) return refusal(response);
  const b = response.body, t = b?.test;
  const sound = isObj(b) && typeof b.province === 'string' && Number.isInteger(b.month) && ['ridge', 'baseline'].includes(b.method)
    && Array.isArray(b.species) && b.species.length <= 5 && b.species.every(validSpecies)
    && isObj(t) && Number.isInteger(t.year) && [t.mae_model, t.mae_baseline, t.top5_overlap].every(isNum);
  if (!sound) return { kind: 'error' };
  return { kind: b.species.length ? 'ok' : 'empty', answer: b };
}

export async function landingProvinces() {
  const response = await getJson('/v1/landings/provinces');
  if (response.status !== 200) return refusal(response);
  const b = response.body;
  const sound = isObj(b) && Array.isArray(b.provinces) && b.provinces.every(p => typeof p === 'string')
    && Array.isArray(b.data_years) && b.data_years.length === 2 && b.data_years.every(Number.isInteger);
  return sound ? { kind: 'ok', provinces: b.provinces, years: b.data_years } : { kind: 'error' };
}
