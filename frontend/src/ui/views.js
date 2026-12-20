// The workspace screens (everything except the map). Each entry in VIEWS returns an HTML string.
import { $, fm, f1, esc } from '../utils.js';
import { COUNTRIES, ALL_SPOTS } from '../data/spots.js';
import { weekForecast, forecastAt } from '../services/weather.js';
import { sourceStatus } from '../services/source-status.js';
import { loadList } from '../services/device.js';
import { shell, pageHeader, tileMap } from './layout.js';
import { DATA_ATTRIBUTION } from './strings-th.js';
import { seaStateNotice, frozenBox, areaSeaLevel, areaWarningBox, areaScopeBox, selectedPlaceName, noSpotsNotice } from './area-text.js';
import { isElsewhere } from '../services/area-spots.js';
import { S } from './strings.js';
import { combineSea, areaLimits } from '../services/sea-verdict.js';
import { t, latin, moonLine, netLine, lang } from './i18n.js';

export const fuelInputs = { km: 80, rate: 0.35, price: 30, res: 20 };

// One typed fuel number. The box takes anything (-50, 1e308), so it is held between 0 and 1,000,000 and a non-number counts as 0.
export const setFuel = (key, raw) => { const n = +raw; fuelInputs[key] = Number.isFinite(n) ? Math.min(1e6, Math.max(0, n)) : 0; };

const PORT = [100.9, 12.66];

const fuelEstimate = () => {
  const litres = fuelInputs.km * fuelInputs.rate, reserveLitres = litres * fuelInputs.res / 100;
  return {
    litres, reserveLitres, totalLitres: litres + reserveLitres,
    cost: litres * fuelInputs.price, reserveCost: reserveLitres * fuelInputs.price, totalCost: (litres + reserveLitres) * fuelInputs.price,
  };
};

const seaCode = (wave, wind) =>
  wave >= 1.5 || wind >= 30 ? 'stop' : wave >= 1 || wind >= 20 ? 'caution' : 'ok';

const seaWord = code => t(code === 'stop' ? 'go.stop' : code === 'caution' ? 'go.caution' : 'go.ok');
const seaColor = code => code === 'stop' ? '#ff8a8a' : code === 'caution' ? '#f5c451' : '#7bf0c8';

const dateLabel = () => new Date().toLocaleDateString(lang() === 'en' ? 'en-GB' : 'th-TH-u-ca-buddhist', { day: 'numeric', month: 'short', year: 'numeric' });

const wxState = () => sourceStatus.wx === 1 && weekForecast ? 'live' : sourceStatus.wx === -1 ? 'failed' : 'loading';

export function renderFuelResult() {
  const f = fuelEstimate(), m = fuelInputs;
  const box = $('#fr');
  if (!box) return;
  box.innerHTML = `<div class=eb>${t('fuel.budget')}</div><b class="money">${t('unit.thb')}  ${fm(f.totalCost)}</b><p>${t('fuel.reserveLine', { n: m.res })}</p>` +
    `<div class=fl>${t('fuel.used')}<b>${f1(f.litres)} ${t('unit.l')}</b></div><div class=fl>${t('fuel.reserveFuel', { n: m.res })}<b>${f1(f.reserveLitres)} ${t('unit.l')}</b></div>` +
    `<div class=fl>${t('fuel.totalFuel')}<b>${f1(f.totalLitres)} ${t('unit.l')}</b></div><div class=fl>${t('fuel.before')}<b>${t('unit.thb')}  ${fm(f.cost)}</b></div><div class=fl>${t('fuel.reserveCost')}<b>${t('unit.thb')}  ${fm(f.reserveCost)}</b></div>` +
    `<p class=ok>${m.km} × ${m.rate} × ${m.price} = ${fm(f.cost)} ${t('unit.thb')}<br>${fm(f.cost)} × ${(1 + m.res / 100).toFixed(2)} = ${fm(f.totalCost)} ${t('unit.thb')}</p>` +
    `<button class=btn onclick="show('route')">${t('fuel.review')}</button>`;
}

const SOS_NUMBERS = {};

const place = (name, fallback) => latin(name, fallback);

export const VIEWS = {
  route() {
    const spots = COUNTRIES.th.provinces[0].spots;
    const a = spots[0], b = spots[1] || spots[0];
    return shell('route', pageHeader('route.eyebrow', 'route.title', 'route.sub', 'route.fuel', 'fuel') + areaScopeBox() + frozenBox() + areaWarningBox({ unknown: true }) +
      `<div class="g g2"><div class="card pd">${tileMap(100.95, 12.5, 10, 380, [[PORT[0], PORT[1], 'A'], [b.coord[0], b.coord[1], '02'], [a.coord[0], a.coord[1], '01']], 1)}` +
      `<p class="muted">${t('route.demo')}</p></div>` +
      `<div class="card pd"><span class="trial">${t('trial.badge')}</span><h3>${t('route.yours')}</h3><p>${dateLabel()} · ${t('route.depart')}</p>` +
      `<div class=fl>A ${t('route.port')}<span>${t('route.start')}</span></div>` +
      `<div class=fl>01 ${place(a.name, t('route.stop') + ' 1')}<span>${t('trial.badge')}</span></div>` +
      `<div class=fl>02 ${place(b.name, t('route.spare'))}<span>${t('trial.badge')}</span></div>` +
      `<div class=fl>${t('route.boat')}<span>${t('route.boatValue')}</span></div>` +
      `<div class=fl>${t('route.speed')}<span>${t('route.speedValue')}</span></div>` +
      `<div class=wn>${t('route.legal')}</div><button class=btn onclick="show('sea')">${t('route.sea')}</button></div></div>` +
      `<div class="g g3"><div class="card pd">${t('route.dist')}<b>80 ${t('unit.km')}</b>${t('route.distNote')}</div>` +
      `<div class="card pd">${t('route.time')}<b>${t('route.timeValue')}</b>${t('route.timeNote')}</div>` +
      `<div class="card pd">${t('route.fuelCard')}<b>${t('unit.thb')} 840</b>${t('route.fuelNote')}</div></div>`);
  },

  sea() {
    const state = wxState();
    // Unless the area sea state is known to be green, today's general forecast must not reassure: no
    // green word or green "live" mark, numbers and date only, labelled as the general forecast and not the area state
    // (see services/sea-verdict.js). Worse forecasts (caution, stop) keep their word unless the area is already red.
    const level = areaSeaLevel();
    const guarded = level !== 'green' || isElsewhere();
    const hideWord = code => level === 'red' || (guarded && code === 'ok');
    const generalNote = guarded ? `<p class="muted">${t('sea.general')}</p>` : '';
    const fresh = html => (guarded ? html.replace('net live', 'net wait') : html);
    const days = [...Array(7)].map((_, i) => new Date(Date.now() + i * 864e5).toLocaleDateString(lang() === 'en' ? 'en-GB' : 'th-TH', { weekday: 'short', day: 'numeric' }));
    const week = state === 'live'
      ? `<div class="g g7">${days.map((label, i) => {
        const code = seaCode(weekForecast.wave[i], weekForecast.wind[i]);
        return `<div class=card style="padding:10px">${label}<b>${weekForecast.wave[i]} ${t('unit.m')}</b>${t('sea.wind')} ${weekForecast.wind[i]} ${t('unit.kmh')}${hideWord(code) ? '' : `<br><span style="color:${seaColor(code)}">${seaWord(code)}</span>`}</div>`;
      }).join('')}</div><p>${t('sea.liveNote')}</p>`
      : netLine(state, forecastAt);
    return shell('sea', pageHeader('sea.eyebrow', 'sea.title', 'sea.sub', 'sea.route', 'route') +
      areaScopeBox() + frozenBox() + areaWarningBox({ unknown: true }) + generalNote +
      `<div class="g g4"><div class="card pd">${t('sea.wave')}<b>${state === 'live' ? weekForecast.wave[0] + ' ' + t('unit.m') : '—'}</b>${fresh(netLine(state, forecastAt))}</div>` +
      `<div class="card pd">${t('sea.wind')}<b>${state === 'live' ? weekForecast.wind[0] + ' ' + t('unit.kmh') : '—'}</b><span class="muted">${t('sea.windDir')}</span></div>` +
      `<div class="card pd">${t('sea.rain')}<b>—</b>${netLine('unset')}</div>` +
      `<div class="card pd">${t('sea.sst')}<b>—</b>${netLine('unset')}</div></div>` +
      `<div class="g g2"><div class="card pd"><h3>${t('sea.hourly')}</h3>${netLine('unset')}<p class="muted">${t('sea.unsetHour')}</p></div>` +
      `<div class="card pd"><h3>${t('sea.tide')}</h3>${netLine('unset')}<p class="muted">${t('sea.unsetTide')}</p></div></div>` +
      `<div class="card pd"><h3>${t('sea.week')}</h3>${generalNote}${week}</div>`);
  },

  fuel() {
    const m = fuelInputs;
    return shell('fuel', pageHeader('fuel.eyebrow', 'fuel.title', 'fuel.sub', 'fuel.back', 'route') + areaScopeBox() + frozenBox() + areaWarningBox({ unknown: true }) +
      `<div class="g g2"><div class="card pd"><h3>${t('fuel.setup')}</h3><p>${t('fuel.setupSub')}</p>` +
      `<div class=fl>${t('fuel.boat')}<select><option>${t('route.boatValue')}</option></select></div>` +
      `<div class=fl>${t('fuel.km')}<input type=number inputmode=decimal min=0 value=${m.km} oninput="setFuel('km',this.value);fu()"></div>` +
      `<div class=fl>${t('fuel.rate')}<input type=number inputmode=decimal min=0 step=.01 value=${m.rate} oninput="setFuel('rate',this.value);fu()"></div>` +
      `<div class=fl>${t('fuel.price')}<input type=number inputmode=decimal min=0 value=${m.price} oninput="setFuel('price',this.value);fu()"></div>` +
      `<div class=fl>${t('fuel.reserve')}<input type=number inputmode=numeric min=0 value=${m.res} oninput="setFuel('res',this.value);fu()"></div></div>` +
      `<div class="card pd" id=fr></div></div>` +
      `<div class="g g2"><div class="card pd"><h3>${t('fuel.why')}</h3>${t('fuel.whyBody')}</div><div class="card pd"><h3>${t('fuel.check')}</h3>${t('fuel.checkBody')}</div></div>`);
  },

  log() {
    const dates = lang() === 'en'
      ? ['23 Nov', '21 Nov', '19 Nov', '17 Nov', '15 Nov', '12 Nov']
      : ['23 พ.ย.', '21 พ.ย.', '19 พ.ย.', '17 พ.ย.', '15 พ.ย.', '12 พ.ย.'];
    const rows = [
      [dates[0], t('log.rowArea'), 18],
      [dates[1], t('log.rowArea3'), 26],
      [dates[2], t('log.rowArea2'), 32],
      [dates[3], t('log.rowArea'), 24],
      [dates[4], t('log.rowArea4'), 30],
      [dates[5], t('log.rowArea2'), 26],
    ];
    const kg = rows.reduce((sum, row) => sum + row[2], 0), fuelCost = rows.length * 840;
    return shell('log', pageHeader('log.eyebrow', 'log.title', 'log.sub', 'log.formBtn', 'log') +
      `<div class="g g4"><div class="card pd">${t('log.trips')}<b>${rows.length}</b>${t('log.sample')}</div>` +
      `<div class="card pd">${t('log.weight')}<b>${kg} ${t('unit.kg')}</b>${t('log.avg', { n: Math.round(kg / rows.length) })}</div>` +
      `<div class="card pd">${t('log.fuel')}<b>${t('unit.thb')}  ${fm(fuelCost)}</b>${t('log.fuelNote')}</div>` +
      `<div class="card pd">${t('log.perKg')}<b>${t('unit.thb')}  ${f1(fuelCost / kg)}/${t('unit.kg')}</b>${fm(fuelCost)} / ${kg}</div></div>` +
      `<div class="g g2"><div class="card pd"><h3>${t('log.table')}</h3><table><tr><th>${t('log.date')}<th>${t('log.where')}<th>${t('log.kg')}<th>${t('log.fuelCol')}<th>${t('log.state')}</tr>` +
      `${rows.map(row => `<tr><td>${row[0]}<td>${row[1]}<td>${row[2]} ${t('unit.kg')}<td>${t('unit.thb')} 840<td class=ok>${t('log.saved')}`).join('')}</table><p>${t('log.sampleNote')}</p></div>` +
      `<div class="card pd"><h3>${t('log.new')}</h3><p class="amber">${t('log.formSample')}</p>` +
      `<div class=fl>${t('log.when')}<span>${dateLabel()}</span></div><div class=fl>${t('log.area')}<span>${t('route.stop')} 1</span></div>` +
      `<div class=fl>${t('log.species')}<span>${t('fish.name')}</span></div><div class=fl>${t('log.amount')}<span>18 ${t('unit.kg')}</span></div>` +
      `<div class=fl>${t('log.realFuel')}<span>840 ${t('unit.thb')}</span></div>` +
      `<button class=btn onclick="show('fish')">${t('log.addPhoto')}</button><p class="amber">${t('log.nosave')}</p></div></div>`);
  },

  fish() {
    return shell('fish', pageHeader('fish.eyebrow', 'fish.title', 'fish.sub', 'fish.toLog', 'log') +
      `<div class="g g2"><div class="card pd"><h3>${t('fish.photo')}</h3><div class="tm empty">${t('fish.noPhoto')}</div><p>${t('fish.noUpload')}</p></div>` +
      `<div class="card pd"><p class="amber">${t('fish.mock')}</p><h1 class=vt>${t('fish.name')}</h1><p><i>Rastrelliger brachysoma</i></p>` +
      `<div class="confirm"><b>${t('fish.confirm')}</b> ${t('fish.confirmSub')}</div>` +
      `<h3>${t('fish.tips')}</h3><div class=fl>${t('fish.tip1')}</div><div class=fl>${t('fish.tip2')}</div><div class=fl>${t('fish.tip3')}</div>` +
      `<button class=btn onclick="show('log')">${t('fish.save')}</button></div></div>` +
      `<div class="g g3"><div class="card pd"><h3>${t('fish.clear')}</h3>${t('fish.clearBody')}</div>` +
      `<div class="card pd"><h3>${t('fish.helper')}</h3>${t('fish.helperBody')}</div>` +
      `<div class="card pd"><h3>${t('fish.link')}</h3>${t('fish.linkBody')}</div></div>`);
  },

  data() {
    const word = key => sourceStatus[key] === 1 ? t('src.live') : sourceStatus[key] === -1 ? t('src.fail') : t('src.wait');
    const rows = [
      [t('data.base'), 'Esri World Imagery', t('data.ref')],
      [t('data.marble'), 'NASA Blue Marble', t('data.ref')],
      [t('data.sst'), 'Open-Meteo Marine', word('sst')],
      [t('data.chl'), t('data.chlSrc'), t('data.chlNote')],
      [t('data.depth'), t('data.depthSrc'), t('net.unset')],
      [t('data.wx'), 'Open-Meteo', word('wx')],
      [t('data.moon'), t('data.moonSrc'), t('src.device')],
      [t('data.met'), t('data.metSrc'), t('net.unset')],
    ];
    return shell('data', pageHeader('data.eyebrow', 'data.title', 'data.sub', 'data.map', 'survey') +
      `<div class="g g2"><div class="card pd"><h3>${t('data.gulf')}</h3>${tileMap(100.9, 13, 8, 330, [], 0)}<p>${t('data.tiles')}</p><button class=btn onclick="show('survey')">${t('data.open')}</button></div>` +
      `<div class="card pd"><h3>${t('data.sources')}</h3><p>${t('data.sourcesSub')}</p>` +
      `${rows.map(row => `<div class=fl>${row[0]}<span class="muted">${row[1]}</span><span>${row[2]}</span></div>`).join('')}` +
      `<div class=wn>${t('data.warn')}</div><p>${DATA_ATTRIBUTION}</p></div></div>` +
      `<h3>${t('data.steps')}</h3><div class="g g4">${[['data.s1', 'data.s1b'], ['data.s2', 'data.s2b'], ['data.s3', 'data.s3b'], ['data.s4', 'data.s4b']].map((pair, i) => `<div class="card pd"><span class=eb>0${i + 1}</span><h3>${t(pair[0])}</h3>${t(pair[1])}</div>`).join('')}</div>`);
  },

  go() {
    const state = wxState();
    const wave = state === 'live' ? weekForecast.wave[0] : null;
    const wind = state === 'live' ? weekForecast.wind[0] : null;
    const liveCode = state === 'live' ? seaCode(wave, wind) : 'wait';
    // The verdict is never better than the area sea state, and never "normal" while that state is unknown
    // (see services/sea-verdict.js).
    const area = seaStateNotice();
    const level = areaSeaLevel();
    const unknownArea = level === 'unknown';
    // Another place is selected: neither the area's sea state nor today's forecast is about it, so no verdict.
    const elsewhere = isElsewhere();
    const verdict = elsewhere ? 'unknown' : combineSea(level, liveCode);
    const code = verdict === 'normal' ? 'ok' : verdict;
    const decided = code !== 'wait' && code !== 'unknown';
    const word = decided ? seaWord(code) : code === 'unknown' ? t('go.unknown') : t('go.wait');
    const color = decided ? seaColor(code) : '#9fb4bc';
    const liveReason = state === 'live' ? t('go.reasonLive', { wave, wind, time: forecastAt }) : state === 'failed' ? t('go.reasonFail') : t('go.reasonLoad');
    const byArea = areaLimits(level, liveCode);
    // Area limits the verdict: say the area state first, then today's forecast as a neutral secondary line. Spots
    // withheld for a red sea have no sea-state line, only the sentence that says why.
    const reason = elsewhere ? S().SEA_UNKNOWN_AT(selectedPlaceName())
      : code === 'unknown' ? t('sea.areaUnknown') : byArea ? (area ? area.text : noSpotsNotice().text) : liveReason;
    // A bad forecast over an unknown area still has to say that the area is unknown.
    const also = unknownArea && code !== 'unknown' ? t('sea.areaUnknown') : '';
    const general = !elsewhere && state === 'live' && (byArea || code === 'unknown') ? t('go.general', { wave, wind, time: forecastAt }) : '';
    const more = [also, general].filter(Boolean).map(line => `<p class="muted">${line}</p>`).join('');
    const next = state === 'failed'
      ? `<button class="btn next" onclick="retryWx()">${t('go.nextRetry')}</button>`
      : `<button class="btn next" onclick="show('survey')">${t('go.nextMap')}</button>`;
    const f = fuelEstimate();
    // The spoken text follows the combined verdict, the same words as the screen.
    const spoken = [decided || elsewhere ? word : '', reason, also, general].filter(Boolean).join('. ');
    return shell('go', pageHeader('go.eyebrow', 'go.title', 'go.sub', 'go.nextMap', 'survey') +
      areaScopeBox() + frozenBox() + areaWarningBox() +
      `<section class="verdict" style="border-color:${color}">` +
      `<p class="trial">${t('trial.badge')}</p>` +
      `<h2 class="huge" style="color:${color}">${word}</h2>` +
      `<p class="reason">${reason}</p>${more}${next}</section>` +
      (state === 'live' && code !== 'stop' && !unknownArea && !elsewhere ?`<div class="g g3"><div class="card pd">${t('go.km')}<b>${fuelInputs.km} ${t('unit.km')}</b></div><div class="card pd">${t('go.cost')}<b>${t('unit.thb')} ${fm(f.totalCost)}</b></div><div class="card pd">${t('go.profit')}<b class="small">${t('go.profitUnset')}</b></div></div>` : '') +
      (code === 'caution' ? `<div class=wn>${t('go.cautionNote')}</div>` : '') +
      `<div class="card pd">${t('go.moon')}<b class="small">${moonLine()}</b></div>` +
      `<button class="btn ghost" onclick="say(this.dataset.t)" data-t="${spoken.replace(/"/g, '')}">${t('go.listen')}</button>` +
      `<div class=wn>${t('go.note')}</div>`);
  },

  price() {
    const reports = loadList('pr');
    return shell('price', pageHeader('price.eyebrow', 'price.title', 'price.sub', 'price.log', 'log') +
      `<div class="card pd"><h3>${t('price.median')}</h3><p>${t('price.medianBody')}</p></div>` +
      `<div class="card pd"><h3>${t('price.mine')}</h3>` +
      `<div class=fl>${t('price.kind')}<select id=pk><option>${t('price.mackerel')}<option>${t('price.squid')}<option>${t('price.seabass')}<option>${t('price.crab')}</select></div>` +
      `<div class=fl>${t('price.baht')}<input id=pv2 type=number inputmode=decimal></div>` +
      `<div class=fl>${t('price.pier')}<input id=pp placeholder="${t('price.pierPh')}"></div>` +
      `<button class=btn onclick="addPr()">${t('price.save')}</button>` +
      `<table>${reports.map(row => `<tr><td>${esc(latin(row[0], t('price.mackerel')))}<td>${esc(row[1])} ${t('price.perKg')}<td>${esc(latin(row[2], '—'))}<td>${esc(latin(row[3], row[3]))}`).join('')}</table></div>`);
  },

  bloom() {
    const levels = [
      ['bloom.watch', 'bloom.watchB', 'bloom.watchC', '#f5c451'],
      ['bloom.warn', 'bloom.warnB', 'bloom.warnC', '#ff9f5a'],
      ['bloom.crisis', 'bloom.crisisB', 'bloom.crisisC', '#ff8a8a'],
    ];
    return shell('bloom', pageHeader('bloom.eyebrow', 'bloom.title', 'bloom.sub', 'bloom.data', 'data') +
      `<div class="card pd amber-card"><h3>${t('bloom.today')}</h3><p>${t('bloom.body')}</p>${netLine('unset')}</div>` +
      `<div class="g g3">${levels.map(level => `<div class="card pd" style="border-color:${level[3]}"><h3>${t(level[0])}</h3>${t(level[1])}<br><span>${t('bloom.send')}: ${t(level[2])}</span></div>`).join('')}</div>` +
      `<div class=wn>${t('bloom.note')}</div><button class=btn onclick="show('pins')">${t('bloom.pin')}</button>`);
  },

  pins() {
    const pins = loadList('pins');
    return shell('pins', pageHeader('pins.eyebrow', 'pins.title', 'pins.sub', 'pins.log', 'log') +
      `<div class="card pd"><div class=fl>${t('pins.name')}<input id=pn placeholder="${t('pins.ph')}"></div>` +
      `<button class=btn onclick="addPin()">${t('pins.save')}</button><p id=pm></p>` +
      `<table>${pins.map((row, i) => `<tr><td>${esc(latin(row[0], t('pins.default')))}<td>${esc(row[1])}, ${esc(row[2])}<td>${esc(latin(row[3], row[3]))}<td><button class=bd type="button" onclick="delPin(${i})">${t('pins.del')}</button>`).join('')}</table></div>`);
  },

  sos() {
    return shell('sos', pageHeader('sos.eyebrow', 'sos.title', 'sos.sub', 'sos.go', 'go') +
      `<div class="wn radio"><b>${t('sos.radio')}</b> ${t('sos.radioBody')}</div>` +
      `<button class="btn sos" onclick="doSos()">${t('sos.btn')}</button><p id=sm class=vs></p>` +
      `<div class="card pd"><h3>${t('sos.numbers')}</h3>${SOS_NUMBERS.th || t('sos.unset')}</div>`);
  },

  admin() {
    // The chlorophyll layer is a NASA map image: the page makes no request for it, so there is no state to show.
    const row = (name, state, when, retry) =>
      `<div class="card pd health"><h3>${name}</h3>${state === 'image' ? `<p class="net unset"><b>${t('admin.chlNote')}</b></p>` : state === 'failed' && retry ? `<p class="net fail"><b>${t('net.failed')}</b> <button type="button" class="retry" onclick="${retry}">${t('net.retry')}</button></p>` : netLine(state, when)}</div>`;
    const sst = sourceStatus.sst === 1 ? 'live' : sourceStatus.sst === -1 ? 'failed' : 'loading';
    const sstAt = (ALL_SPOTS.find(entry => entry.spot.signal && entry.spot.signal.sstT) || { spot: { signal: {} } }).spot.signal.sstT;
    const sstTime = sstAt ? String(sstAt).slice(0, 16).replace('T', ' ') : '';
    return shell('admin', pageHeader('admin.eyebrow', 'admin.title', 'admin.sub', 'admin.map', 'survey') +
      `<div class="g g2">` +
      row(t('admin.sst'), sst, sstTime, 'retryLive()') +
      row(t('admin.chl'), 'image', '', '') +
      row(t('admin.depth'), 'unset', '', '') +
      row(t('admin.wx'), wxState(), forecastAt, 'retryWx()') +
      `</div><div class=wn>${t('admin.none')}</div>`);
  },
};
