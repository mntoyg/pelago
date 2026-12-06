// Check of the map render loop with a hidden or zero-size map (UI polish, finding "createRadialGradient: non-finite").
//
//     node tools/api-mock/check-zero-size.mjs
//
// No browser, no network, no framework: the canvas context is a stub that counts what is drawn and, like a real
// browser, throws a TypeError when a gradient gets a non-finite number. The flat Asia map draws paths, arcs and text
// but no gradients, so any drawing call with a non-finite number is also a violation (a browser would ignore it and
// hide a broken camera). A map that is 0 x 0 at load (a hidden pane, a tab opened in the background) must not kill the
// render loop; once it has a size the map must draw with finite values. Exits 1 on the first violation.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const sourceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'src');
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pelago-zero-size-'));
const done = code => { fs.rmSync(tempRoot, { recursive: true, force: true }); process.exit(code); };
const fail = message => { console.error('FAIL ' + message); done(1); };
const pass = message => console.log('ok   ' + message);

// ---- stubs ----
let mapRect = { left: 0, top: 0, width: 0, height: 0 };
let drawCalls = 0;
let nonFiniteDraws = 0;
const DRAWING = new Set(['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'arc', 'drawImage', 'moveTo', 'lineTo']);
const finite = args => args.every(a => typeof a !== 'number' || Number.isFinite(a));
const ctx = new Proxy({}, {
  get: (_t, name) => {
    if (name === 'createRadialGradient') return (...args) => { drawCalls++; if (!finite(args)) throw new TypeError('createRadialGradient: non-finite value ' + args.join(',')); return { addColorStop() {} }; };
    if (name === 'createLinearGradient') return (...args) => { if (!finite(args)) throw new TypeError('createLinearGradient: non-finite value'); return { addColorStop() {} }; };
    if (DRAWING.has(name)) return (...args) => { drawCalls++; if (!finite(args)) nonFiniteDraws++; };
    if (name === 'measureText') return () => ({ width: 0 });
    return () => {};
  },
  set: () => true,
});
const element = { style: {}, classList: { toggle() {} }, innerHTML: '', textContent: '', getContext: () => ctx, getBoundingClientRect: () => mapRect, setPointerCapture() {}, addEventListener() {} };
globalThis.matchMedia = () => ({ matches: false });
globalThis.devicePixelRatio = 1;
globalThis.document = { querySelector: () => element };
globalThis.location = { search: '' };
globalThis.addEventListener = () => {};
globalThis.Image = class { set src(_v) {} };
let queued = 0;
globalThis.requestAnimationFrame = () => { queued++; return queued; };

const copy = path.join(tempRoot, 'src');
fs.cpSync(sourceRoot, copy, { recursive: true });
const load = name => import(pathToFileURL(path.join(copy, name)).href);
const { resize } = await load('map/canvas.js');
const { goalForSelection } = await load('map/camera.js');
const { view, target, runtime } = await load('state.js');
const { frame } = await load('map/globe.js');

// the opening of main.js on a 0 x 0 map
resize();
Object.assign(target, goalForSelection());
Object.assign(view, { ...target, R: target.R * 0.32, lo: target.lo - 80, la: target.la - 12 });
runtime.anim = { t0: 0, d: 3200, h: 0, a: { ...view }, b: target };

// 1. hidden map: several frames, none may throw, each must schedule the next one, nothing may be drawn
for (let i = 1; i <= 5; i++) {
  queued = 0;
  try { frame(i * 16); } catch (e) { fail(`0 x 0 map, frame ${i}: the render loop died: ${e.message}`); }
  if (queued !== 1) fail(`0 x 0 map, frame ${i}: expected the next frame to be scheduled once, got ${queued}`);
}
if (drawCalls !== 0) fail(`0 x 0 map: nothing should be drawn, but ${drawCalls} drawing calls were made`);
pass('0 x 0 map: 5 frames, no exception, loop keeps running, nothing drawn');

// 2. the map gets a size (no window resize event is needed): the very next frames draw with finite values
mapRect = { left: 0, top: 0, width: 800, height: 600 };
for (let i = 6; i <= 12; i++) {
  queued = 0;
  try { frame(i * 16); } catch (e) { fail(`after the map got a size, frame ${i}: ${e.message}`); }
  if (queued !== 1) fail(`after the map got a size, frame ${i}: the loop stopped`);
}
if (drawCalls === 0) fail('after the map got a size the map never drew');
if (nonFiniteDraws !== 0) fail(`${nonFiniteDraws} drawing calls got a non-finite number`);
for (const key of ['lo', 'la', 'R']) if (!Number.isFinite(view[key])) fail(`camera ${key} is ${view[key]} after recovery`);
if (!(view.R > 0)) fail('camera radius is not positive after recovery');
pass(`recovered: ${drawCalls} drawing calls, camera finite (R ${view.R.toFixed(1)})`);

// 3. an ordinary, sized map keeps working
mapRect = { left: 0, top: 0, width: 390, height: 300 };
resize();
for (let i = 13; i <= 16; i++) { try { frame(i * 16); } catch (e) { fail(`390 x 300 map: ${e.message}`); } }
pass('390 x 300 map: draws without errors');

console.log('zero-size check passed');
done(0);
