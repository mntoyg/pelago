// Small shared helpers.

export const DEG = Math.PI / 180;

// Shorthand for document.querySelector.
export const $ = selector => document.querySelector(selector);

// Whole number with Thai-locale digit grouping (used for baht and litres).
export const fm = n => Math.round(n).toLocaleString('th-TH');

// A calendar date 'YYYY-MM-DD' as a Thai (Buddhist era) date, independent of the viewer's time zone.
export const thaiDate = isoDate => new Date(isoDate + 'T00:00:00Z')
  .toLocaleDateString('th-TH-u-ca-buddhist', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// One decimal place.
export const f1 = n => n.toFixed(1);

// Text typed by a person (a pier, a pin name) goes into the page as text, never as markup.
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
