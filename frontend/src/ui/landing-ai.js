// The "AI: landed seafood" panel: a typed question, or a province and a month, in; the model's answer out, or a plain
// "invalid input". Mounted only when a backend API is configured. Self-contained (own button, dialog and styles) so
// it does not touch the screens in views.js. Nothing from a response or from the user reaches innerHTML.
import { askLanding, askQuestion, landingProvinces } from '../services/landing-api.js';
import { isApiConfigured } from '../services/api.js';
import { S } from './strings.js';
import { lang } from './i18n.js';
import { PROVINCE_EN, SPECIES_EN, SPECIES_UNKNOWN } from './strings-en.js';

// The wording follows the language switch (Thai is the source of truth, English is the twin in strings-en.js).
const T = () => S().LANDING_TEXT;
const en = () => lang() === 'en';
// The landing API only knows Thai province names: an English name picked or typed in English mode is sent as its Thai name.
const toThai = value => {
  const typed = value.trim().toLowerCase();
  return Object.keys(PROVINCE_EN).find(thai => PROVINCE_EN[thai].toLowerCase() === typed) || value;
};
const shownProvince = thai => (en() ? PROVINCE_EN[thai] || 'The selected' : thai);
const shownSpecies = nameTh => (en() ? SPECIES_EN[nameTh] || SPECIES_UNKNOWN : nameTh);
const shownYear = year => (en() ? year : year + 543);
const listedProvince = thai => (en() ? PROVINCE_EN[thai] || 'Unlisted province' : thai);

const CSS = `
.lai-short{display:none}
@media (max-width:420px){.lai-full{display:none}.lai-short{display:inline}}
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
.lai form.lai-q{grid-template-columns:1fr}
.lai .lai-examples{display:flex;flex-wrap:wrap;gap:8px}
.lai button.lai-example{text-align:left;line-height:1.4;padding:6px 12px;font-size:.85rem}
.lai .lai-answer:not(:empty){border-bottom:1px solid var(--field-border);padding-bottom:6px}
`;

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const para = (text, className = '') => el('p', { textContent: text, className });
const number = v => v.toLocaleString(en() ? 'en-GB' : 'th-TH', { maximumFractionDigits: 1 });
const priceLine = item => el('div', { className: 'mu', textContent: T().price(number(item.price_baht_per_kg), shownYear(item.price_year)) });
const speciesItem = s => el('li', {},
  el('strong', { textContent: shownSpecies(s.name_th) }),
  el('div', { textContent: T().amount(number(s.tonnes_estimate), number(s.tonnes_min), number(s.tonnes_max)) }),
  priceLine(s));

// What the server understood, in the panel's language. Only the fields it filled.
function understoodLine({ province, month, species }) {
  const parts = [
    province !== null && `${T().fields.province}: ${listedProvince(province)}`,
    month !== null && `${T().fields.month}: ${T().months[month - 1]}`,
    species !== null && `${T().fields.species}: ${shownSpecies(species)}`,
  ].filter(Boolean);
  return parts.length ? [para(`${T().understood} · ${parts.join(' · ')}`, 'mu')] : [];
}

// The answer list of an 'ok' reply, by intent. Every item was checked by the client.
function answerNodes({ intent, understood: u, answer }, years) {
  const name = u.species !== null ? shownSpecies(u.species) : T().fields.species;
  if (intent === 'top_species') {
    return answer.species.length ? [
      ...(years ? [para(T().basis(years.map(shownYear).join('–')), 'mu')] : []),
      el('ol', {}, ...answer.species.map(speciesItem))] : [para(T().noData)];
  }
  const places = intent === 'species_places';
  const items = (places ? answer.places : answer.prices).map(item => el('li', {},
    el('strong', { textContent: listedProvince(item.province) }),
    ...(places ? [el('div', { textContent: T().tonnes(number(item.tonnes_estimate)) })] : []),
    priceLine(item)));
  if (items.length) return [para((places ? T().placesTitle : T().pricesTitle)(name)), el('ol', {}, ...items)];
  // An empty list is an answer too: nothing landed in the asked province, or no price for the species.
  if (!places) return [para(T().noPrice(name))];
  return [para(u.province !== null ? T().noneThere(name, listedProvince(u.province)) : T().noData)];
}

function render(box, result, years) {
  if (result.kind === 'invalid') {
    box.replaceChildren(el('div', { className: 'bad' }, el('strong', { textContent: T().invalidTitle }), para(T().invalid[result.param]), para(T().scope, 'mu')));
    return;
  }
  if (result.kind !== 'ok') { box.replaceChildren(para(T()[result.kind])); return; }
  const { answer } = result, t = answer.test;
  const items = answer.species.map(speciesItem);
  box.replaceChildren(
    para(T().heading(shownProvince(answer.province), T().months[answer.month - 1])),
    para(T().basis(years ? years.map(shownYear).join('–') : ''), 'mu'),
    el('ol', {}, ...items),
    para(T().measured(shownYear(t.year), number(t.mae_model), number(t.mae_baseline), Math.round(t.top5_overlap * 100)), 'mu'),
    ...(answer.method === 'baseline' ? [para(T().baseline, 'mu')] : []),
    para(T().limits, 'mu'));
}

export function mountLandingAi() {
  const header = document.querySelector('header');
  if (!header || !isApiConfigured()) return;

  const province = el('input', { name: 'province', autocomplete: 'off' });
  province.setAttribute('list', 'lai-provinces');
  const month = el('input', { name: 'month', autocomplete: 'off', inputMode: 'numeric', placeholder: '1–12' });
  const list = el('datalist', { id: 'lai-provinces' });
  const output = el('div');
  output.setAttribute('aria-live', 'polite');
  const submit = el('button', { type: 'submit' });
  const provinceText = document.createTextNode(''), monthText = document.createTextNode('');
  const provinceLabel = el('label', {}, provinceText, province), monthLabel = el('label', {}, monthText, month);
  const form = el('form', { noValidate: true }, provinceLabel, monthLabel, submit, list);
  const close = el('button', { type: 'button' });
  const title = el('h2', { id: 'lai-title' }), scope = para('', 'mu');
  // The question box: one text field and three examples, above the province and month form.
  const question = el('input', { type: 'text', name: 'q', maxLength: 200, autocomplete: 'off' });
  const questionText = document.createTextNode('');
  const askButton = el('button', { type: 'submit' });
  const askForm = el('form', { noValidate: true, className: 'lai-q' }, el('label', {}, questionText, question), askButton);
  const examplesText = para('', 'mu');
  const examples = [0, 1, 2].map(() => el('button', { type: 'button', className: 'lai-example' }));
  const answered = el('div', { className: 'lai-answer' });
  answered.setAttribute('aria-live', 'polite');
  const dialog = el('dialog', { className: 'lai' }, title, scope, askForm, examplesText, el('div', { className: 'lai-examples' }, ...examples), answered, form, output, close);
  dialog.setAttribute('aria-labelledby', 'lai-title');
  const open = el('button', { type: 'button', className: 'lai-open' });

  let years = null, latest = 0, known = null;
  // Texts of the panel in the current language; runs once now and again when the language switch changes <html lang>.
  const paint = () => {
    // A narrow phone shows the short label (the full one would push the header past the screen); the name stays full.
    open.replaceChildren(el('span', { className: 'lai-full', textContent: T().open }), el('span', { className: 'lai-short', textContent: T().openShort }));
    open.setAttribute('aria-label', T().open);
    title.textContent = T().title; scope.textContent = T().scope;
    provinceText.textContent = T().province; monthText.textContent = T().month;
    province.placeholder = T().provinceHint; submit.textContent = T().ask; close.textContent = T().close;
    if (known) list.replaceChildren(...known.provinces.filter(value => !en() || Object.hasOwn(PROVINCE_EN, value)).map(value => el('option', { value: shownProvince(value) })));
    output.replaceChildren();
    questionText.textContent = T().qLabel; askButton.textContent = T().qAsk; examplesText.textContent = T().examplesLabel;
    examples.forEach((button, i) => { button.textContent = T().examples[i]; });
    answered.replaceChildren();
  };
  paint();
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  open.addEventListener('click', async () => {
    dialog.showModal();
    if (years) return;
    const answer = await landingProvinces();
    if (answer.kind !== 'ok') { render(output, answer); return; }
    known = answer;
    years = answer.years;
    paint();
  });
  close.addEventListener('click', () => dialog.close());

  const showAnswer = ({ kind, answer }) => {
    if (kind === 'invalid') { answered.replaceChildren(para(T().askInvalid)); return; }
    if (!answer) { answered.replaceChildren(para(T()[kind])); return; }
    const nodes = understoodLine(answer.understood);
    if (kind === 'ok') nodes.push(...answerNodes(answer, years));
    if (kind === 'need_more') {
      const known = answer.understood;
      if (known.province !== null) province.value = listedProvince(known.province);
      if (known.month !== null) month.value = String(known.month);
      nodes.push(para(T().needMore(answer.missing.filter(m => Object.hasOwn(T().fields, m)).map(m => T().fields[m]).join(', '))));
    }
    if (kind === 'not_understood') nodes.push(para(T().notUnderstood));
    if (kind === 'out_of_scope') {
      const toGo = el('button', { type: 'button', textContent: T().toGo });
      toGo.addEventListener('click', () => { dialog.close(); window.show('go'); });
      nodes.push(para(T().outOfScope), toGo);
    }
    // Under every reply: the provinces are where seafood was landed, not where to fish.
    answered.replaceChildren(...nodes, para(T().limits, 'mu'));
  };
  let asking = false;   // one question at a time: a second Enter or tap while waiting does nothing
  const ask = async () => {
    const q = question.value.trim();
    if (asking) return;
    if (!q) { showAnswer({ kind: 'invalid' }); return; }
    asking = true;
    askButton.disabled = true;
    answered.replaceChildren(para(T().loading));
    const result = await askQuestion(q);
    asking = false;
    askButton.disabled = false;
    showAnswer(result);
  };
  askForm.addEventListener('submit', event => { event.preventDefault(); return ask(); });
  examples.forEach((button, i) => button.addEventListener('click', () => {
    if (asking) return undefined;
    question.value = T().examples[i];
    return ask();
  }));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const turn = ++latest;
    submit.disabled = true;
    output.replaceChildren(para(T().loading));
    const result = await askLanding(toThai(province.value), month.value.trim());
    submit.disabled = false;
    if (turn === latest) render(output, result, years);
  });

  document.head.append(el('style', { textContent: CSS }));
  header.append(open);
  document.body.append(dialog);
}
