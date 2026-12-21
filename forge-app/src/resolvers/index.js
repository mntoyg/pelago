// Resolver of the Pelago Sea Check issue panel. It reads the issue, runs the sea check and posts the result as a comment, always
// as the signed-in user (api.asUser), so Jira's own permissions decide what the person can read or write.
// The comment is built here from a fresh check: the page only says which point and day, never what the result was.
import Resolver from '@forge/resolver';
import api, { fetch, route } from '@forge/api';
import { checkSea } from '../check.js';
import { isIsoDate } from '../forecast.js';
import { cleanLabel, commentLines } from '../messages.js';

const resolver = new Resolver();
const ISSUE_KEY = /^[A-Z][A-Z0-9_]{1,9}-\d{1,9}$/;

// The issue the panel is on: from Forge's own context when it is there, otherwise from what the page sent, and only if it looks like a key.
function issueKeyOf(req) {
  const fromContext = req && req.context && req.context.extension && req.context.extension.issue && req.context.extension.issue.key;
  const fromPage = req && req.payload && req.payload.issueKey;
  const key = fromContext || fromPage;
  return typeof key === 'string' && ISSUE_KEY.test(key) ? key : null;
}

resolver.define('getIssue', async req => {
  const key = issueKeyOf(req);
  if (!key) return { ok: false, reason: 'no_issue' };
  const response = await api.asUser().requestJira(route`/rest/api/3/issue/${key}?fields=summary,duedate`, { headers: { Accept: 'application/json' } });
  if (!response.ok) return { ok: false, reason: 'issue_unreadable' };
  const body = await response.json();
  const fields = (body && body.fields) || {};
  return {
    ok: true,
    key,
    summary: cleanLabel(String(fields.summary || '')),
    dueDate: isIsoDate(fields.duedate) ? fields.duedate : null,
  };
});

resolver.define('checkSea', req => checkSea(req && req.payload, fetch));

resolver.define('postComment', async req => {
  const key = issueKeyOf(req);
  if (!key) return { ok: false, reason: 'no_issue' };
  const { lat, lon, date, label } = (req && req.payload) || {};
  const result = await checkSea({ lat, lon, date }, fetch);
  const content = commentLines(result, label, date).map(text => ({ type: 'paragraph', content: [{ type: 'text', text }] }));
  const response = await api.asUser().requestJira(route`/rest/api/3/issue/${key}/comment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ body: { type: 'doc', version: 1, content } }),
  });
  if (response.status !== 201) return { ok: false, reason: 'comment_failed', status: response.status };
  return { ok: true, posted: result.ok ? result.verdict.word : 'no_forecast' };
});

export const handler = resolver.getDefinitions();
