// Picks the wording table for the current language: strings-th.js (the source of truth) or strings-en.js.
import * as TH from './strings-th.js';
import * as EN from './strings-en.js';
import { lang } from './i18n.js';

export const S = () => (lang() === 'en' ? EN : TH);
