// Feeds one API response body (a JSON file) through the real front-end client, src/services/api.js, and prints the
// result as JSON. Used by backend/tests/test_frontend_contract.py. fetch is replaced by a stub; nothing leaves the
// process.
//
//     node tools/guards/adapt-api-body.mjs <body.json>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');
const body = fs.readFileSync(process.argv[2], 'utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pelago-contract-'));
try {
  fs.cpSync(srcDir, path.join(tmp, 'src'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const cfgPath = path.join(tmp, 'src', 'config.js');
  const cfg = fs.readFileSync(cfgPath, 'utf8');
  const patched = cfg.replace(/export const API_BASE_URL_DEFAULT = '[^']*';/, "export const API_BASE_URL_DEFAULT = 'http://127.0.0.1:9';")
    .replace(/export const API_FROZEN_DATE_DEFAULT = '[^']*';/, "export const API_FROZEN_DATE_DEFAULT = '';");
  if (!patched.includes("'http://127.0.0.1:9'")) throw new Error('could not set the test base URL in config.js');
  fs.writeFileSync(cfgPath, patched);
  globalThis.fetch = async () => ({ status: 200, json: async () => JSON.parse(body) });
  const { fetchAreaSpots } = await import(pathToFileURL(path.join(tmp, 'src', 'services', 'api.js')));
  const { signalPromise, ...result } = await fetchAreaSpots();
  if (result.spots) result.spots = result.spots.map(({ signalPromise: unused, ...spot }) => spot);
  process.stdout.write(JSON.stringify(result));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
