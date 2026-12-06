// Building blocks shared by the full-screen workspace views: sidebar shell, page header, static satellite map.
import { DEG } from '../utils.js';
import { ESRI_IMAGERY_TILE_URL } from '../config.js';
import { t } from './i18n.js';

// Workspace screens in sidebar order: [view key, label]. Keys match the view renderers in views.js.
const WORKSPACE_TABS = [
  ['survey', 'ws.survey'],
  ['route', 'ws.route'],
  ['sea', 'ws.sea'],
  ['fuel', 'ws.fuel'],
  ['log', 'ws.log'],
  ['fish', 'ws.fish'],
  ['data', 'ws.data'],
  ['go', 'ws.go'],
  ['price', 'ws.price'],
  ['bloom', 'ws.bloom'],
  ['pins', 'ws.pins'],
  ['sos', 'ws.sos'],
  ['admin', 'ws.admin'],
];

// Wraps a view body in the workspace layout (left navigation + content). `active` is the current view key.
export const shell = (active, body) =>
  `<aside class=ws><div class=st><div class=eb>${t('ws.kicker')}</div><h2>${t('ws.ready')}</h2><p>${t('ws.tools')}</p><div class="card pd area">${t('ws.area')}<b>${t('ws.areaValue')}</b>${t('ws.areaMeta')}</div></div>` +
  `<div class=nv>${WORKSPACE_TABS.map(([key, name], i) => `<button class="${key === active ? 'on' : ''}" onclick="show('${key}')"><i>${String(i + 1).padStart(2, '0')}</i>${t(name)}</button>`).join('')}</div>` +
  `<div class=sb><div class=wn><b>${t('ws.privateTitle')}</b> ${t('ws.privateBody')}</div><p class="amber">● ${t('ws.prototype')}</p></div></aside>` +
  `<div class=wb>${body}</div>`;

// Page header with an eyebrow, title, subtitle and one action button that opens another view.
export const pageHeader = (eyebrow, title, subtitle, buttonLabel, targetView) =>
  `<div class=hd><div><div class=eb>${t(eyebrow)}</div><h1 class=vt>${t(title)}</h1><p class=vs>${t(subtitle)}</p></div><button class=btn onclick="show('${targetView}')">${t(buttonLabel)}</button></div>`;

// Static satellite map made of Esri tiles (no canvas). `points` = [[lon, lat, label], ...]; `showLine` joins them.
export function tileMap(lon, lat, z, height, points, showLine) {
  const n = 2 ** z;
  const mercatorY = a => (1 - Math.log(Math.tan(Math.PI / 4 + a * DEG / 2)) / Math.PI) / 2 * n;
  const fx = (lon + 180) / 360 * n, fy = mercatorY(lat);
  const tx = Math.floor(fx), ty = Math.floor(fy);
  const toPx = p => [((p[0] + 180) / 360 * n - fx) * 256, (mercatorY(p[1]) - fy) * 256];   // offset from map centre
  let tiles = '';
  for (let j = -3; j <= 3; j++) {
    for (let i = -4; i <= 4; i++) {
      tiles += `<img alt="" loading=lazy src="${ESRI_IMAGERY_TILE_URL.replace('{z}', z).replace('{y}', ty + j).replace('{x}', tx + i)}" style="width:256px;height:256px;left:calc(50% + ${(tx + i - fx) * 256}px);top:calc(50% + ${(ty + j - fy) * 256}px)">`;
    }
  }
  const px = points.map(toPx);
  const line = showLine
    ? `<svg width=1 height=1 style="overflow:visible;position:absolute"><polyline points="${px.map(a => a.join(',')).join(' ')}" fill=none stroke=#5eead4 stroke-width=3 stroke-dasharray="8 6"/></svg>`
    : '';
  const pins = px.map((a, i) => `<span class=pin style="left:${a[0]}px;top:${a[1]}px">${points[i][2]}</span>`).join('');
  return `<div class=tm style="height:${height}px">${tiles}<div style="position:absolute;left:50%;top:50%">${line}${pins}</div></div>`;
}
