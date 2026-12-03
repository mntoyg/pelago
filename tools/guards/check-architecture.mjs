// Architecture guard for the front end. No dependencies, no network, reads files only.
//
//     node tools/guards/check-architecture.mjs [repository root]
//
// 1. Every import under src/ points at a file that exists, and there is no import cycle.
// 2. Layers: map and services do not import the UI; data imports only data. KNOWN_EDGES freezes today's exceptions
//    (docs/ARCHITECTURE_ASSESSMENT.md, A-5); remove an entry once its import is gone.
// 3. Every name used by an inline on*="..." handler is exposed in the Object.assign(window, ...) block of src/main.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.js') ? [`${d}/${e.name}`] : []);

const failures = [];
const files = walk('src');
const IMPORT = /^\s*(?:import|export)\s[^;'"]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]/gm;
const graph = new Map(files.map(f => [f, [...read(f).matchAll(IMPORT)].map(m => {
  const spec = m[1] || m[2] || m[3];
  if (!spec.startsWith('.')) { failures.push(`${f}: non-relative import "${spec}"`); return null; }
  const target = path.posix.join(path.posix.dirname(f), spec);
  if (!files.includes(target)) { failures.push(`${f}: import "${spec}" does not exist`); return null; }
  return target;
}).filter(Boolean)]));

// Cycles (depth-first search with a path stack).
const done = new Set();
(function search(list, stack) {
  for (const f of list) {
    if (stack.includes(f)) { failures.push(`import cycle: ${[...stack.slice(stack.indexOf(f)), f].join(' -> ')}`); continue; }
    if (done.has(f)) continue;
    search(graph.get(f), [...stack, f]);
    done.add(f);
  }
})(files, []);

// Layers.
const KNOWN_EDGES = new Set([
  'src/map/globe.js -> src/ui/popup.js',
  'src/map/input.js -> src/ui/popup.js',
  'src/map/input.js -> src/navigation.js',
]);
const isUi = f => f.startsWith('src/ui/') || f === 'src/navigation.js' || f === 'src/main.js';
const forbidden = (from, to) =>
  (from.startsWith('src/map/') && isUi(to)) ||
  (from.startsWith('src/services/') && (isUi(to) || to.startsWith('src/map/'))) ||
  (from.startsWith('src/data/') && !to.startsWith('src/data/')) ||
  ((from === 'src/config.js' || from === 'src/utils.js') && (isUi(to) || /^src\/(map|services)\//.test(to)));
const seen = new Set();
for (const [from, targets] of graph) {
  for (const to of targets) {
    if (!forbidden(from, to)) continue;
    const edge = `${from} -> ${to}`;
    seen.add(edge);
    if (!KNOWN_EDGES.has(edge)) failures.push(`layer violation: ${edge}`);
  }
}
for (const edge of KNOWN_EDGES) if (!seen.has(edge)) failures.push(`stale KNOWN_EDGES entry, remove it: ${edge}`);

// Inline handlers.
const block = read('src/main.js').match(/Object\.assign\(window,\s*\{([\s\S]*?)\}\s*\)/);
const exposed = new Set((block ? block[1].replace(/\/\/.*$/gm, '') : '').split(',')
  .map(s => s.split(':')[0].trim()).filter(Boolean));
if (!exposed.size) failures.push('src/main.js: no Object.assign(window, {...}) block found');

// The attribute value up to its closing quote; ${...} parts run at render time, so they are skipped.
function handlerCode(text, start) {
  let out = '', depth = 0;
  for (let i = start; i < text.length; i++) {
    if (depth) { if (text[i] === '{') depth++; else if (text[i] === '}') depth--; continue; }
    if (text[i] === '$' && text[i + 1] === '{') { depth = 1; i++; out += '0'; continue; }
    if (text[i] === '"') return out;
    out += text[i];
  }
  return null;
}
const BUILT_IN = new Set(['this', 'event', 'window', 'document', 'navigator', 'location', 'Math', 'Number', 'String', 'if', 'return']);
let handlers = 0;
for (const f of ['index.html', ...files]) {
  const text = read(f);
  for (const m of text.matchAll(/\son[a-z]+=(\\?['"`]?)/g)) {
    if (m[1] !== '"') { failures.push(`${f}: inline handler not written as on...="...": ${m[0].trim()}`); continue; }
    const code = handlerCode(text, m.index + m[0].length);
    if (code === null) { failures.push(`${f}: unterminated inline handler`); continue; }
    handlers++;
    const bare = code.replace(/'[^']*'/g, "''");
    const locals = new Set([...bare.matchAll(/([A-Za-z_$][\w$]*)\s*=>/g)].map(x => x[1]));
    // A root name: not a property (no dot before it) and then called or dereferenced.
    for (const use of bare.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*[(.]/g)) {
      const name = use[1];
      if (!BUILT_IN.has(name) && !locals.has(name) && !exposed.has(name)) failures.push(`${f}: handler uses "${name}", not exposed on window`);
    }
  }
}
if (!handlers) failures.push('no inline handler found: the handler pattern is broken');

if (failures.length) {
  for (const f of failures) console.error('FAIL ' + f);
  console.error(`architecture check failed: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log(`architecture check passed: ${files.length} modules, 0 cycles, ${seen.size} known layer exceptions, ${handlers} inline handlers`);
