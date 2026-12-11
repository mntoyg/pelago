// Landing model client: GET /v1/landings/{provinces,estimate,ask} (contract: backend/API_CONTRACT.md, landing routes).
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

// A free question. The server decides what it means; this module only checks that the reply keeps the contract.
const ASK_LIST = { top_species: 'species', species_places: 'places', species_price: 'prices' };
const isPrice = p => isObj(p) && typeof p.province === 'string' && isNum(p.price_baht_per_kg) && Number.isInteger(p.price_year);
const ASK_ITEM = { species: validSpecies, places: p => isPrice(p) && isNum(p.tonnes_estimate), prices: isPrice };
const isName = v => v === null || typeof v === 'string';

function validAsk(b) {
  const u = b?.understood;
  if (!(isObj(b) && isObj(u) && isName(u.province) && isName(u.species) && (u.month === null || (Number.isInteger(u.month) && u.month >= 1 && u.month <= 12))
    && Array.isArray(b.missing) && b.missing.every(m => typeof m === 'string'))) return false;
  if (['need_more', 'not_understood', 'out_of_scope'].includes(b.status)) return true;
  const key = b.status === 'ok' && Object.hasOwn(ASK_LIST, b.intent) ? ASK_LIST[b.intent] : null;
  const items = key ? b.answer?.[key] : null;
  return Array.isArray(items) && items.length <= 80 && items.every(ASK_ITEM[key]);
}

// kind: 'ok' | 'need_more' | 'not_understood' | 'out_of_scope', or a refusal ('invalid', 'unavailable', 'busy', 'error').
export async function askQuestion(q) {
  const response = await getJson('/v1/landings/ask?' + new URLSearchParams({ q }));
  if (response.status !== 200) return refusal(response);
  return validAsk(response.body) ? { kind: response.body.status, answer: response.body } : { kind: 'error' };
}

export async function landingProvinces() {
  const response = await getJson('/v1/landings/provinces');
  if (response.status !== 200) return refusal(response);
  const b = response.body;
  const sound = isObj(b) && Array.isArray(b.provinces) && b.provinces.every(p => typeof p === 'string')
    && Array.isArray(b.data_years) && b.data_years.length === 2 && b.data_years.every(Number.isInteger);
  return sound ? { kind: 'ok', provinces: b.provinces, years: b.data_years } : { kind: 'error' };
}
