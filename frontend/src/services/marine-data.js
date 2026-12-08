// Live sea data per spot. Sea-surface temperature comes from Open-Meteo Marine (15-minute current value).
// Chlorophyll is the NASA MODIS Aqua layer on the map; this request does not invent a point chlorophyll number.
// NOAA ERDDAP does not answer from the browser here, so it is not used for the score.
import { OPEN_METEO_MARINE_URL, FSI_WEIGHTS, FSI_TARGETS } from '../config.js';
import { sourceStatus } from './source-status.js';
import { ALL_SPOTS } from '../data/spots.js';

// Moon phase from the date: { ph: 0..1 through the cycle, age: days, ill: illuminated fraction }.
export function moonPhase(d = new Date()) {
  const synodic = 29.530588853, k = (d.getTime() / 864e5 - 10962.76) / synodic, ph = ((k % 1) + 1) % 1;
  return { ph, age: ph * synodic, ill: (1 - Math.cos(2 * Math.PI * ph)) / 2 };
}

export function moonText() {
  const m = moonPhase();
  const name = m.ph < 0.0625 || m.ph > 0.9375 ? 'จันทร์ดับ'
    : m.ph < 0.4375 ? 'ข้างขึ้น ' + Math.max(1, Math.round(m.age)) + ' ค่ำ'
    : m.ph < 0.5625 ? 'เต็มดวง'
    : 'ข้างแรม ' + Math.max(1, Math.round(m.age - 14.77)) + ' ค่ำ';
  return name + ' · สว่าง ' + Math.round(m.ill * 100) + '% (โดยประมาณ)';
}

// FSI v1 (0-100) from an observation { sst, sstT, chl, chlT, depth, moon }. Each factor is scored 0..1 and weighted
// by how fresh its observation is. Returns null when there is no sea data at all.
function sstTarget(lat) {
  const a = Math.abs(lat);
  if (a <= 18) return 28.8;
  if (a <= 26) return 26.5;
  if (a <= 35) return 21;
  return 14.5;
}

function computeFsi(o) {
  const ageDays = t => t ? Math.max(0, (Date.now() - new Date(t)) / 864e5) : 9;
  const freshness = t => Math.exp(-Math.max(0, ageDays(t) - 1) / 3);
  const T = FSI_TARGETS;
  const score = {
    sst: o.sst != null ? Math.exp(-(((o.sst - (o.sstTarget ?? T.sst)) / T.sw) ** 2) / 2) : 0,
    chl: o.chl != null ? (o.chl > T.bloom ? 0 : Math.exp(-((Math.log10(o.chl) - T.lc) ** 2) / (2 * T.lw ** 2))) : 0,
    depth: o.depth != null ? Math.max(0, Math.min(1, Math.min(o.depth / 10, (200 - o.depth) / 120))) : 0,
    moon: 1 - o.moon.ill * 0.6,
    season: o.seasonFit != null ? o.seasonFit : 0.5,
  };
  const confidence = {
    sst: o.sst != null ? freshness(o.sstT) : 0,
    chl: o.chl != null ? freshness(o.chlT) : 0,
    depth: o.depth != null ? 1 : 0,
    moon: 1,
    season: 1,
  };
  if (o.sst == null && o.chl == null && o.depth == null) return null;
  let num = 0, den = 0;
  for (const k in FSI_WEIGHTS) {
    num += FSI_WEIGHTS[k] * confidence[k] * score[k];
    den += FSI_WEIGHTS[k] * confidence[k];
  }
  return 100 * num / den;
}

// Starts (once per spot) the live temperature request and resolves the observation object.
// On success it overwrites spot.fsi and sets spot.signal.
export function fetchSpotSignal(spot) {
  if (spot.api) return Promise.resolve(spot.signal);   // backend spots carry their own observations and FSI
  if (spot.signalPromise) return spot.signalPromise;
  const lat = spot.coord[1], lon = spot.coord[0];
  const o = {
    moon: moonPhase(),
    lat,
    sstTarget: sstTarget(lat),
    seasonFit: spot.factors && spot.factors.seasonFit != null ? spot.factors.seasonFit : null,
  };
  spot.signalPromise = (async () => {
    try {
      const url = OPEN_METEO_MARINE_URL + `?latitude=${lat}&longitude=${lon}&current=sea_surface_temperature,ocean_current_velocity`;
      const r = await fetch(url);
      if (!r.ok) throw 0;
      const current = (await r.json()).current || {};
      if (current.sea_surface_temperature != null) {
        o.sst = current.sea_surface_temperature;
        o.sstT = current.time;
        o.currentKmh = current.ocean_current_velocity;
      }
      sourceStatus.sst = 1;
    } catch (e) { if (sourceStatus.sst !== 1) sourceStatus.sst = -1; }
    const fsi = computeFsi(o);
    if (fsi != null) { spot.fsi = Math.round(fsi); spot.signal = o; }
    else spot.liveMiss = true;
    return o;
  })();
  return spot.signalPromise;
}

export const hasLiveSignal = spot => {
  const signal = spot && spot.signal;
  return !!(signal && (signal.sst != null || signal.chl != null || signal.depth != null));
};

// Latest live readings. done/ok advance as each spot's temperature request finishes.
export const liveProgress = { done: 0, total: 0, ok: 0 };
let pumping = false;
let listener = null;
let wanted = null;   // the country the user has open

// Walks the spots of the opened country in small batches. Never the whole catalog: a few hundred requests per visit
// used up the free Open-Meteo quota. Opening another country switches the walk; no country means no requests.
// onBatch(batch) runs after each batch, with an empty batch at the end; it is remembered for later calls.
export function pumpLiveSignals(onBatch, countryKey) {
  if (onBatch) listener = onBatch;
  wanted = countryKey || null;
  if (pumping || !wanted) return;
  pumping = true;
  const country = wanted;
  const queue = ALL_SPOTS.filter(entry => entry.countryKey === country);
  liveProgress.total = queue.length;
  liveProgress.done = 0;
  liveProgress.ok = 0;
  let index = 0;
  const step = () => {
    if (wanted && wanted !== country) { pumping = false; pumpLiveSignals(null, wanted); return; }
    const batch = queue.slice(index, index + 4);
    index += batch.length;
    if (!batch.length) { pumping = false; if (listener) listener([]); return; }
    Promise.all(batch.map(entry => fetchSpotSignal(entry.spot).then(observation => {
      liveProgress.done += 1;
      if (observation && (observation.sst != null || observation.chl != null || observation.depth != null)) liveProgress.ok += 1;
    }).catch(() => { liveProgress.done += 1; }))).then(() => {
      if (listener) listener(batch);
      setTimeout(step, 200);
    });
  };
  step();
}
