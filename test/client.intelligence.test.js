/**
 * Tests for the intelligence-layer additions to src/client.js. Uses
 * Node's built-in test runner (no framework existed in this repo, and it's
 * a plain ESM project — `node --test` needs no extra config). Each test
 * imports client.js fresh via a cache-busting query string, since
 * API_BASE_URL/INTELLIGENCE_API_KEY are read once at module load.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

async function freshClient(env = {}) {
  const previous = { ...process.env };
  Object.assign(process.env, { API_BASE_URL: undefined, INTELLIGENCE_API_KEY: undefined, ...env });
  const mod = await import(`../src/client.js?cachebust=${Date.now()}-${Math.random()}`);
  process.env = previous;
  return mod;
}

test('getDailyPriorities throws a clear error when INTELLIGENCE_API_KEY is not configured', async () => {
  const { getDailyPriorities } = await freshClient({ INTELLIGENCE_API_KEY: '' });
  await assert.rejects(() => getDailyPriorities({}), /INTELLIGENCE_API_KEY is not configured/);
});

test('sends the x-api-key header and hits the expected path', async () => {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => ({ priorities: [] }) };
  };

  const { getDailyPriorities } = await freshClient({ API_BASE_URL: 'https://api.test', INTELLIGENCE_API_KEY: 'secret-key' });
  await getDailyPriorities({ limit: 5 });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.test/api/intelligence/daily-priorities?limit=5');
  assert.equal(calls[0].options.headers['x-api-key'], 'secret-key');
});

test('omits undefined/null/empty query params rather than sending them literally', async () => {
  const calls = [];
  globalThis.fetch = async (url) => { calls.push(url); return { ok: true, json: async () => ({}) }; };

  const { getPagePerformance } = await freshClient({ API_BASE_URL: 'https://api.test', INTELLIGENCE_API_KEY: 'k' });
  await getPagePerformance({ url: 'https://originselect.com/a', fromDate: undefined, toDate: null });

  assert.equal(calls[0], 'https://api.test/api/intelligence/page-performance?url=https%3A%2F%2Foriginselect.com%2Fa');
});

test('surfaces the backend error message on a non-2xx response instead of a generic failure', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 401, json: async () => ({ error: 'Unauthorized' }) });

  const { getDataFreshness } = await freshClient({ API_BASE_URL: 'https://api.test', INTELLIGENCE_API_KEY: 'wrong' });
  await assert.rejects(() => getDataFreshness({}), /Unauthorized/);
});

test('falls back to a generic HTTP status message when the error body is not JSON', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 503, json: async () => { throw new Error('not json'); } });

  const { getDataFreshness } = await freshClient({ API_BASE_URL: 'https://api.test', INTELLIGENCE_API_KEY: 'k' });
  await assert.rejects(() => getDataFreshness({}), /HTTP 503/);
});
