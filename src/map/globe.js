// Flat 2D map loop. The camera eases, then NASA/Esri tiles and light spot dots.
// There is no sphere, star field, or per-tile warp: those stuttered low-end phones.
import { $ } from '../utils.js';
import { view, target, selection, runtime, reducedMotion, layers, markersInScope } from '../state.js';
import { ALL_SPOTS, COUNTRIES } from '../data/spots.js';
import { LAND_POLYGONS, COUNTRY_LABELS, SEA_LABELS } from '../data/geography.js';
import { ctx, viewport, resize, FULL_CIRCLE } from './canvas.js';
import { goalForSelection } from './camera.js';
import { project, tracePolygon } from './projection.js';
import { drawTiles } from './tiles.js';
import { placePopup } from '../ui/popup.js';
import { hasLiveSignal } from '../services/marine-data.js';
import { seaLabel } from '../ui/i18n.js';

const FONT = '"Noto Sans Thai",sans-serif';

const fsiColor = fsi => fsi >= 80 ? '#7bf0c8' : fsi >= 74 ? '#2dd4bf' : '#6cc3d9';

export function frame(t) {
  if (!(viewport.w > 0 && viewport.h > 0)) {
    resize();
    if (viewport.w > 0 && viewport.h > 0) {
      Object.assign(target, goalForSelection());
      Object.assign(view, target);
      runtime.anim = null;
    }
    requestAnimationFrame(frame);
    return;
  }
  const W = viewport.w, H = viewport.h;
  let flight = 0;

  const anim = runtime.anim;
  if (anim) {
    const u = Math.min(1, Math.max(0, (t - anim.t0) / anim.d));
    const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const a = anim.a, b = anim.b;
    const dist = Math.hypot(b.lo - a.lo, b.la - a.la);
    const hop = anim.h !== undefined ? anim.h : 0.12 + 0.28 * Math.min(1, dist / 20);
    view.lo = a.lo + (b.lo - a.lo) * e;
    view.la = a.la + (b.la - a.la) * e;
    view.R = Math.exp(Math.log(Math.max(a.R, 1)) + (Math.log(Math.max(b.R, 1)) - Math.log(Math.max(a.R, 1))) * e - hop * Math.sin(Math.PI * u));
    flight = anim.h !== undefined ? 0 : Math.sin(Math.PI * u);
    if (u >= 1) runtime.anim = null;
  } else {
    const k = reducedMotion ? 1 : 0.14;
    view.lo += (target.lo - view.lo) * k;
    view.la += (target.la - view.la) * k;
    view.R *= Math.pow(target.R / Math.max(view.R, 1), k);
  }

  ctx.fillStyle = '#0b3344';
  ctx.fillRect(0, 0, W, H);

  if (!layers.img) {
    ctx.fillStyle = '#1d5658';
    ctx.strokeStyle = '#86e6d4';
    ctx.lineWidth = 1;
    LAND_POLYGONS.forEach(poly => { if (tracePolygon(poly)) { ctx.fill(); ctx.stroke(); } });
  }
  drawTiles();

  ctx.textAlign = 'center';
  const labelBoxes = [];
  const drawLabel = (text, x, y) => {
    const width = ctx.measureText(text).width;
    const box = { x: x - width / 2 - 4, y: y - 12, w: width + 8, h: 16 };
    const hit = labelBoxes.some(old => box.x < old.x + old.w && old.x < box.x + box.w && box.y < old.y + old.h && old.y < box.y + box.h);
    if (hit) return;
    labelBoxes.push(box);
    ctx.fillText(text, x, y);
  };
  ctx.font = 'italic 400 12px ' + FONT;
  ctx.fillStyle = '#d7fff4';
  if (!selection.country && view.R < 2200) {
    SEA_LABELS.forEach(([name, lo, la], index) => {
      const p = project(lo, la);
      if (p[0] > 40 && p[0] < W - 40 && p[1] > 40 && p[1] < H - 40) drawLabel(seaLabel(index, name), p[0], p[1]);
    });
    ctx.font = '600 12px ' + FONT;
    ctx.fillStyle = '#f4fffb';
    COUNTRY_LABELS.forEach(([name, lo, la]) => {
      const p = project(lo, la);
      if (p[0] > 24 && p[0] < W - 24 && p[1] > 24 && p[1] < H - 24) drawLabel(name, p[0], p[1]);
    });
  }

  runtime.hits = [];
  const scoped = markersInScope();
  if (!selection.country) {
    ALL_SPOTS.forEach(entry => {
      const p = project(entry.spot.coord[0], entry.spot.coord[1]);
      if (p[0] < -8 || p[1] < -8 || p[0] > W + 8 || p[1] > H + 8) return;
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = hasLiveSignal(entry.spot) ? fsiColor(entry.spot.fsi) : '#8aa4ad';
      ctx.beginPath();
      ctx.arc(p[0], p[1], 2.2, 0, FULL_CIRCLE);
      ctx.fill();
      runtime.hits.push({ x: p[0], y: p[1], marker: entry, r: 8 });
    });
    ctx.globalAlpha = 1;
  }

  scoped.forEach((marker, i) => {
    const spot = marker.spot;
    const p = project(spot.coord[0], spot.coord[1]);
    if (p[0] < -20 || p[1] < -20 || p[0] > W + 20 || p[1] > H + 20) return;
    const live = hasLiveSignal(spot);
    const color = live ? fsiColor(spot.fsi) : '#9fb4bc';
    const active = (selection.spot != null && marker.spotIndex === selection.spot) || (runtime.focus && runtime.focus.spot === spot);
    if (live && !reducedMotion) {
      const q = (t / 1400 + i * 0.17) % 1;
      ctx.strokeStyle = color;
      ctx.globalAlpha = (1 - q) * 0.85;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p[0], p[1], 6 + q * 16, 0, FULL_CIRCLE);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (active) {
      ctx.strokeStyle = '#f4fffb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p[0], p[1], selection.province != null ? 14 : 12, 0, FULL_CIRCLE);
      ctx.stroke();
    }
    ctx.fillStyle = '#08222b';
    ctx.strokeStyle = color;
    ctx.lineWidth = active ? 3 : 1.6;
    ctx.beginPath();
    ctx.arc(p[0], p[1], selection.province != null ? 8 : 6, 0, FULL_CIRCLE);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = '700 11px ' + FONT;
    ctx.textAlign = 'center';
    if (!selection.country) drawLabel(COUNTRIES[marker.countryKey].short, p[0], p[1] + 18);
    else if (selection.province != null) {
      ctx.fillText(String(i + 1), p[0], p[1] + 4);
      if (live) {
        ctx.font = '500 11px ' + FONT;
        ctx.fillStyle = '#e7fff8';
        drawLabel('FSI ' + spot.fsi, p[0] + 36, p[1] + 4);
      }
    }
    runtime.hits.push({ x: p[0], y: p[1], marker, r: 14 });
  });

  if (flight > 0.01) {
    ctx.fillStyle = 'rgba(8, 28, 38, ' + (flight * 0.35) + ')';
    ctx.fillRect(0, 0, W, H);
  }
  const pop = $('#pop');
  if (pop) pop.style.opacity = flight > 0.05 ? 0 : 1;
  placePopup();
  requestAnimationFrame(frame);
}
