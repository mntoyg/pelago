// Camera targets for each drill level, and zoom.
import { DEG } from '../utils.js';
import { COUNTRIES } from '../data/spots.js';
import { selection, runtime, target } from '../state.js';
import { viewport } from './canvas.js';

// On a phone the spot card covers the lower part of the map: aim a little below the target so it shows above the card.
const aboveCard = goal => (innerWidth <= 820 ? { ...goal, la: goal.la - (viewport.h * 0.2) / (goal.R * DEG) } : goal);

// Camera position for the current selection: whole of Asia, a country, a province, or a single spot.
export function goalForSelection() {
  const w = Math.max(viewport.w, 520), s = Math.min(viewport.w, viewport.h);
  if (!selection.country) return { lo: 100, la: 15, R: s * 0.64 };
  const country = COUNTRIES[selection.country];
  if (selection.province == null) return { lo: country.center[0], la: country.center[1], R: w / (country.span * DEG) };
  const province = country.provinces[selection.province];
  // With no spots to centre on (backend returned none) fall back to the demo spots' centre so the camera stays valid.
  const centreSpots = province.spots.length ? province.spots : province.demoSpots, n = centreSpots.length;
  const mid = centreSpots.reduce((a, q) => [a[0] + q.coord[0] / n, a[1] + q.coord[1] / n], [0, 0]);
  if (selection.spot == null) return aboveCard({ lo: mid[0], la: mid[1], R: w / (4.5 * DEG) });
  const spot = province.spots[selection.spot];
  return aboveCard({ lo: spot.coord[0], la: spot.coord[1], R: w / (2.6 * DEG) });
}

// Multiplies the zoom target by f (cancelling any fly-to animation), clamped to a sane range.
export function zoomBy(f) {
  runtime.anim = null;
  target.R = Math.min(Math.max(target.R * f, Math.min(viewport.w, viewport.h) * 0.5), 9e5);
}
