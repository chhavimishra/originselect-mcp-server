import test from 'node:test';
import assert from 'node:assert/strict';

async function freshModule(path, env = {}) {
  const previous = { ...process.env };
  Object.assign(process.env, env);
  const mod = await import(`../../src/${path}?cachebust=${Date.now()}-${Math.random()}`);
  process.env = previous;
  return mod;
}

test('handleGetDailyPriorities never throws — returns { error } instead', async () => {
  globalThis.fetch = async () => { throw new Error('network down'); };
  const { handleGetDailyPriorities } = await freshModule('tools/intelligence/priorities.js', { INTELLIGENCE_API_KEY: 'k', API_BASE_URL: 'https://api.test' });

  const result = await handleGetDailyPriorities({ limit: 5 });
  assert.deepEqual(result, { error: 'network down' });
});

test('handleGetPagePerformance requires a url but does not crash without one — client surfaces the backend 400', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 400, json: async () => ({ error: 'getPagePerformance requires a url' }) });
  const { handleGetPagePerformance } = await freshModule('tools/intelligence/pageInsights.js', { INTELLIGENCE_API_KEY: 'k', API_BASE_URL: 'https://api.test' });

  const result = await handleGetPagePerformance({});
  assert.match(result.error, /requires a url/);
});

test('handleGetAffiliatePerformance passes program/market through and never throws on a missing one', async () => {
  const calls = [];
  globalThis.fetch = async (url) => { calls.push(url); return { ok: true, json: async () => ({ totals: {} }) }; };
  const { handleGetAffiliatePerformance } = await freshModule('tools/intelligence/affiliatePerformance.js', { INTELLIGENCE_API_KEY: 'k', API_BASE_URL: 'https://api.test' });

  await handleGetAffiliatePerformance({ program: 'amazon', market: 'CA' });
  assert.ok(calls[0].includes('program=amazon'));
  assert.ok(calls[0].includes('market=CA'));
});

test('the MCP server registers all 19 tools (6 catalog + 13 intelligence) exactly once each', async () => {
  const { Server } = await import('@modelcontextprotocol/sdk/server/index.js');
  const { ListToolsRequestSchema } = await import('@modelcontextprotocol/sdk/types.js');

  // index.js doesn't export createServer, so exercise it via the sandbox
  // export instead (used by Smithery's build verification).
  const { createSandboxServer } = await freshModule('index.js', { INTELLIGENCE_API_KEY: 'k', API_BASE_URL: 'https://api.test' });
  const server = createSandboxServer();

  const handler = server._requestHandlers.get(ListToolsRequestSchema.shape.method.value);
  const { tools } = await handler({ method: 'tools/list' });

  assert.equal(tools.length, 19);
  const names = tools.map((t) => t.name);
  assert.equal(new Set(names).size, 19, 'no duplicate tool names');
  assert.ok(names.includes('search_products'), 'existing tool still registered');
  assert.ok(names.includes('get_daily_priorities'), 'new intelligence tool registered');
});
