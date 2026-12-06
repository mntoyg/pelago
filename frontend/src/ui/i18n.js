// Language switch. English strings live in src/ui/i18n-en.js. Thai strings use the same keys.
import { EN, SEA_EN } from './i18n-en.js';
import { TH } from './i18n-th.js';
import { moonPhase } from '../services/marine-data.js';
import { PROVINCE_EN } from './strings-en.js';

const THAI = /[\u0E00-\u0E7F]/;
let current = 'th';
try { if (localStorage.getItem('pelago-lang') === 'en') current = 'en'; } catch (e) { /* private mode */ }

const table = () => current === 'en' ? EN : TH;

export function lang() { return current; }

export function t(key, vars) {
  const value = table()[key] != null ? table()[key] : (TH[key] != null ? TH[key] : key);
  if (!vars) return value;
  return value.replace(/\{(\w+)\}/g, (_, name) => vars[name] == null ? '' : String(vars[name]));
}

export function setLang(next) {
  current = next === 'en' ? 'en' : 'th';
  try { localStorage.setItem('pelago-lang', current); } catch (e) { /* ignore */ }
  document.documentElement.lang = current === 'en' ? 'en' : 'th';
}

// In English mode, never let a Thai data string reach the page.
export function latin(text, fallback) {
  if (text == null) return '';
  const s = String(text);
  if (current === 'th' || !THAI.test(s)) return s;
  if (Object.hasOwn(PROVINCE_EN, s)) return PROVINCE_EN[s];   // a Thai coastal province has an English name
  return fallback == null ? t('place.local') : fallback;
}

export function seaLabel(index, thaiName) {
  if (current === 'en') return SEA_EN[index] || 'Sea';
  return thaiName;
}

export function moonLine() {
  const m = moonPhase();
  const n = Math.round(m.ill * 100);
  let name;
  if (m.ph < 0.0625 || m.ph > 0.9375) name = t('moon.new');
  else if (m.ph < 0.4375) name = t('moon.wax', { n: Math.max(1, Math.round(m.age)) });
  else if (m.ph < 0.5625) name = t('moon.full');
  else name = t('moon.wane', { n: Math.max(1, Math.round(m.age - 14.77)) });
  return name + ' · ' + t('moon.ill', { n });
}

export function netLine(state, when) {
  if (state === 'live') return `<p class="net live"><b>${t('net.live')}</b> ${when || ''}</p>`;
  if (state === 'failed') return `<p class="net fail"><b>${t('net.failed')}</b> <button type="button" class="retry" onclick="retryWx()">${t('net.retry')}</button></p>`;
  if (state === 'unset') return `<p class="net unset"><b>${t('net.unset')}</b></p>`;
  return `<p class="net wait"><b>${t('net.loading')}</b></p>`;
}

export function sameKeys() {
  const a = Object.keys(EN), b = new Set(Object.keys(TH));
  return a.filter(k => !b.has(k)).concat([...b].filter(k => !Object.hasOwn(EN, k)));
}
