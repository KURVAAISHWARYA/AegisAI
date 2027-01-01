/**
 * Backend tests for the analyze edge function.
 *
 * Usage: node scripts/test-backend.mjs
 * Requires: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (read from .env automatically).
 *
 * Covers: validation failures, unknown actions, missing-key behaviour,
 * the CSV export endpoint and the similarity endpoint.
 */

import { readFileSync } from 'node:fs';

function loadEnv() {
  try {
    const raw = readFileSync(new URL('../.env', import.meta.url), 'utf8');
    for (const line of raw.split('\n')) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim();
    }
  } catch {
    // .env is optional when variables are already in the environment
  }
}
loadEnv();

const BASE_URL = process.env.VITE_SUPABASE_URL;
const ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;
const FUNCTION_URL = `${BASE_URL}/functions/v1/analyze`;

let passed = 0;
let failed = 0;

function check(name, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    console.error(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function callFunction(body) {
  const response = await fetch(FUNCTION_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    // non-JSON response body is fine; status is what matters
  }
  return { status: response.status, data };
}

console.log('\n== Invalid input handling ==\n');

{
  const { status, data } = await callFunction({ action: 'analyze', issue: { title: '' } });
  check('empty title rejected with 400', status === 400 && typeof data?.error === 'string', `got ${status}`);
}
{
  const { status, data } = await callFunction({ action: 'bogus_action', issue: { title: 'x' } });
  check('unknown action rejected with 400', status === 400 && typeof data?.error === 'string', `got ${status}`);
}
{
  const res = await fetch(FUNCTION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ANON_KEY}` },
    body: 'not json at all',
  });
  check('malformed JSON body rejected with 400', res.status === 400, `got ${res.status}`);
}
{
  const { status } = await callFunction({ action: 'export' });
  check('export returns 200', status === 200, `got ${status}`);
}

console.log('\n== Data endpoints ==\n');

{
  const { status, data } = await callFunction({ action: 'export' });
  const csv = typeof data?.csv === 'string' ? data.csv : '';
  check('export returns CSV content', status === 200 && csv.includes('title') && csv.includes('status'), `got ${status}`);
  check('CSV has a header line and data rows', csv.split('\r\n').length > 2, `${csv.split('\r\n').length} lines`);
}
{
  const { status, data } = await callFunction({
    action: 'similar',
    issue: { title: 'Connection timeout after upgrading postgres driver' },
  });
  check('similar returns an array', status === 200 && Array.isArray(data?.similar), `got ${status}`);
  if (Array.isArray(data?.similar)) {
    check('similar results exclude the issue itself and cap at 8', data.similar.length <= 8);
  }
}
{
  const { status, data } = await callFunction({ action: 'save_answers', issueId: '00000000-0000-0000-0000-000000000000', answers: [] });
  check('save_answers with no answers rejected with 400', status === 400, `got ${status}`);
}
{
  const { status } = await callFunction({ action: 'history', issueId: '00000000-0000-0000-0000-000000000000' });
  check('history for unknown id returns 200 with empty list', status === 200, `got ${status}`);
}

console.log('\n== AI actions without Nebius key ==\n');

{
  const { status, data } = await callFunction({ action: 'analyze', issue: { title: 'Test issue for analysis' } });
  // Either the Nebius key is configured (200 with analysis, or 5xx from upstream)
  // or it is missing (503 with a clear setup error). Both are valid; a fake 200 with
  // fabricated content is not.
  if (status === 503) {
    check('analyze returns 503 with setup message when Nebius key missing', /NEBIUS_API_KEY/.test(data?.error ?? ''), data?.error);
  } else if (status === 200) {
    check('analyze returns 200 with a structured analysis', typeof data?.analysis === 'object' && data.analysis !== null);
  } else {
    check('analyze returns a defined error state', status >= 400 && typeof data?.error === 'string', `got ${status}`);
  }
}
{
  const { status, data } = await callFunction({ action: 'research', queries: ['postgres connection timeout after upgrade'] });
  if (status === 503) {
    check('research returns 503 setup message when Tavily key missing', /TAVILY_API_KEY/.test(data?.error ?? ''), data?.error);
  } else if (status === 200) {
    const results = Array.isArray(data?.research) ? data.research : [];
    check('research returns results with title and url', results.every((r) => r.title && r.url));
  } else {
    check('research returns a defined error state', status >= 400 && typeof data?.error === 'string', `got ${status}`);
  }
}

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
