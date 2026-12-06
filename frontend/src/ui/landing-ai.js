// The "AI: landed seafood" panel: a province and a month in, the model's typical-month estimate out, or a plain
// "invalid input". Mounted only when a backend API is configured. Self-contained (own button, dialog and styles) so
// it does not touch the screens in views.js. Nothing from a response or from the user reaches innerHTML.
import { askLanding, landingProvinces } from '../services/landing-api.js';
import { isApiConfigured } from '../services/api.js';
import { LANDING_TEXT as T } from './strings-th.js';

const CSS = `
.lai-open{margin-left:8px;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid var(--ac);background:var(--ac);color:var(--on-accent);font:inherit;font-weight:700;cursor:pointer;white-space:nowrap}
.lai{margin:auto;width:min(94vw,460px);max-height:90vh;overflow:auto;padding:18px;border-radius:16px;border:1px solid var(--field-border);background:var(--panel-bg);color:var(--tx);font:inherit}
.lai::backdrop{background:rgba(2,10,14,.72)}
.lai h2{margin:0 0 4px;font-size:1.15rem}
.lai p{margin:6px 0;line-height:1.5}
.lai .mu{color:var(--mu);font-size:.85rem}
.lai form{display:grid;grid-template-columns:1fr 110px;gap:10px;margin:12px 0}
.lai label{display:grid;gap:4px;font-size:.85rem}
.lai input{min-height:44px;width:100%;box-sizing:border-box;padding:0 10px;border-radius:10px;border:1px solid var(--field-border);background:var(--field-bg);color:var(--tx);font:inherit}
.lai button{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid var(--field-border);background:var(--field-bg);color:var(--tx);font:inherit;cursor:pointer}
.lai button[type=submit]{grid-column:1/-1;background:var(--ac);border-color:var(--ac);color:var(--on-accent);font-weight:700}
.lai :focus-visible,.lai-open:focus-visible{outline:3px solid var(--tx);outline-offset:2px}
.lai ol{margin:8px 0;padding-left:22px}
.lai li{margin:8px 0}
.lai .bad{border:1px solid #f87171;background:rgba(127,29,29,.45);border-radius:12px;padding:10px 12px}
`;

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const para = (text, className = '') => el('p', { textContent: text, className });
const number = v => v.toLocaleString('th-TH', { maximumFractionDigits: 1 });

function render(box, result, years) {
  if (result.kind === 'invalid') {
    box.replaceChildren(el('div', { className: 'bad' }, el('strong', { textContent: T.invalidTitle }), para(T.invalid[result.param]), para(T.scope, 'mu')));
    return;
  }
  if (result.kind !== 'ok') { box.replaceChildren(para(T[result.kind])); return; }
  const { answer } = result, t = answer.test;
  const items = answer.species.map(s => el('li', {},
    el('strong', { textContent: s.name_th }),
    el('div', { textContent: T.amount(number(s.tonnes_estimate), number(s.tonnes_min), number(s.tonnes_max)) }),
    el('div', { className: 'mu', textContent: T.price(number(s.price_baht_per_kg), s.price_year + 543) })));
  box.replaceChildren(
    para(T.heading(answer.province, T.months[answer.month - 1])),
    para(T.basis(years ? years.map(y => y + 543).join('–') : ''), 'mu'),
    el('ol', {}, ...items),
    para(T.measured(t.year + 543, number(t.mae_model), number(t.mae_baseline), Math.round(t.top5_overlap * 100)), 'mu'),
    ...(answer.method === 'baseline' ? [para(T.baseline, 'mu')] : []),
    para(T.limits, 'mu'));
}

export function mountLandingAi() {
  const header = document.querySelector('header');
  if (!header || !isApiConfigured()) return;

  const province = el('input', { name: 'province', autocomplete: 'off', placeholder: T.provinceHint });
  province.setAttribute('list', 'lai-provinces');
  const month = el('input', { name: 'month', autocomplete: 'off', inputMode: 'numeric', placeholder: '1–12' });
  const list = el('datalist', { id: 'lai-provinces' });
  const output = el('div');
  output.setAttribute('aria-live', 'polite');
  const submit = el('button', { type: 'submit', textContent: T.ask });
  const form = el('form', { noValidate: true }, el('label', { textContent: T.province }, province), el('label', { textContent: T.month }, month), submit, list);
  const close = el('button', { type: 'button', textContent: T.close });
  const dialog = el('dialog', { className: 'lai' }, el('h2', { id: 'lai-title', textContent: T.title }), para(T.scope, 'mu'), form, output, close);
  dialog.setAttribute('aria-labelledby', 'lai-title');
  const open = el('button', { type: 'button', className: 'lai-open', textContent: T.open });

  let years = null, latest = 0;
  open.addEventListener('click', async () => {
    dialog.showModal();
    if (years) return;
    const known = await landingProvinces();
    if (known.kind !== 'ok') { render(output, known); return; }
    years = known.years;
    list.replaceChildren(...known.provinces.map(value => el('option', { value })));
  });
  close.addEventListener('click', () => dialog.close());
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const turn = ++latest;
    submit.disabled = true;
    output.replaceChildren(para(T.loading));
    const result = await askLanding(province.value, month.value.trim());
    submit.disabled = false;
    if (turn === latest) render(output, result, years);
  });

  document.head.append(el('style', { textContent: CSS }));
  header.append(open);
  document.body.append(dialog);
}
