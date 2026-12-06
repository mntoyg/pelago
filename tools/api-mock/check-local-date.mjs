// Verify local snapshot date handling without sending any network request.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sourceRoot = path.join(repositoryRoot, 'frontend', 'src');
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pelago-local-date-'));
const fail = message => {
  console.error(`FAIL ${message}`);
  fs.rmSync(tempRoot, { recursive: true, force: true });
  process.exit(1);
};
const pass = message => console.log(`ok   ${message}`);

function makeSourceCopy(name, apiDefault) {
  const copyRoot = path.join(tempRoot, name);
  const copySource = path.join(copyRoot, 'src');
  fs.cpSync(sourceRoot, copySource, { recursive: true });
  const configPath = path.join(copySource, 'config.js');
  const config = fs.readFileSync(configPath, 'utf8');
  const patched = apiDefault
    ? config.replace("export const API_BASE_URL_DEFAULT = '';", `export const API_BASE_URL_DEFAULT = '${apiDefault}';`)
    : config;
  if (apiDefault && patched === config) fail(`${name}: API_BASE_URL_DEFAULT could not be patched`);
  fs.writeFileSync(configPath, patched);
  return pathToFileURL(path.join(copySource, 'services', 'api.js')).href;
}

const localModule = makeSourceCopy('local', '');
const remoteModule = makeSourceCopy('remote', 'https://api.example.test');
const baseRequest = 'https://api.example.test/v1/areas/th-chonburi-coast/spots?boat_class=small';

async function request(moduleUrl, search) {
  globalThis.location = { search };
  let requestedUrl = '';
  let fetchCalls = 0;
  globalThis.fetch = async url => {
    fetchCalls += 1;
    requestedUrl = String(url);
    return new Response('{}', { status: 400, headers: { 'Content-Type': 'application/json' } });
  };
  const { fetchAreaSpots } = await import(moduleUrl);
  const result = await fetchAreaSpots();
  return { requestedUrl, result, fetchCalls };
}

function assertBaselineRequest(result, label) {
  if (result.requestedUrl !== baseRequest) fail(`${label}: request changed from the main default`);
  if (result.result.kind !== 'error') fail(`${label}: HTTP 400 must remain an error, never a demo fallback`);
  if (result.fetchCalls !== 1) fail(`${label}: expected exactly one API request`);
  pass(`${label}: request is byte-for-byte unchanged from the main default`);
}

function assertInvalidDate(result, label) {
  if (result.result.kind !== 'error' || result.result.reason !== 'invalid_local_date') {
    fail(`${label}: invalid date must return an error state`);
  }
  if (result.fetchCalls !== 0) fail(`${label}: invalid date must not request today or use the demo path`);
  pass(`${label}: invalid date returns an error without a request or demo fallback`);
}

try {
  const noApi = await request(remoteModule, '?date=2026-11-30');
  assertBaselineRequest(noApi, 'date without api=');

  const nonLoopback = await request(remoteModule, '?api=http%3A%2F%2Fapi.example.test&date=2026-11-30');
  assertBaselineRequest(nonLoopback, 'date with a non-loopback HTTP api=');

  const secureLoopback = await request(remoteModule, '?api=https%3A%2F%2F127.0.0.1%3A8000&date=2026-11-30');
  assertBaselineRequest(secureLoopback, 'date with a non-HTTP loopback api=');

  for (const [index, api] of [
    'http://localhost:8000',
    'http://127.0.0.1:8000',
    'http://[::1]:8000',
  ].entries()) {
    const encodedApi = encodeURIComponent(api);
    const local = await request(makeSourceCopy(`loopback-${index}`, ''), `?api=${encodedApi}&date=2026-11-30`);
    const expected = `http://${new URL(api).host}/v1/areas/th-chonburi-coast/spots?boat_class=small&date=2026-11-30`;
    if (local.requestedUrl !== expected) fail(`${api}: got ${local.requestedUrl}, expected ${expected}`);
    if (local.result.kind !== 'error') fail(`${api}: HTTP 400 must remain an error, never a demo fallback`);
    if (local.fetchCalls !== 1) fail(`${api}: expected exactly one API request`);
    pass(`${api}: one valid date is sent to its loopback API`);
  }

  const noLocalDate = await request(
    makeSourceCopy('loopback-no-date', ''),
    '?api=http%3A%2F%2F127.0.0.1%3A8000',
  );
  if (noLocalDate.requestedUrl !== 'http://127.0.0.1:8000/v1/areas/th-chonburi-coast/spots?boat_class=small') {
    fail('loopback API without a date must retain the API today default');
  }
  if (noLocalDate.result.kind !== 'error' || noLocalDate.fetchCalls !== 1) {
    fail('loopback API without a date must make one normal API request');
  }
  pass('loopback API without a date keeps the API today default');

  const leapDay = await request(
    makeSourceCopy('loopback-leap-day', ''),
    '?api=http%3A%2F%2F127.0.0.1%3A8000&date=2024-02-29',
  );
  if (new URL(leapDay.requestedUrl).searchParams.get('date') !== '2024-02-29' || leapDay.fetchCalls !== 1) {
    fail('valid leap day must be accepted');
  }
  pass('valid leap day is accepted');

  assertInvalidDate(
    await request(localModule, '?api=http%3A%2F%2F127.0.0.1%3A8000&date=2026-11-30&date=2026-12-01'),
    'repeated dates',
  );
  assertInvalidDate(
    await request(localModule, '?api=http%3A%2F%2F127.0.0.1%3A8000&date=2026-02-30'),
    'invalid calendar date',
  );
  assertInvalidDate(
    await request(localModule, '?api=http%3A%2F%2F127.0.0.1%3A8000&date=2026-02-29'),
    'invalid leap day',
  );
  assertInvalidDate(
    await request(localModule, '?api=http%3A%2F%2F127.0.0.1%3A8000&date=not-a-date'),
    'malformed date',
  );
  assertInvalidDate(
    await request(localModule, '?api=http%3A%2F%2F127.0.0.1%3A8000&date='),
    'empty date',
  );
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
