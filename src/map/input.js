// Pointer input on the globe: drag to rotate, wheel to zoom, hover to focus a marker, click to drill down.
import { $, DEG } from '../utils.js';
import { view, target, runtime } from '../state.js';
import { canvas, viewport } from './canvas.js';
import { zoomBy } from './camera.js';
import { unproject } from './projection.js';
import { setFocus } from '../ui/popup.js';
import { drill } from '../navigation.js';
import { t } from '../ui/i18n.js';

// Closest marker under the pointer. Each hit carries its own radius.
const markerAt = e => {
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  let best = null, bestD = Infinity;
  for (const h of runtime.hits) {
    const d = Math.hypot(h.x - x, h.y - y);
    if (d <= (h.r || 22) && d < bestD) { best = h; bestD = d; }
  }
  return best;
};

// Coordinate read-out under the pointer. The #hud element is currently hidden by CSS but is kept up to date.
function updateHud(e) {
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  const el = $('#hud');
  if (x < 0 || y < 0 || x > viewport.w || y > viewport.h) { el.textContent = ''; return; }
  const [lon, lat] = unproject(x, y);
  const metresPerPx = 6371000 / view.R;
  el.textContent = Math.abs(lat).toFixed(3) + '° ' + (lat < 0 ? 'S' : 'N') + ', ' + lon.toFixed(3) + '° E · 1 px ≈ ' +
    (metresPerPx >= 1000 ? (metresPerPx / 1000).toFixed(1) + ' ' + t('unit.km') : metresPerPx.toFixed(0) + ' ' + t('unit.m'));
}

export function initGlobeInput() {
  canvas.addEventListener('pointerdown', e => {
    runtime.drag = { x: e.clientX, y: e.clientY, m: 0 };   // m = total movement, to tell a click from a drag
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', e => {
    const drag = runtime.drag;
    if (drag) {
      runtime.anim = null;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.m += Math.abs(dx) + Math.abs(dy);
      const k = 1 / (view.R * DEG);
      target.lo -= dx * k;
      target.la = Math.max(-70, Math.min(70, target.la + dy * k));
      return;
    }
    const hit = markerAt(e);
    if (hit) setFocus(hit.marker);
    updateHud(e);
  });
  canvas.addEventListener('pointerup', e => {
    canvas.style.cursor = 'grab';
    if (runtime.drag && runtime.drag.m < 5) {
      const hit = markerAt(e);
      if (hit) drill(hit.marker);
    }
    runtime.drag = null;
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.18 : 1 / 1.18);
  }, { passive: false });
}
