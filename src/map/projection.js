// Flat Web Mercator projection for the 2D map. No sphere, no horizon clip.
import { DEG } from '../utils.js';
import { view } from '../state.js';
import { ctx, viewport, GLOBE_CENTER_Y } from './canvas.js';

const clampLat = lat => Math.max(-85, Math.min(85, lat));

export function mercatorY(lat) {
  const p = clampLat(lat) * DEG;
  return Math.log(Math.tan(Math.PI / 4 + p / 2));
}

// Project lon/lat (degrees) to canvas px. The third value stays 1 so callers that
// tested "facing the camera" still draw the point.
export function project(lon, lat) {
  const x = (lon - view.lo) * DEG * view.R;
  const y = (mercatorY(lat) - mercatorY(view.la)) * view.R;
  return [viewport.w / 2 + x, viewport.h * GLOBE_CENTER_Y - y, 1];
}

// Inverse of project(), for the coordinate read-out. px/py are canvas CSS pixels.
export function unproject(px, py) {
  const x = px - viewport.w / 2;
  const y = viewport.h * GLOBE_CENTER_Y - py;
  const lon = view.lo + x / (view.R * DEG);
  const merc = mercatorY(view.la) + y / view.R;
  const lat = (2 * Math.atan(Math.exp(merc)) - Math.PI / 2) / DEG;
  return [lon, lat];
}

export function tracePolygon(points) {
  ctx.beginPath();
  if (!points || points.length < 3) return false;
  points.forEach((q, i) => {
    const p = project(q[0], q[1]);
    i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
  });
  ctx.closePath();
  return true;
}
